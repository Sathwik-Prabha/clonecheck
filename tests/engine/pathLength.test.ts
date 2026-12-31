import { describe, expect, it } from 'vitest';
import {
  LINUX_PATH_MAX_BYTES,
  MACOS_PATH_MAX_BYTES,
  pathLengthRule,
  WINDOWS_REL_PATH_HIGH_THRESHOLD,
  WINDOWS_REL_PATH_WARN_THRESHOLD,
} from '../../src/engine/rules/pathLength';
import { GitTreeEntry } from '../../src/engine/types';

describe('pathLengthRule', () => {
  it('flags paths >= 200 chars as conditional Windows MAX_PATH warnings', () => {
    const longPath = `a/${'segment/'.repeat(25)}file.ts`;
    expect(longPath.length).toBeGreaterThanOrEqual(WINDOWS_REL_PATH_WARN_THRESHOLD);
    expect(longPath.length).toBeLessThan(WINDOWS_REL_PATH_HIGH_THRESHOLD);

    const issues = pathLengthRule.analyze([{ path: longPath, type: 'blob' }]);
    expect(issues).toHaveLength(1);
    expect(issues[0]?.certainty).toBe('conditional');
    expect(issues[0]?.severity).toBe('warning');
    expect(issues[0]?.platforms).toEqual(['windows']);
  });

  it('escalates paths >= 240 chars to conditional high-risk Windows MAX_PATH errors', () => {
    const veryLongPath = `packages/${'nested-dir/'.repeat(22)}component.tsx`;
    expect(veryLongPath.length).toBeGreaterThanOrEqual(WINDOWS_REL_PATH_HIGH_THRESHOLD);

    const issues = pathLengthRule.analyze([{ path: veryLongPath, type: 'blob' }]);
    const winIssue = issues.find((i) => i.platforms.includes('windows'));
    expect(winIssue?.certainty).toBe('conditional');
    expect(winIssue?.severity).toBe('error');
  });

  it('flags single segments over 255 bytes/UTF-16 units once without emitting redundant Windows MAX_PATH warnings', () => {
    const tooLongAscii = `${'x'.repeat(256)}.txt`;
    const issues = pathLengthRule.analyze([{ path: `dir/${tooLongAscii}`, type: 'blob' }]);

    expect(issues).toHaveLength(1);
    expect(issues[0]?.certainty).toBe('confirmed');
    expect(issues[0]?.severity).toBe('error');
    expect(issues[0]?.platforms).toEqual(['windows', 'macos', 'linux']);
  });

  it('flags multi-byte UTF-8 segments over 255 bytes on Linux even when under 255 UTF-16 units', () => {
    // 100 CJK characters = 300 UTF-8 bytes (> 255) but only 100 UTF-16 code units (<= 255)
    const cjkSegment = '漢'.repeat(100);
    const issues = pathLengthRule.analyze([{ path: cjkSegment, type: 'blob' }]);

    expect(issues).toHaveLength(1);
    expect(issues[0]?.certainty).toBe('confirmed');
    expect(issues[0]?.platforms).toEqual(['linux']);
  });

  it('handles emoji surrogate pairs (2 UTF-16 code units and 4 UTF-8 bytes each)', () => {
    // 128 emojis = 256 UTF-16 code units (> 255) and 512 UTF-8 bytes (> 255)
    const emojiSegment = '😀'.repeat(128);
    const issues = pathLengthRule.analyze([{ path: emojiSegment, type: 'blob' }]);
    expect(issues).toHaveLength(1);
    expect(issues[0]?.certainty).toBe('confirmed');
    expect(issues[0]?.platforms).toEqual(['windows', 'macos', 'linux']);
  });

  it('flags paths exceeding macOS PATH_MAX (1024) and Linux PATH_MAX (4096)', () => {
    const macPath = `${'folder1234/'.repeat(95)}end.txt`;
    expect(macPath.length).toBeGreaterThanOrEqual(MACOS_PATH_MAX_BYTES);
    expect(macPath.length).toBeLessThan(LINUX_PATH_MAX_BYTES);

    const macIssues = pathLengthRule.analyze([{ path: macPath, type: 'blob' }]);
    expect(macIssues.some((i) => i.platforms.includes('macos'))).toBe(true);
    expect(macIssues.some((i) => i.platforms.includes('linux'))).toBe(false);

    const linuxPath = `${'deepfolder/'.repeat(380)}end.txt`;
    const linuxIssues = pathLengthRule.analyze([{ path: linuxPath, type: 'blob' }]);
    expect(linuxIssues.some((i) => i.platforms.includes('linux'))).toBe(true);
  });

  it('passes normal repository paths cleanly including 199-char boundary', () => {
    const path199 = `${'a'.repeat(195)}.txt`;
    expect(path199.length).toBe(199);

    const entries: GitTreeEntry[] = [
      { path: path199, type: 'blob' },
      { path: 'src/engine/rules/pathLength.ts', type: 'blob' },
      { path: 'README.md', type: 'blob' },
    ];
    expect(pathLengthRule.analyze(entries)).toHaveLength(0);
  });
});
