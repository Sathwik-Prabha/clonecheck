import { describe, expect, it } from 'vitest';
import { parseGitHubRepoUrl, validateGitHubRepoInput } from '../../src/engine/parseRepoUrl';
import { ScanError } from '../../src/engine/types';

describe('parseGitHubRepoUrl', () => {
  it('parses standard HTTPS GitHub URLs', () => {
    const parsed = parseGitHubRepoUrl('https://github.com/octocat/Hello-World');
    expect(parsed).toEqual({
      owner: 'octocat',
      repo: 'Hello-World',
      canonicalUrl: 'https://github.com/octocat/Hello-World',
      note: null,
    });
  });

  it('strips .git suffix (case-insensitively) and trailing slashes', () => {
    const parsed = parseGitHubRepoUrl('https://github.com/facebook/react.GIT/');
    expect(parsed.owner).toBe('facebook');
    expect(parsed.repo).toBe('react');
    expect(parsed.canonicalUrl).toBe('https://github.com/facebook/react');
  });

  it('accepts www.github.com, missing scheme, SCP-style SSH, and owner/repo shorthand', () => {
    expect(parseGitHubRepoUrl('https://www.github.com/vitejs/vite').repo).toBe('vite');
    expect(parseGitHubRepoUrl('github.com/vitest-dev/vitest').owner).toBe('vitest-dev');
    expect(parseGitHubRepoUrl('git@github.com:tailwindlabs/tailwindcss.git')).toEqual({
      owner: 'tailwindlabs',
      repo: 'tailwindcss',
      canonicalUrl: 'https://github.com/tailwindlabs/tailwindcss',
      note: null,
    });
    expect(parseGitHubRepoUrl('microsoft/TypeScript').canonicalUrl).toBe(
      'https://github.com/microsoft/TypeScript'
    );
  });

  it('accepts standard GitHub SSH URIs and normalizes them to canonical HTTPS URLs', () => {
    const acceptedSshUris = [
      'ssh://git@github.com/octocat/Hello-World.git',
      'ssh://git@github.com/octocat/Hello-World',
      'ssh://git@github.com/octocat/Hello-World.git/',
      'SSH://git@GITHUB.COM/octocat/Hello-World.GIT',
      '  ssh://git@github.com/octocat/Hello-World.git  ',
    ];

    for (const uri of acceptedSshUris) {
      expect(parseGitHubRepoUrl(uri)).toEqual({
        owner: 'octocat',
        repo: 'Hello-World',
        canonicalUrl: 'https://github.com/octocat/Hello-World',
        note: null,
      });
    }
  });

  it('rejects malformed, unauthorized, credentialed, ported, or query/fragment SSH URIs', () => {
    const rejectedSshUris = [
      'ssh://git@gitlab.com/octocat/Hello-World.git',
      'ssh://git@www.github.com/octocat/Hello-World.git',
      'ssh://github.com/octocat/Hello-World.git',
      'ssh://alice@github.com/octocat/Hello-World.git',
      'ssh://GIT@github.com/octocat/Hello-World.git',
      'ssh://git:secret@github.com/octocat/Hello-World.git',
      'ssh://git:@github.com/octocat/Hello-World.git',
      'ssh://git@github.com:2222/octocat/Hello-World.git',
      'ssh://git@github.com:22/octocat/Hello-World.git',
      'ssh://git@github.com/octocat/Hello-World.git?ref=main',
      'ssh://git@github.com/octocat/Hello-World.git?',
      'ssh://git@github.com/octocat/Hello-World.git#readme',
      'ssh://git@github.com/octocat/Hello-World.git#',
      'ssh://git@github.com/octocat',
      'ssh://git@github.com/',
      'ssh://git@github.com/octocat/.git',
      'ssh://git@github.com/octocat/Hello-World/tree/main',
      'ssh://git@github.com//octocat/Hello-World.git',
      'ssh://git@github.com/octocat//Hello-World.git',
      'ssh://git@github.com/a/../octocat/Hello-World.git',
      'ssh://git@github.com/octocat/..',
      'ssh://git@github.com/octocat%2Fevil/Hello-World.git',
      'ssh://git@github.com/octocat\\Hello-World.git',
      'ssh://git@github.com/foo--bar/Hello-World.git',
      'ssh://git@github.com/settings/Hello-World.git',
    ];

    for (const uri of rejectedSshUris) {
      expect(() => parseGitHubRepoUrl(uri), `Expected rejection for: ${uri}`).toThrow(ScanError);
      try {
        parseGitHubRepoUrl(uri);
      } catch (err) {
        expect(err).toBeInstanceOf(ScanError);
        expect((err as ScanError).code).toBe('INVALID_URL');
      }
    }
  });

  it('normalizes /tree/, /blob/, and /commits/ subpaths with an explanatory note', () => {
    for (const sub of ['tree/main/src', 'blob/main/README.md', 'commits/main']) {
      const parsed = parseGitHubRepoUrl(`https://github.com/octocat/Hello-World/${sub}`);
      expect(parsed.owner).toBe('octocat');
      expect(parsed.repo).toBe('Hello-World');
      expect(parsed.note).toContain('default branch');
    }
  });

  it('rejects empty inputs, non-GitHub hosts, credentials, custom ports, invalid SSH, consecutive hyphens, and reserved routes', () => {
    const invalidInputs = [
      '',
      '   ',
      'https://gitlab.com/owner/repo',
      'https://user:token@github.com/owner/repo',
      'https://github.com:8443/octocat/Hello-World',
      'git@github.com:octocat/.git',
      'alice@github.com:octocat/Hello-World.git',
      'git@gitlab.com:octocat/Hello-World.git',
      'https://github.com/foo--bar/repo',
      'https://github.com/only-owner',
      'https://github.com/owner/..',
      'https://github.com/octocat%2Fevil/repo',
      'https://github.com/settings/tokens',
      'https://github.com/octocat/Hello-World/issues/1',
      'javascript:alert(1)',
      'data:text/html,<script>alert(1)</script>',
      'ftp://github.com/octocat/Hello-World',
      'not a url at all',
    ];

    for (const input of invalidInputs) {
      expect(() => parseGitHubRepoUrl(input)).toThrow(ScanError);
      try {
        parseGitHubRepoUrl(input);
      } catch (err) {
        expect(err).toBeInstanceOf(ScanError);
        expect((err as ScanError).code).toBe('INVALID_URL');
      }
    }
  });

  it('validates accepted HTTPS, SCP SSH, standard SSH URI, and shorthand inputs as valid and rejects invalid inputs consistently', () => {
    expect(validateGitHubRepoInput('https://github.com/octocat/Hello-World')).toBeNull();
    expect(validateGitHubRepoInput('git@github.com:octocat/Hello-World.git')).toBeNull();
    expect(validateGitHubRepoInput('ssh://git@github.com/octocat/Hello-World.git')).toBeNull();
    expect(validateGitHubRepoInput('octocat/Hello-World')).toBeNull();
    expect(validateGitHubRepoInput('github.com/octocat/Hello-World')).toBeNull();

    expect(validateGitHubRepoInput('https://gitlab.com/octocat/Hello-World')).toContain(
      'not supported'
    );
    expect(validateGitHubRepoInput('ssh://alice@github.com/octocat/Hello-World.git')).toContain(
      '"git" username'
    );
    expect(validateGitHubRepoInput('ssh://git@github.com:2222/octocat/Hello-World.git')).toContain(
      'Custom ports'
    );
    expect(validateGitHubRepoInput('git@github.com:octocat/.git')).toContain(
      'not a valid GitHub repository name'
    );
    expect(validateGitHubRepoInput('')).toContain('Enter a public GitHub repository URL');
  });
});
