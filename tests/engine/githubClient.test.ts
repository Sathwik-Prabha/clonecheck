import { describe, expect, it } from 'vitest';
import { scanGitHubRepository } from '../../src/engine';
import { ScanError } from '../../src/engine/types';

function mockJsonResponse(
  body: unknown,
  status = 200,
  headers: Record<string, string> = {}
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'x-ratelimit-limit': '60',
      'x-ratelimit-remaining': '58',
      'x-ratelimit-reset': '1893456000',
      ...headers,
    },
  });
}

describe('GitHub REST API client and end-to-end scan', () => {
  it('fetches default branch and recursive Git tree without downloading file contents', async () => {
    const requestedUrls: string[] = [];

    const mockFetch: typeof fetch = async (input) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      requestedUrls.push(url);

      if (url.endsWith('/repos/octocat/demo')) {
        return mockJsonResponse({
          name: 'demo',
          full_name: 'octocat/demo',
          html_url: 'https://github.com/octocat/demo',
          default_branch: 'main',
          description: 'Demo repository',
          private: false,
          owner: { login: 'octocat' },
        });
      }

      if (url.includes('/git/trees/main?recursive=1')) {
        return mockJsonResponse({
          sha: 'tree-sha-1',
          truncated: false,
          tree: [
            { path: 'README.md', type: 'blob' },
            { path: 'docs/con.txt', type: 'blob' },
          ],
        });
      }

      throw new Error(`Unexpected URL: ${url}`);
    };

    const report = await scanGitHubRepository('https://github.com/octocat/demo', {
      fetchImpl: mockFetch,
    });

    expect(requestedUrls).toHaveLength(2);
    expect(requestedUrls[0]).toBe('https://api.github.com/repos/octocat/demo');
    expect(requestedUrls[1]).toBe(
      'https://api.github.com/repos/octocat/demo/git/trees/main?recursive=1'
    );
    expect(report.repository.defaultBranch).toBe('main');
    expect(report.scanStatus).toBe('complete');
    expect(report.issues).toHaveLength(1);
    expect(report.issues[0]?.ruleId).toBe('windows-reserved-names');
    expect(report.rateLimit?.remaining).toBe(58);
  });

  it('classifies HTTP 404 as NOT_FOUND_OR_PRIVATE', async () => {
    const mockFetch: typeof fetch = async () =>
      mockJsonResponse({ message: 'Not Found' }, 404);

    await expect(
      scanGitHubRepository('https://github.com/acme/private-repo', { fetchImpl: mockFetch })
    ).rejects.toMatchObject({
      name: 'ScanError',
      code: 'NOT_FOUND_OR_PRIVATE',
      statusCode: 404,
    });
  });

  it('classifies HTTP 403 with zero rate limit remaining as RATE_LIMITED', async () => {
    const mockFetch: typeof fetch = async () =>
      mockJsonResponse(
        { message: 'API rate limit exceeded' },
        403,
        { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': '1893456000' }
      );

    await expect(
      scanGitHubRepository('https://github.com/acme/repo', { fetchImpl: mockFetch })
    ).rejects.toMatchObject({
      name: 'ScanError',
      code: 'RATE_LIMITED',
      statusCode: 403,
    });
  });

  it('classifies HTTP 409 on Git Trees API as EMPTY_REPOSITORY', async () => {
    const mockFetch: typeof fetch = async (input) => {
      const url = String(input);
      if (url.endsWith('/repos/acme/empty')) {
        return mockJsonResponse({
          name: 'empty',
          full_name: 'acme/empty',
          html_url: 'https://github.com/acme/empty',
          default_branch: 'main',
          private: false,
          owner: { login: 'acme' },
        });
      }
      return mockJsonResponse({ message: 'Git Repository is empty.' }, 409);
    };

    await expect(
      scanGitHubRepository('https://github.com/acme/empty', { fetchImpl: mockFetch })
    ).rejects.toMatchObject({
      name: 'ScanError',
      code: 'EMPTY_REPOSITORY',
      statusCode: 409,
    });
  });

  it('classifies fetch rejection as NETWORK_ERROR', async () => {
    const mockFetch: typeof fetch = async () => {
      throw new TypeError('Failed to fetch');
    };

    try {
      await scanGitHubRepository('https://github.com/acme/repo', { fetchImpl: mockFetch });
      expect.fail('Expected ScanError');
    } catch (error) {
      expect(error).toBeInstanceOf(ScanError);
      expect((error as ScanError).code).toBe('NETWORK_ERROR');
    }
  });

  it('marks reports partial when GitHub returns truncated: true', async () => {
    const mockFetch: typeof fetch = async (input) => {
      const url = String(input);
      if (url.endsWith('/repos/acme/huge')) {
        return mockJsonResponse({
          name: 'huge',
          full_name: 'acme/huge',
          html_url: 'https://github.com/acme/huge',
          default_branch: 'main',
          private: false,
          owner: { login: 'acme' },
        });
      }
      return mockJsonResponse({
        sha: 'huge-sha',
        truncated: true,
        tree: [{ path: 'README.md', type: 'blob' }],
      });
    };

    const report = await scanGitHubRepository('https://github.com/acme/huge', {
      fetchImpl: mockFetch,
    });

    expect(report.scanStatus).toBe('partial');
    expect(report.truncated).toBe(true);
    expect(report.summaries.windows.status).toBe('incomplete-clear');
  });
});
