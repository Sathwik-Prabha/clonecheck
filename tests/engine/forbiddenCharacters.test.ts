import { describe, expect, it } from 'vitest';
import { forbiddenCharactersRule } from '../../src/engine/rules/forbiddenCharacters';
import { GitTreeEntry } from '../../src/engine/types';

describe('forbiddenCharactersRule', () => {
  it('flags Windows-forbidden characters as confirmed errors', () => {
    const entries: GitTreeEntry[] = [
      { path: 'docs/what?.md', type: 'blob' },
      { path: 'assets/a<b.png', type: 'blob' },
      { path: 'assets/pipe|file.txt', type: 'blob' },
      { path: 'assets/quote"name.txt', type: 'blob' },
      { path: 'assets/star*.glob', type: 'blob' },
      { path: 'assets/back\\slash.txt', type: 'blob' },
    ];

    const issues = forbiddenCharactersRule.analyze(entries);
    expect(issues).toHaveLength(6);
    expect(issues.every((i) => i.certainty === 'confirmed' && i.severity === 'error')).toBe(true);
    expect(issues.every((i) => i.platforms.includes('windows'))).toBe(true);
  });

  it('flags colons as confirmed on Windows and conditional on macOS', () => {
    const entries: GitTreeEntry[] = [{ path: 'logs/2026-01-01T12:00.log', type: 'blob' }];
    const issues = forbiddenCharactersRule.analyze(entries);

    expect(issues).toHaveLength(2);
    const winIssue = issues.find((i) => i.platforms.includes('windows'));
    const macIssue = issues.find((i) => i.platforms.includes('macos'));
    expect(winIssue?.certainty).toBe('confirmed');
    expect(macIssue?.certainty).toBe('conditional');
    expect(macIssue?.severity).toBe('warning');
  });

  it('flags ASCII control characters as confirmed on Windows and conditional on macOS/Linux', () => {
    const entries: GitTreeEntry[] = [{ path: 'scripts/tab\tname.sh', type: 'blob' }];
    const issues = forbiddenCharactersRule.analyze(entries);

    expect(issues).toHaveLength(2);
    const winIssue = issues.find((i) => i.platforms.includes('windows'));
    const posixIssue = issues.find((i) => i.platforms.includes('linux'));
    expect(winIssue?.certainty).toBe('confirmed');
    expect(posixIssue?.certainty).toBe('conditional');
    expect(posixIssue?.platforms).toEqual(['macos', 'linux']);
  });

  it('flags NUL bytes as confirmed errors on all three operating systems', () => {
    const entries: GitTreeEntry[] = [{ path: 'weird/bad\u0000file.txt', type: 'blob' }];
    const issues = forbiddenCharactersRule.analyze(entries);

    expect(issues).toHaveLength(1);
    expect(issues[0]?.certainty).toBe('confirmed');
    expect(issues[0]?.platforms).toEqual(['windows', 'macos', 'linux']);
  });

  it('passes normal cross-platform paths cleanly', () => {
    const entries: GitTreeEntry[] = [
      { path: 'src/components/Button.tsx', type: 'blob' },
      { path: 'docs/v1.0.0-alpha_1 (draft).md', type: 'blob' },
    ];
    expect(forbiddenCharactersRule.analyze(entries)).toHaveLength(0);
  });
});
