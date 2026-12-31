import { CompatibilityIssue, CompatibilityRule, GitTreeEntry } from '../types';
import { extractUniquePathNodes } from './pathUtils';

/**
 * Windows Win32 reserved device names, including superscript digits COM¹/²/³ and LPT¹/²/³
 * documented in Microsoft's "Naming Files, Paths, and Namespaces" specification.
 * Any path segment whose base name (before the first dot, ignoring trailing spaces/dots)
 * matches one of these names cannot be checked out normally on Windows.
 */
const RESERVED_DEVICE_REGEX =
  /^(?:CON|PRN|AUX|NUL|COM[1-9\u00B9\u00B2\u00B3]|LPT[1-9\u00B9\u00B2\u00B3])$/i;

function extractWindowsBaseName(segment: string): string {
  const firstDotIndex = segment.indexOf('.');
  const beforeDot = firstDotIndex === -1 ? segment : segment.slice(0, firstDotIndex);
  return beforeDot.replace(/[ .]+$/, '');
}

function suggestAlternativeName(segment: string): string {
  const trimmed = segment.replace(/[ .]+$/, '');
  const firstDotIndex = trimmed.indexOf('.');
  if (firstDotIndex === -1) {
    return `${trimmed}_file`;
  }
  const base = trimmed.slice(0, firstDotIndex).replace(/[ .]+$/, '');
  const rest = trimmed.slice(firstDotIndex);
  return `${base}_file${rest}`;
}

export const windowsReservedNamesRule: CompatibilityRule = {
  id: 'windows-reserved-names',
  name: 'Windows Reserved Filenames',
  description:
    'Detects Win32 reserved device names (CON, PRN, AUX, NUL, COM1–COM9/¹²³, LPT1–LPT9/¹²³) with or without extensions.',

  analyze(entries: readonly GitTreeEntry[]): CompatibilityIssue[] {
    const nodes = extractUniquePathNodes(entries);
    const issues: CompatibilityIssue[] = [];

    for (const node of nodes) {
      const baseName = extractWindowsBaseName(node.segment);
      if (!RESERVED_DEVICE_REGEX.test(baseName)) {
        continue;
      }

      const kind = node.isDirectory && !node.isFile ? 'directory' : 'file';
      const replacement = suggestAlternativeName(node.segment);

      issues.push({
        id: `windows-reserved-names:${node.path}`,
        ruleId: 'windows-reserved-names',
        ruleName: 'Windows Reserved Filenames',
        certainty: 'confirmed',
        severity: 'error',
        platforms: ['windows'],
        path: node.path,
        segment: node.segment,
        summary: `Reserved Windows device name "${baseName.toUpperCase()}" in ${kind} "${node.segment}"`,
        explanation: `Windows Win32 APIs reserve "${baseName.toUpperCase()}" as a legacy DOS device name regardless of letter case or file extension. Git for Windows cannot check out "${node.path}" on standard Windows filesystems.`,
        suggestedFix: `Rename "${node.segment}" to a non-reserved name (for example, "${replacement}") and update references across the codebase.`,
      });
    }

    return issues;
  },
};
