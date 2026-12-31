import { CompatibilityIssue, CompatibilityRule, GitTreeEntry } from '../types';
import { extractUniquePathNodes, utf8ByteLength } from './pathUtils';

/**
 * Filesystem length thresholds:
 * - Single path segment: 255 bytes on Linux (ext4/xfs/btrfs), 255 UTF-16 code units on Windows NTFS & macOS APFS.
 * - Windows legacy MAX_PATH: 260 characters including local clone prefix (e.g., `C:\Users\<name>\projects\<repo>\` ≈ 40–60 chars).
 *   Repository-relative paths >= 200 characters risk exceeding MAX_PATH unless `LongPathsEnabled` and `core.longpaths` are configured.
 * - macOS PATH_MAX: 1024 bytes.
 * - Linux PATH_MAX: 4096 bytes.
 */
export const SEGMENT_MAX_BYTES_LINUX = 255;
export const SEGMENT_MAX_UTF16_WIN_MAC = 255;
export const WINDOWS_REL_PATH_WARN_THRESHOLD = 200;
export const WINDOWS_REL_PATH_HIGH_THRESHOLD = 240;
export const MACOS_PATH_MAX_BYTES = 1024;
export const LINUX_PATH_MAX_BYTES = 4096;

export const pathLengthRule: CompatibilityRule = {
  id: 'path-length',
  name: 'Excessive Path Lengths',
  description:
    'Detects path segments exceeding 255 bytes/UTF-16 units and deep paths risking Windows MAX_PATH (260), macOS (1024), or Linux (4096) limits.',

  analyze(entries: readonly GitTreeEntry[]): CompatibilityIssue[] {
    const issues: CompatibilityIssue[] = [];
    const nodes = extractUniquePathNodes(entries);

    // 1. Single-segment hard filesystem limits (deduplicated per unique node)
    for (const node of nodes) {
      const utf8Bytes = utf8ByteLength(node.segment);
      const utf16Units = node.segment.length;

      const exceedsLinux = utf8Bytes > SEGMENT_MAX_BYTES_LINUX;
      const exceedsWinMac = utf16Units > SEGMENT_MAX_UTF16_WIN_MAC;

      if (exceedsLinux || exceedsWinMac) {
        const platforms: ('windows' | 'macos' | 'linux')[] = [];
        if (exceedsWinMac) {
          platforms.push('windows', 'macos');
        }
        if (exceedsLinux) {
          platforms.push('linux');
        }

        issues.push({
          id: `path-length:segment:${node.path}`,
          ruleId: 'path-length',
          ruleName: 'Excessive Path Lengths',
          certainty: 'confirmed',
          severity: 'error',
          platforms,
          path: node.path,
          segment: node.segment,
          summary: `Path segment exceeds filesystem component limit (${utf8Bytes} UTF-8 bytes, ${utf16Units} UTF-16 units)`,
          explanation:
            'Standard filesystems cap individual file and directory names at 255 bytes (Linux ext4/XFS/Btrfs) or 255 UTF-16 code units (Windows NTFS, macOS APFS). This segment cannot be created on the affected platform(s).',
          suggestedFix:
            'Shorten this file or directory name well below 255 bytes (ideally under 100 characters) to remain safe across UTF-8 and UTF-16 filesystems.',
        });
      }
    }

    // 2. Full path length risks (evaluated per entry)
    const seenPaths = new Set<string>();
    for (const entry of entries) {
      const relPath = entry.path.replace(/^\/+/, '');
      if (!relPath || seenPaths.has(relPath)) {
        continue;
      }
      seenPaths.add(relPath);

      const relChars = relPath.length;
      const relBytes = utf8ByteLength(relPath);

      // Windows legacy MAX_PATH (260 chars including clone root).
      // Skip when a path segment already violates Windows's confirmed 255-UTF-16 component cap,
      // because LongPathsEnabled does not lift the 255-unit single-segment limit.
      const hasConfirmedWinSegmentViolation = relPath
        .split('/')
        .some((segment) => segment.length > SEGMENT_MAX_UTF16_WIN_MAC);

      if (relChars >= WINDOWS_REL_PATH_WARN_THRESHOLD && !hasConfirmedWinSegmentViolation) {
        const isHighRisk = relChars >= WINDOWS_REL_PATH_HIGH_THRESHOLD;
        issues.push({
          id: `path-length:windows-max-path:${relPath}`,
          ruleId: 'path-length',
          ruleName: 'Excessive Path Lengths',
          certainty: 'conditional',
          severity: isHighRisk ? 'error' : 'warning',
          platforms: ['windows'],
          path: relPath,
          summary: `Long repository path (${relChars} chars) risks Windows MAX_PATH (260)`,
          explanation: isHighRisk
            ? `This repository-relative path is already ${relChars} characters long. Combined with any typical local clone directory (such as "C:\\Users\\name\\code\\repo\\"), it will exceed the 260-character legacy Windows MAX_PATH limit unless both Windows LongPathsEnabled and "git config core.longpaths true" are active.`
            : `This repository-relative path is ${relChars} characters long. When cloned into a nested local folder (typically 40–60+ characters), the full path may exceed the 260-character Windows MAX_PATH limit on default configurations.`,
          suggestedFix:
            'Shorten deeply nested directory or file names to keep repository-relative paths under 200 characters, or document that Windows contributors must enable LongPathsEnabled and `git config --system core.longpaths true`.',
        });
      }

      // macOS PATH_MAX (1024 bytes)
      if (relBytes >= MACOS_PATH_MAX_BYTES) {
        issues.push({
          id: `path-length:macos-path-max:${relPath}`,
          ruleId: 'path-length',
          ruleName: 'Excessive Path Lengths',
          certainty: 'conditional',
          severity: 'warning',
          platforms: ['macos'],
          path: relPath,
          summary: `Very long path (${relBytes} UTF-8 bytes) approaches or exceeds macOS PATH_MAX (1024)`,
          explanation: `macOS defines PATH_MAX as 1024 bytes. Combined with the local clone root directory, this path (${relBytes} bytes) may cause Git, compilers, or POSIX tooling using PATH_MAX buffers to fail.`,
          suggestedFix: 'Flatten the directory hierarchy or shorten segment names to stay well under 1024 bytes.',
        });
      }

      // Linux PATH_MAX (4096 bytes)
      if (relBytes >= LINUX_PATH_MAX_BYTES) {
        issues.push({
          id: `path-length:linux-path-max:${relPath}`,
          ruleId: 'path-length',
          ruleName: 'Excessive Path Lengths',
          certainty: 'conditional',
          severity: 'warning',
          platforms: ['linux'],
          path: relPath,
          summary: `Extremely long path (${relBytes} UTF-8 bytes) exceeds Linux PATH_MAX (4096)`,
          explanation: `Linux defines PATH_MAX as 4096 bytes. Combined with the local clone directory, this path (${relBytes} bytes) will fail in standard POSIX system calls and developer tools.`,
          suggestedFix: 'Reduce nesting depth and shorten directory/file names so the full path stays well below 4096 bytes.',
        });
      }
    }

    return issues;
  },
};
