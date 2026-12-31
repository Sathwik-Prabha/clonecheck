import { describe, expect, it } from 'vitest';
import { windowsReservedNamesRule } from '../../src/engine/rules/windowsReservedNames';
import { GitTreeEntry } from '../../src/engine/types';

describe('windowsReservedNamesRule', () => {
  it('flags bare reserved device names, superscript COM/LPT variants, and names with extensions case-insensitively', () => {
    const entries: GitTreeEntry[] = [
      { path: 'CON', type: 'blob' },
      { path: 'docs/nul.txt', type: 'blob' },
      { path: 'src/Aux.tar.gz', type: 'blob' },
      { path: 'prn/config.json', type: 'blob' },
      { path: 'drivers/com1.c', type: 'blob' },
      { path: 'drivers/LPT9.md', type: 'blob' },
      { path: 'drivers/COM\u00B9.txt', type: 'blob' },
      { path: 'drivers/LPT\u00B2', type: 'blob' },
    ];

    const issues = windowsReservedNamesRule.analyze(entries);
    expect(issues).toHaveLength(8);
    expect(issues.every((i) => i.certainty === 'confirmed')).toBe(true);
    expect(issues.every((i) => i.severity === 'error')).toBe(true);
    expect(issues.every((i) => i.platforms.length === 1 && i.platforms[0] === 'windows')).toBe(
      true
    );
    expect(issues.map((i) => i.path)).toEqual([
      'CON',
      'docs/nul.txt',
      'src/Aux.tar.gz',
      'prn',
      'drivers/com1.c',
      'drivers/LPT9.md',
      'drivers/COM\u00B9.txt',
      'drivers/LPT\u00B2',
    ]);
  });

  it('produces valid Windows-safe suggested renames even when trailing spaces or periods exist', () => {
    const entries: GitTreeEntry[] = [
      { path: 'CON ', type: 'blob' },
      { path: 'CON.txt ', type: 'blob' },
      { path: 'NUL.', type: 'blob' },
    ];

    const issues = windowsReservedNamesRule.analyze(entries);
    expect(issues).toHaveLength(3);
    expect(issues[0]?.suggestedFix).toContain('"CON_file"');
    expect(issues[1]?.suggestedFix).toContain('"CON_file.txt"');
    expect(issues[2]?.suggestedFix).toContain('"NUL_file"');
  });

  it('deduplicates offending parent directories across multiple child files', () => {
    const entries: GitTreeEntry[] = [
      { path: 'aux', type: 'tree' },
      { path: 'aux/file1.ts', type: 'blob' },
      { path: 'aux/file2.ts', type: 'blob' },
      { path: 'aux/nested/file3.ts', type: 'blob' },
    ];

    const issues = windowsReservedNamesRule.analyze(entries);
    expect(issues).toHaveLength(1);
    expect(issues[0]?.path).toBe('aux');
  });

  it('does not flag safe filenames that merely contain reserved substrings', () => {
    const entries: GitTreeEntry[] = [
      { path: 'src/console.ts', type: 'blob' },
      { path: 'src/config.json', type: 'blob' },
      { path: 'src/nullable.ts', type: 'blob' },
      { path: 'src/com10.txt', type: 'blob' },
      { path: 'src/com0.txt', type: 'blob' },
      { path: 'src/lpt0.txt', type: 'blob' },
      { path: 'src/auxiliary/index.ts', type: 'blob' },
    ];

    expect(windowsReservedNamesRule.analyze(entries)).toHaveLength(0);
  });
});
