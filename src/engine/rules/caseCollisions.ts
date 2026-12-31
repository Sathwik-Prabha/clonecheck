import { CompatibilityIssue, CompatibilityRule, GitTreeEntry } from '../types';
import { comparePaths, extractUniquePathNodes, PathNode } from './pathUtils';

export const caseCollisionsRule: CompatibilityRule = {
  id: 'case-collisions',
  name: 'Case-Insensitive Collisions',
  description:
    'Detects files and directories whose paths differ only by letter case, causing conflicts on case-insensitive filesystems.',

  analyze(entries: readonly GitTreeEntry[]): CompatibilityIssue[] {
    const nodes = extractUniquePathNodes(entries);
    const groups = new Map<string, PathNode[]>();

    for (const node of nodes) {
      const folded = node.path.toLowerCase();
      const group = groups.get(folded);
      if (group) {
        group.push(node);
      } else {
        groups.set(folded, [node]);
      }
    }

    const issues: CompatibilityIssue[] = [];

    for (const [foldedPath, group] of groups.entries()) {
      if (group.length < 2) {
        continue;
      }

      const sorted = [...group].sort((a, b) => comparePaths(a.path, b.path));
      const primary = sorted[0];
      if (!primary) {
        continue;
      }

      const allPaths = sorted.map((n) => n.path);
      const hasFile = sorted.some((n) => n.isFile);
      const hasDir = sorted.some((n) => n.isDirectory);

      if (hasFile && hasDir) {
        issues.push({
          id: `case-collisions:file-dir:${foldedPath}`,
          ruleId: 'case-collisions',
          ruleName: 'Case-Insensitive Collisions',
          certainty: 'conditional',
          severity: 'error',
          platforms: ['windows', 'macos'],
          path: primary.path,
          relatedPaths: allPaths,
          summary: `Case-insensitive file/directory collision (${allPaths.length} paths)`,
          explanation: `The paths ${allPaths.map((p) => `"${p}"`).join(' and ')} differ only by case, and at least one is a file while another is a directory. On default case-insensitive Windows (NTFS) and macOS (APFS) volumes, Git cannot check out both a file and a directory at the same case-folded path.`,
          suggestedFix:
            'Rename either the file or the directory so their names remain distinct when compared case-insensitively (e.g., use distinct words or consistent lowercase naming).',
        });
      } else if (hasFile) {
        issues.push({
          id: `case-collisions:file:${foldedPath}`,
          ruleId: 'case-collisions',
          ruleName: 'Case-Insensitive Collisions',
          certainty: 'conditional',
          severity: 'error',
          platforms: ['windows', 'macos'],
          path: primary.path,
          relatedPaths: allPaths,
          summary: `Case-insensitive filename collision (${allPaths.length} files)`,
          explanation: `The files ${allPaths.map((p) => `"${p}"`).join(', ')} differ only in capitalization. On default case-insensitive filesystems (standard Windows NTFS and macOS APFS), cloning overwrites one file with another and leaves the working tree immediately modified. Case-sensitive volumes (such as Linux ext4 or case-sensitive APFS) are unaffected.`,
          suggestedFix:
            'Consolidate or rename the colliding files so every path is unique regardless of letter case (use `git mv` on a case-sensitive environment or a two-step temporary rename).',
        });
      } else {
        issues.push({
          id: `case-collisions:dir:${foldedPath}`,
          ruleId: 'case-collisions',
          ruleName: 'Case-Insensitive Collisions',
          certainty: 'conditional',
          severity: 'warning',
          platforms: ['windows', 'macos'],
          path: primary.path,
          relatedPaths: allPaths,
          summary: `Case-insensitive directory collision (${allPaths.length} directories)`,
          explanation: `The directories ${allPaths.map((p) => `"${p}"`).join(', ')} differ only in letter case. On default case-insensitive Windows and macOS filesystems, their contents merge into a single directory on disk, which can break case-sensitive imports, module resolution, and Git tracking.`,
          suggestedFix:
            'Merge these directories into a single consistently cased directory name and update all import/file references.',
        });
      }
    }

    return issues;
  },
};
