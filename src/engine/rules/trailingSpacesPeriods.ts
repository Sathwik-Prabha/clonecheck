import { CompatibilityIssue, CompatibilityRule, GitTreeEntry } from '../types';
import { extractUniquePathNodes } from './pathUtils';

export const trailingSpacesPeriodsRule: CompatibilityRule = {
  id: 'trailing-spaces-periods',
  name: 'Trailing Spaces & Periods',
  description:
    'Detects path segments ending with spaces or periods, which Windows Win32 APIs silently strip or reject.',

  analyze(entries: readonly GitTreeEntry[]): CompatibilityIssue[] {
    const nodes = extractUniquePathNodes(entries);
    const issues: CompatibilityIssue[] = [];

    for (const node of nodes) {
      if (node.segment === '.' || node.segment === '..') {
        continue;
      }

      const hasTrailingSpace = node.segment.endsWith(' ');
      const hasTrailingPeriod = node.segment.endsWith('.');

      if (!hasTrailingSpace && !hasTrailingPeriod) {
        continue;
      }

      const cleaned = node.segment.replace(/[ .]+$/, '') || 'renamed_item';
      const detail =
        hasTrailingSpace && hasTrailingPeriod
          ? 'trailing spaces and periods'
          : hasTrailingSpace
            ? 'a trailing space'
            : 'a trailing period (".")';

      issues.push({
        id: `trailing-spaces-periods:${node.path}`,
        ruleId: 'trailing-spaces-periods',
        ruleName: 'Trailing Spaces & Periods',
        certainty: 'confirmed',
        severity: 'error',
        platforms: ['windows'],
        path: node.path,
        segment: node.segment,
        summary: `Path segment "${node.segment}" ends with ${detail}`,
        explanation: `Windows Win32 path parsing strips trailing spaces and periods from file and directory names. Git for Windows will fail to check out "${node.path}" or produce broken working-tree entries on Windows.`,
        suggestedFix: `Remove trailing spaces and periods from "${node.segment}" (for example, rename to "${cleaned}").`,
      });
    }

    return issues;
  },
};
