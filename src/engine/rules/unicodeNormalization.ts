import { CompatibilityIssue, CompatibilityRule, GitTreeEntry } from '../types';
import { extractUniquePathNodes, PathNode } from './pathUtils';

export const unicodeNormalizationRule: CompatibilityRule = {
  id: 'unicode-normalization',
  name: 'Unicode Normalization Conflicts',
  description:
    'Detects paths that collide after NFC/NFD normalization and non-NFC (decomposed) filenames that cause cross-platform Git drift.',

  analyze(entries: readonly GitTreeEntry[]): CompatibilityIssue[] {
    const nodes = extractUniquePathNodes(entries);
    const issues: CompatibilityIssue[] = [];

    // 1. Exact canonical NFC collisions (e.g., `caf\u00e9.txt` vs `cafe\u0301.txt`)
    const nfcGroups = new Map<string, PathNode[]>();
    for (const node of nodes) {
      const nfc = node.path.normalize('NFC');
      const group = nfcGroups.get(nfc);
      if (group) {
        group.push(node);
      } else {
        nfcGroups.set(nfc, [node]);
      }
    }

    const reportedCollisionSets = new Set<string>();

    for (const [nfcKey, group] of nfcGroups.entries()) {
      if (group.length < 2) {
        continue;
      }
      const allPaths = group.map((n) => n.path).sort((a, b) => a.localeCompare(b));
      const primary = allPaths[0];
      if (!primary) {
        continue;
      }

      reportedCollisionSets.add(allPaths.join('\0'));

      issues.push({
        id: `unicode-normalization:collision:${nfcKey}`,
        ruleId: 'unicode-normalization',
        ruleName: 'Unicode Normalization Conflicts',
        certainty: 'conditional',
        severity: 'error',
        platforms: ['macos'],
        path: primary,
        relatedPaths: allPaths,
        summary: `Unicode normalization collision (${allPaths.length} canonically equivalent paths)`,
        explanation: `These paths normalize to the same Unicode NFC sequence ("${nfcKey}") but use different byte encodings (such as precomposed NFC vs. decomposed NFD accents). macOS APFS is normalization-insensitive and HFS+ enforces NFD, causing these paths to collide on checkout.`,
        suggestedFix:
          'Remove or rename the duplicate path and standardize all filenames on Unicode NFC (precomposed) encoding or plain ASCII.',
      });
    }

    // 2. Combined case + normalization collisions (e.g., `Caf\u00e9.txt` vs `cafe\u0301.txt`)
    // Exclude groups already captured by exact NFC collision or pure ASCII/identical-form case collision.
    const nfcFoldedGroups = new Map<string, PathNode[]>();
    for (const node of nodes) {
      const key = node.path.normalize('NFC').toLowerCase();
      const group = nfcFoldedGroups.get(key);
      if (group) {
        group.push(node);
      } else {
        nfcFoldedGroups.set(key, [node]);
      }
    }

    for (const [foldedKey, group] of nfcFoldedGroups.entries()) {
      if (group.length < 2) {
        continue;
      }
      const allPaths = group.map((n) => n.path).sort((a, b) => a.localeCompare(b));
      if (reportedCollisionSets.has(allPaths.join('\0'))) {
        continue;
      }

      // If all paths already share the same naive lowercase string, caseCollisionsRule handles it.
      const distinctNaiveLower = new Set(allPaths.map((p) => p.toLowerCase()));
      if (distinctNaiveLower.size < 2) {
        continue;
      }

      const primary = allPaths[0];
      if (!primary) {
        continue;
      }

      issues.push({
        id: `unicode-normalization:case-collision:${foldedKey}`,
        ruleId: 'unicode-normalization',
        ruleName: 'Unicode Normalization Conflicts',
        certainty: 'conditional',
        severity: 'error',
        platforms: ['macos'],
        path: primary,
        relatedPaths: allPaths,
        summary: `Combined case and Unicode normalization collision (${allPaths.length} paths)`,
        explanation: `These paths differ in both letter case and Unicode normalization form (NFC vs. NFD) and resolve to the same entry on default macOS APFS/HFS+ filesystems.`,
        suggestedFix:
          'Consolidate or rename the colliding paths using distinct names and consistent Unicode NFC (or ASCII) encoding.',
      });
    }

    // 3. Decomposed (non-NFC) path segments (e.g., macOS NFD committed into Git)
    for (const node of nodes) {
      const nfcSegment = node.segment.normalize('NFC');
      if (node.segment === nfcSegment) {
        continue;
      }

      issues.push({
        id: `unicode-normalization:non-nfc:${node.path}`,
        ruleId: 'unicode-normalization',
        ruleName: 'Unicode Normalization Conflicts',
        certainty: 'conditional',
        severity: 'warning',
        platforms: ['macos', 'linux', 'windows'],
        path: node.path,
        segment: node.segment,
        summary: `Non-NFC (decomposed Unicode) filename "${node.segment}"`,
        explanation:
          'This path segment contains decomposed Unicode characters (for example, NFD combining diacritics rather than precomposed NFC code points). Mixed NFC/NFD filenames frequently trigger phantom untracked/modified files in Git on macOS (depending on `core.precomposeunicode`) and subtle lookup bugs across Linux, Windows, and macOS.',
        suggestedFix: `Re-encode the filename using Unicode NFC (precomposed) characters—or replace non-ASCII accents with ASCII equivalents—and commit the rename.`,
      });
    }

    return issues;
  },
};
