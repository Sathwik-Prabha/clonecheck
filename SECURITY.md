# Security Policy

## Security Architecture

CloneCheck is designed with a minimal client-side attack surface:

- **Static client-side application:** No backend server stores user input, IP addresses, or repository metadata.
- **Read-only metadata inspection:** CloneCheck never clones repositories, executes repository code, or downloads file contents. Network requests are restricted strictly to `GET https://api.github.com/repos/{owner}/{repo}` and `GET https://api.github.com/repos/{owner}/{repo}/git/trees/{branch}?recursive=1` with `credentials: 'omit'` and `referrerPolicy: 'no-referrer'`.
- **No embedded credentials or telemetry:** The application embeds no API tokens, OAuth secrets, analytics, or external font/CDN requests.
- **Safe rendering & output encoding:** All external repository metadata and filenames are rendered via React text nodes (zero `dangerouslySetInnerHTML`) and escaped before inclusion in Markdown exports.
- **Production Content-Security-Policy (CSP):** Production builds (`dist/index.html`) inject a strict CSP restricting `connect-src` exclusively to `https://api.github.com`, `script-src` to `'self'`, and disabling `object-src`, `base-uri`, and `form-action`.

## Concise Threat Model

| Threat Surface | Risk | Mitigation in CloneCheck | Residual / Operational Notes |
| --- | --- | --- | --- |
| **Repository URL input** | SSRF-like redirect to non-GitHub hosts, credential leakage in URLs, custom ports, malformed paths | Strict parser (`src/engine/parseRepoUrl.ts`) allows only `github.com` / `www.github.com`, rejects embedded credentials, custom ports, non-HTTP(S) schemes, reserved routes, and invalid owner/repo segments | User-provided URL is never navigated to directly; only validated owner/repo segments are passed to `api.github.com` |
| **Untrusted GitHub API metadata** | Spoofed/malformed `html_url` (`javascript:`, phishing origin), path traversal (`..`) in `owner`/`repo`, runtime crashes on malformed JSON or headers | Runtime type checks, `..` rejection, `sanitizeGitHubHtmlUrl` enforcing `https://github.com`, safe date bounds checking, and defensive `AbortSignal` handling (`src/engine/githubClient.ts`, `ReportHeader.tsx`) | Relies on HTTPS/TLS integrity to `api.github.com` |
| **Hostile filenames in UI & exports** | XSS in DOM or Markdown/HTML injection (`<img ...>`, backtick breakout, newline heading forgery) when users paste exported `.md` into GitHub Issues/PRs | React plain-text escaping in DOM; `escapeMarkdownCode` (dynamic backtick fence + control-char escaping) and `escapeMarkdownText` in `src/engine/exporters.ts` | JSON exports preserve raw strings verbatim by design; downstream JSON consumers should treat strings as untrusted |
| **Incomplete / truncated scans** | False sense of security if a giant repo is silently truncated or a cancelled scan displays stale results | Truncated trees force `scanStatus: 'partial'` and `incomplete-*` OS statuses; `useScanner` guards against overlapping scan/cancel races | Unlisted entries beyond GitHub's recursive tree cap cannot be checked in browser mode |
| **Dependency supply chain** | Compromised or vulnerable third-party packages | Minimal 4-package production runtime graph (`react`, `react-dom`, `scheduler`, `lucide-react`), committed `package-lock.json`, deterministic `npm ci` in CI, `sourcemap: false` | Dev-only build/test tooling (`vite`, `vitest`, transitive `picomatch`) is not shipped in `dist/` but should be kept updated via lockfile maintenance |

### Recommended Static Hosting HTTP Headers

When deploying `dist/` to a static host (GitHub Pages, Cloudflare Pages, Netlify, Vercel, Nginx), add HTTP headers that cannot be enforced via `<meta>` tags:

- `X-Frame-Options: DENY` (or CSP `frame-ancestors 'none'`)
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: no-referrer`

## Reporting a Vulnerability

If you discover a security vulnerability in CloneCheck (such as XSS, Markdown injection, unsafe URL handling, or dependency issues):

1. **Do not** disclose the issue publicly in a GitHub issue before maintainers have had a chance to investigate.
2. Report it privately via GitHub Security Advisories (**Security → Advisories → Report a vulnerability**) on the repository where CloneCheck is hosted, or contact the project maintainer directly.
3. Include a clear description of the issue, minimal reproduction steps, and affected versions.

We aim to acknowledge reports within 72 hours and provide a fix or mitigation plan promptly once confirmed.
