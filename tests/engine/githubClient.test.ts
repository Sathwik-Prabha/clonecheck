import { describe, expect, it } from 'vitest';
import {
  parseRateLimitHeaders,
  sanitizeGitHubHtmlUrl,
  scanGitHubRepository,
} from '../../src/engine';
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
  it('fetches default branch (including branches with slashes) and recursive Git tree without downloading file contents', async () => {
    const requestedUrls: string[] = [];
    const fetchInitChecks: RequestInit[] = [];

    const mockFetch: typeof fetch = async (input, init) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      requestedUrls.push(url);
      if (init) fetchInitChecks.push(init);

      if (url.endsWith('/repos/octocat/demo')) {
        return mockJsonResponse({
          name: 'demo',
          full_name: 'octocat/demo',
          html_url: 'https://github.com/octocat/demo',
          default_branch: 'release/v1.0',
          description: 'Demo repository',
          private: false,
          owner: { login: 'octocat' },
        });
      }

      if (url.includes('/git/trees/release%2Fv1.0?recursive=1')) {
        return mockJsonResponse({
          sha: 'tree-sha-1',
          truncated: false,
          tree: [
            null,
            { path: '', type: 'blob' },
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

    expect(requestedUrls).toEqual([
      'https://api.github.com/repos/octocat/demo',
      'https://api.github.com/repos/octocat/demo/git/trees/release%2Fv1.0?recursive=1',
    ]);
    expect(fetchInitChecks[0]?.credentials).toBe('omit');
    expect(fetchInitChecks[0]?.referrerPolicy).toBe('no-referrer');
    expect(report.repository.defaultBranch).toBe('release/v1.0');
    expect(report.scanStatus).toBe('complete');
    expect(report.issues).toHaveLength(1);
    expect(report.issues[0]?.ruleId).toBe('windows-reserved-names');
    expect(report.rateLimit?.remaining).toBe(58);
  });

  it('normalizes ssh://git@github.com URIs directly into HTTPS GitHub REST API requests', async () => {
    const requestedUrls: string[] = [];

    const mockFetch: typeof fetch = async (input) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      requestedUrls.push(url);
      if (url === 'https://api.github.com/repos/octocat/Hello-World') {
        return mockJsonResponse({
          name: 'Hello-World',
          full_name: 'octocat/Hello-World',
          html_url: 'https://github.com/octocat/Hello-World',
          default_branch: 'master',
          private: false,
          owner: { login: 'octocat' },
        });
      }
      if (url === 'https://api.github.com/repos/octocat/Hello-World/git/trees/master?recursive=1') {
        return mockJsonResponse({
          sha: 'abc',
          truncated: false,
          tree: [{ path: 'README', type: 'blob' }],
        });
      }
      throw new Error(`Unexpected URL: ${url}`);
    };

    const report = await scanGitHubRepository('ssh://git@github.com/octocat/Hello-World.git', {
      fetchImpl: mockFetch,
    });

    expect(requestedUrls).toEqual([
      'https://api.github.com/repos/octocat/Hello-World',
      'https://api.github.com/repos/octocat/Hello-World/git/trees/master?recursive=1',
    ]);
    expect(report.repository.htmlUrl).toBe('https://github.com/octocat/Hello-World');
    expect(report.stats.fileCount).toBe(1);
  });

  it('sanitizes untrusted html_url and path-traversal metadata fields', async () => {
    expect(sanitizeGitHubHtmlUrl('javascript:alert(1)', 'octocat', 'demo')).toBe(
      'https://github.com/octocat/demo'
    );
    expect(sanitizeGitHubHtmlUrl('https://evil.example/octocat/demo', 'octocat', 'demo')).toBe(
      'https://github.com/octocat/demo'
    );
    expect(sanitizeGitHubHtmlUrl('https://github.com/octocat/demo', 'octocat', 'demo')).toBe(
      'https://github.com/octocat/demo'
    );

    const requestedUrls: string[] = [];
    const mockFetch: typeof fetch = async (input) => {
      const url = String(input);
      requestedUrls.push(url);
      if (url.endsWith('/repos/octocat/demo')) {
        return mockJsonResponse({
          name: '..',
          full_name: 'octocat/demo',
          html_url: 'javascript:alert(1)',
          default_branch: 'main',
          private: false,
          owner: { login: '..' },
        });
      }
      return mockJsonResponse({ sha: 'ok', truncated: false, tree: [] });
    };

    const report = await scanGitHubRepository('https://github.com/octocat/demo', {
      fetchImpl: mockFetch,
    });
    expect(requestedUrls[1]).toBe(
      'https://api.github.com/repos/octocat/demo/git/trees/main?recursive=1'
    );
    expect(report.repository.htmlUrl).toBe('https://github.com/octocat/demo');
  });

  it('classifies HTTP 404 on metadata as NOT_FOUND_OR_PRIVATE and on tree as API_ERROR', async () => {
    const metadata404: typeof fetch = async () => mockJsonResponse({ message: 'Not Found' }, 404);
    await expect(
      scanGitHubRepository('https://github.com/acme/private-repo', { fetchImpl: metadata404 })
    ).rejects.toMatchObject({
      name: 'ScanError',
      code: 'NOT_FOUND_OR_PRIVATE',
      statusCode: 404,
    });

    const tree404: typeof fetch = async (input) => {
      if (String(input).endsWith('/repos/acme/broken-ref')) {
        return mockJsonResponse({
          name: 'broken-ref',
          default_branch: 'main',
          private: false,
          owner: { login: 'acme' },
        });
      }
      return mockJsonResponse({ message: 'Not Found' }, 404);
    };
    await expect(
      scanGitHubRepository('https://github.com/acme/broken-ref', { fetchImpl: tree404 })
    ).rejects.toMatchObject({
      name: 'ScanError',
      code: 'API_ERROR',
      statusCode: 404,
    });
  });

  it('handles primary rate limits (403/0), secondary rate limits (429 / Retry-After / abuse detection), and out-of-range reset headers safely', async () => {
    const headers = new Headers({
      'x-ratelimit-limit': '60',
      'x-ratelimit-remaining': '0',
      'x-ratelimit-reset': '999999999999999',
    });
    const parsed = parseRateLimitHeaders(headers);
    expect(parsed.resetAt).toBeNull();

    const primary403: typeof fetch = async () =>
      mockJsonResponse(
        { message: 'API rate limit exceeded' },
        403,
        { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': '1893456000' }
      );
    await expect(
      scanGitHubRepository('https://github.com/acme/repo', { fetchImpl: primary403 })
    ).rejects.toMatchObject({
      name: 'ScanError',
      code: 'RATE_LIMITED',
      statusCode: 403,
    });

    const secondary403: typeof fetch = async () =>
      mockJsonResponse(
        { message: 'You have triggered an abuse detection mechanism.' },
        403,
        { 'x-ratelimit-remaining': '55', 'retry-after': '60' }
      );
    try {
      await scanGitHubRepository('https://github.com/acme/repo', { fetchImpl: secondary403 });
      expect.fail('Expected secondary rate limit error');
    } catch (error) {
      expect(error).toBeInstanceOf(ScanError);
      expect((error as ScanError).code).toBe('RATE_LIMITED');
      expect((error as ScanError).message).toContain('60 seconds');
    }

    const oneSecond429: typeof fetch = async () =>
      mockJsonResponse({ message: 'Secondary rate limit' }, 429, { 'retry-after': '1' });
    await expect(
      scanGitHubRepository('https://github.com/acme/repo', { fetchImpl: oneSecond429 })
    ).rejects.toThrow('Wait 1 second before retrying.');
  });

  it('handles AbortSignal cancellation during fetch, body reading, and with custom abort reasons', async () => {
    // 1. Custom abort reason during fetch
    const controller1 = new AbortController();
    const fetchRejectCustom: typeof fetch = async (_input, init) => {
      controller1.abort('user-cancelled');
      throw init?.signal?.reason ?? 'user-cancelled';
    };
    await expect(
      scanGitHubRepository('https://github.com/acme/repo', {
        fetchImpl: fetchRejectCustom,
        signal: controller1.signal,
      })
    ).rejects.toMatchObject({ code: 'ABORTED' });

    // 2. Abort while streaming response.json()
    const controller2 = new AbortController();
    const fetchBodyAbort: typeof fetch = async () => {
      const fakeResponse = {
        ok: true,
        status: 200,
        headers: new Headers(),
        json: async () => {
          controller2.abort();
          throw new DOMException('Aborted', 'AbortError');
        },
      } as unknown as Response;
      return fakeResponse;
    };
    await expect(
      scanGitHubRepository('https://github.com/acme/repo', {
        fetchImpl: fetchBodyAbort,
        signal: controller2.signal,
      })
    ).rejects.toMatchObject({ code: 'ABORTED' });
  });

  it('classifies HTTP 409 on Git Trees API as EMPTY_REPOSITORY and non-JSON tree as API_ERROR', async () => {
    const emptyFetch: typeof fetch = async (input) => {
      if (String(input).endsWith('/repos/acme/empty')) {
        return mockJsonResponse({
          name: 'empty',
          default_branch: 'main',
          private: false,
          owner: { login: 'acme' },
        });
      }
      return mockJsonResponse({ message: 'Git Repository is empty.' }, 409);
    };

    await expect(
      scanGitHubRepository('https://github.com/acme/empty', { fetchImpl: emptyFetch })
    ).rejects.toMatchObject({
      code: 'EMPTY_REPOSITORY',
      statusCode: 409,
    });

    const malformedTreeFetch: typeof fetch = async (input) => {
      if (String(input).endsWith('/repos/acme/broken-json')) {
        return mockJsonResponse({
          name: 'broken-json',
          default_branch: 'main',
          private: false,
          owner: { login: 'acme' },
        });
      }
      return new Response('<html>502 truncated</html>', { status: 200 });
    };

    await expect(
      scanGitHubRepository('https://github.com/acme/broken-json', { fetchImpl: malformedTreeFetch })
    ).rejects.toMatchObject({
      code: 'API_ERROR',
    });
  });

  it('classifies fetch rejection as NETWORK_ERROR and marks truncated trees partial', async () => {
    const offlineFetch: typeof fetch = async () => {
      throw new TypeError('Failed to fetch');
    };
    await expect(
      scanGitHubRepository('https://github.com/acme/repo', { fetchImpl: offlineFetch })
    ).rejects.toMatchObject({ code: 'NETWORK_ERROR' });

    const truncatedFetch: typeof fetch = async (input) => {
      if (String(input).endsWith('/repos/acme/huge')) {
        return mockJsonResponse({
          name: 'huge',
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
      fetchImpl: truncatedFetch,
    });

    expect(report.scanStatus).toBe('partial');
    expect(report.truncated).toBe(true);
    expect(report.summaries.windows.status).toBe('incomplete-clear');
  });
});
