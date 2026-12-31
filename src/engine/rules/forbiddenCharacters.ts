import { CompatibilityIssue, CompatibilityRule, GitTreeEntry } from '../types';
import { extractUniquePathNodes } from './pathUtils';

const WINDOWS_FORBIDDEN_CHARS = new Set(['<', '>', ':', '"', '\\', '|', '?', '*']);

function describeChar(char: string): string {
  const code = char.charCodeAt(0);
  if (code <= 0x1f) {
    return `0x${code.toString(16).toUpperCase().padStart(2, '0')} (ASCII control char)`;
  }
  return `"${char}"`;
}

function sanitizeSegment(segment: string): string {
  let result = '';
  for (const ch of segment) {
    const code = ch.charCodeAt(0);
    if (code <= 0x1f || WINDOWS_FORBIDDEN_CHARS.has(ch)) {
      result += '-';
    } else {
      result += ch;
    }
  }
  return result.replace(/-{2,}/g, '-');
}

export const forbiddenCharactersRule: CompatibilityRule = {
  id: 'forbidden-characters',
  name: 'Forbidden Filename Characters',
  description:
    'Detects characters disallowed on Windows (< > : " \\ | ? * and ASCII control chars), macOS (:), or all OSes (NUL).',

  analyze(entries: readonly GitTreeEntry[]): CompatibilityIssue[] {
    const nodes = extractUniquePathNodes(entries);
    const issues: CompatibilityIssue[] = [];

    for (const node of nodes) {
      const winInvalidChars: string[] = [];
      const controlChars: string[] = [];
      let hasNul = false;
      let hasColon = false;

      for (const ch of node.segment) {
        const code = ch.charCodeAt(0);
        if (code === 0x00) {
          hasNul = true;
        }
        if (code <= 0x1f) {
          if (!controlChars.includes(ch)) {
            controlChars.push(ch);
          }
          if (!winInvalidChars.includes(ch)) {
            winInvalidChars.push(ch);
          }
        } else if (WINDOWS_FORBIDDEN_CHARS.has(ch)) {
          if (!winInvalidChars.includes(ch)) {
            winInvalidChars.push(ch);
          }
          if (ch === ':') {
            hasColon = true;
          }
        }
      }

      const safeName = sanitizeSegment(node.segment);

      // NUL byte is illegal across all OSes
      if (hasNul) {
        issues.push({
          id: `forbidden-characters:nul:${node.path}`,
          ruleId: 'forbidden-characters',
          ruleName: 'Forbidden Filename Characters',
          certainty: 'confirmed',
          severity: 'error',
          platforms: ['windows', 'macos', 'linux'],
          path: node.path,
          segment: node.segment,
          summary: `NUL byte (0x00) found in "${node.segment}"`,
          explanation:
            'NUL bytes (0x00) are rejected by Windows, macOS, and Linux kernels as path terminators and cannot exist in filenames.',
          suggestedFix: `Remove all NUL bytes from "${node.segment}" (for example, rename to "${safeName}").`,
        });
        continue;
      }

      // Confirmed Windows forbidden characters (< > : " \ | ? * and 0x01-0x1F)
      if (winInvalidChars.length > 0) {
        const formattedChars = winInvalidChars.map(describeChar).join(', ');
        issues.push({
          id: `forbidden-characters:win:${node.path}`,
          ruleId: 'forbidden-characters',
          ruleName: 'Forbidden Filename Characters',
          certainty: 'confirmed',
          severity: 'error',
          platforms: ['windows'],
          path: node.path,
          segment: node.segment,
          summary: `Windows-forbidden character(s) ${formattedChars} in "${node.segment}"`,
          explanation: `Windows NTFS/Win32 forbids < > : " \\ | ? * and ASCII control characters (0x00–0x1F) in path segments. Cloning "${node.path}" on Windows will fail during checkout.`,
          suggestedFix: `Replace the disallowed character(s) with "-" or "_" (for example, rename "${node.segment}" to "${safeName}").`,
        });
      }

      // Conditional macOS colon conflict (HFS+/Finder translates `:` <-> `/`)
      if (hasColon) {
        issues.push({
          id: `forbidden-characters:macos-colon:${node.path}`,
          ruleId: 'forbidden-characters',
          ruleName: 'Forbidden Filename Characters',
          certainty: 'conditional',
          severity: 'warning',
          platforms: ['macos'],
          path: node.path,
          segment: node.segment,
          summary: `Colon ":" in "${node.segment}" conflicts with macOS Finder/HFS+ path translation`,
          explanation:
            'While macOS POSIX APIs permit ":" on APFS, Finder and Cocoa/Carbon APIs translate ":" to "/" for legacy HFS+ compatibility, which breaks editors, build tools, and GUI file operations.',
          suggestedFix: `Replace ":" with "-" or "_" (for example, rename "${node.segment}" to "${safeName}").`,
        });
      }

      // Conditional POSIX control characters on macOS and Linux
      if (controlChars.length > 0) {
        const formattedControls = controlChars.map(describeChar).join(', ');
        issues.push({
          id: `forbidden-characters:posix-ctrl:${node.path}`,
          ruleId: 'forbidden-characters',
          ruleName: 'Forbidden Filename Characters',
          certainty: 'conditional',
          severity: 'warning',
          platforms: ['macos', 'linux'],
          path: node.path,
          segment: node.segment,
          summary: `ASCII control character(s) ${formattedControls} in "${node.segment}"`,
          explanation:
            'Although most Linux and macOS filesystems permit non-NUL ASCII control characters, they frequently break shell scripts, CI pipelines, terminal rendering, and archive tools.',
          suggestedFix: `Remove control characters from "${node.segment}" (for example, rename to "${safeName}").`,
        });
      }
    }

    return issues;
  },
};
