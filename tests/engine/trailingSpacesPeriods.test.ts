import { describe, expect, it } from 'vitest';
import { trailingSpacesPeriodsRule } from '../../src/engine/rules/trailingSpacesPeriods';
import { GitTreeEntry } from '../../src/engine/types';

describe('trailingSpacesPeriodsRule', () => {
  it('flags files and directories ending with spaces, periods, or mixed trailing runs', () => {
    const entries: GitTreeEntry[] = [
      { path: 'notes/draft ', type: 'blob' },
      { path: 'notes/version.', type: 'blob' },
      { path: 'notes/mixed. ', type: 'blob' },
      { path: 'bad-dir /child.txt', type: 'blob' },
      { path: 'dots./file.txt', type: 'blob' },
    ];

    const issues = trailingSpacesPeriodsRule.analyze(entries);
    expect(issues).toHaveLength(5);
    expect(issues.every((i) => i.certainty === 'confirmed' && i.severity === 'error')).toBe(true);
    expect(issues.every((i) => i.platforms.length === 1 && i.platforms[0] === 'windows')).toBe(
      true
    );

    const mixed = issues.find((i) => i.path === 'notes/mixed. ');
    expect(mixed?.summary).toContain('trailing spaces and periods');
    expect(mixed?.suggestedFix).toContain('"mixed"');
  });

  it('allows hidden dotfiles, leading spaces, and normal extensions', () => {
    const entries: GitTreeEntry[] = [
      { path: '.gitignore', type: 'blob' },
      { path: '.github/workflows/ci.yml', type: 'blob' },
      { path: 'src/file.v1.2.ts', type: 'blob' },
      { path: 'docs/my file name.md', type: 'blob' },
    ];

    expect(trailingSpacesPeriodsRule.analyze(entries)).toHaveLength(0);
  });
});
