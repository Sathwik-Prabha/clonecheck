# CloneCheck — Project Status

- **Last updated:** 2026-12-31
- **Release target:** `v0.1.0` (synchronized with `package.json` via Vite `__APP_VERSION__`)
- **Current phase:** Release readiness verification (local)
- **Status:** Complete (awaiting Harish's approval before any remote push or public release)

## Completed Work

- **Verified baseline & Git setup (`83d9cdd`):** Established `AGENTS.md`, `PROJECT_STATUS.md`, `v0.1.0` alignment, and local Git `main` branch respecting existing Git identity.
- **Parallel read-only audits:** Completed independent reviews by **Agent 1 (Core Engineering Reviewer)** (9 findings) and **Agent 3 (QA & Security Engineer)** (2 High, 5 Medium, 4 Low findings).
- **Engine & security hardening (`1ab4cf8`):**
  - Sanitized untrusted `html_url` (`https://github.com`), validated API metadata runtime types & rejected `..` traversal, safe-bounded `x-ratelimit-reset`, handled `Retry-After`/secondary rate limits and tree-phase 404s, enforced `credentials: 'omit'` and `referrerPolicy: 'no-referrer'`.
  - Fixed Markdown/HTML injection via dynamic backtick fencing (`escapeMarkdownCode`) and prose escaping (`escapeMarkdownText`).
  - Fixed `AbortSignal` handling during `response.json()` body reads and `useScanner` overlapping-scan/cancel race conditions.
  - Added Win32 superscript device names (`COM¹`–`COM³`, `LPT¹`–`LPT³`), fixed mixed trailing space/period detection, removed duplicate Windows `MAX_PATH` alerts on >255-unit segments, made NFC/NFD sorting deterministic, and hardened URL parsing.
  - Extracted inline theme bootstrap into `public/theme-init.js` and added production-only CSP injection in `vite.config.ts`.
  - Expanded Vitest suite from 41 to 48 automated tests across 10 files.
- **Visual identity & accessibility upgrade (`b2c238d` merged in `8f0cb40`):** Implemented by **Agent 2 (UI/UX Engineer)** on isolated branch `feat/ui-visual-identity` and reviewed before merge — exact brand palette (`#111318`, `#F7F7F2`, `#10B981`, `#F59E0B`, `#EF4444`), original geometric `CloneCheckLogo` + `favicon.svg`, expandable technical explanations (`Expand all` / `Collapse all`), `Skip to main content` keyboard navigation, collision multi-path copy, and deferred `URL.revokeObjectURL`.
- **Governance, ADRs, threat model, traceability & filter polish:** Added `docs/decisions/001–003`, `docs/traceability.md`, concise threat model in `SECURITY.md`, synchronized `README.md`/`CHANGELOG.md`, and fixed `Certainty` button truncation at `1280×800`.

## Verification Evidence

- **Checkpoint 008 dependency integration (Node 26.13.1):** Copied the verified manifest and lockfile, pinning the dev dependency to `vitest@4.1.12` and retaining `vite@6.4.6` for the production build. The local `npm ci --ignore-scripts --no-audit --no-fund --fetch-retries=0` exited `1` with `ENOTFOUND` for the npm registry. Using the checkpoint copy's installed dependencies, `npm run typecheck`, `npm test` (48 mocked/synthetic tests across 10 files), and `npm run build` each exited `0` in the main workspace. The checkpoint records a successful clean install and zero findings in both prior audits. Node 20/22 CI runs remain unverified.
- `npm run typecheck` (`tsc --noEmit`): **PASS** (exit `0`)
- `npm test` (`vitest run`): **PASS** (exit `0` — 10 test files, **48 mocked/synthetic tests**)
- `npm run build` (`tsc --noEmit && vite build`): **PASS** (exit `0` — `dist/index.html` 1.15 kB with strict CSP, CSS 5.22 kB gzip, JS 90.86 kB gzip)
- **Live GitHub API & Browser E2E (`http://127.0.0.1:4173/`):** **PASS** (zero console errors, zero CSP violations) across desktop `1280×800`, tablet `768×1024`, and mobile `390×844`; verified dark/light toggle, keyboard navigation (`Tab`/`Enter`/`Space`), collapsible `Rule ID` details, JSON/Markdown downloads, invalid URL, 404/private handling, clean scans (`octocat/Hello-World`, `vitejs/vite`, `python/cpython`, `git/git`, `kubernetes/kubernetes`), truncated scans (`torvalds/linux`, `elastic/elasticsearch` with 6 Windows `MAX_PATH` findings), and malformed tree handling (`nodejs/node`). *(Note: the 2-line `Certainty` filter width adjustment was verified by typecheck, tests, and production build; re-screenshotting at 1280×800 was not re-run.)*

## Remaining Limitations & Deferred Risks

- **Unauthenticated GitHub API limits:** 60 req/hr per IP (2 req/scan); private repositories return HTTP 404; giant repos truncate (`truncated: true`) or occasionally fail payload limits (`nodejs/node`).
- **Path-only scope:** Does not inspect file contents, symlinks, submodule trees, line endings, permissions, or build/runtime toolchains.
- **Dev-only dependency hygiene:** The Checkpoint 008 lockfile retains `picomatch@4.0.7` as a dev-only transitive dependency. Audit evidence is from the checkpoint candidate.
- **Testing scope:** Automated tests cover 100% of engine modules (48 unit tests); UI/hook behavior was verified via live browser E2E rather than React Testing Library component tests, and ESLint is not configured.

## Next Action

Await Harish's review of local commits and explicit approval before configuring a remote, pushing, or tagging `v0.1.0`.
