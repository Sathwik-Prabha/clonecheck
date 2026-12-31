import { describe, expect, it } from 'vitest';
import { trailingSpacesPeriodsRule } from '../../src/engine/rules/trailingSpacesPeriods';
import { GitTreeEntry } from '../../src/engine/types';

describe('trailingSpacesPeriodsRule', () => {
  it('flags files and directories ending with a trailing space or trailing period', () => {
    const entries: GitTreeEntry[] = [
      { path: 'notes/draft ', type: 'blob' },
      { path: 'notes/version.', type: 'blob' },
      { path: 'bad-dir /child.txt', type: 'blob' },
      { path: 'dots./file.txt', type: 'blob' },
    ];

    const issues = trailingSpacesPeriodsRule.analyze(entries);
    expect(issues).toHaveLength(4);
    expect(issues.every((i) => i.certainty === 'confirmed' && i.severity === 'error')).toBe(true);
    expect(issues.every((i) => i.platforms.length === 1 && i.platforms[0] === 'windows')).toBe(
      true
    );
    expect(issues.map((i) => i.path)).toEqual([
      'notes/draft ',
      'notes/version.',
      'bad-dir ',
      'dots.',
    ]);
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
