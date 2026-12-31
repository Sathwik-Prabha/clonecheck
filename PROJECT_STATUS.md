# CloneCheck — Project Status

- **Last updated:** 2026-12-31
- **Release target:** `v0.1.0` (synchronized with `package.json` via Vite `__APP_VERSION__`)
- **Current phase:** Checkpoint 019 — SSH URI validation fix & Evidence-First Verification Harness (`fix/ssh-uri-and-evidence-harness`, branched from `main` `b28dffe`)
- **Status:** Complete locally; awaiting Harish's explicit approval before pushing, opening remote PR, merging, or deploying

## Completed Work

- **Merged on `main` through `b28dffe`:**
  - `83d9cdd`: Baseline `v0.1.0` setup, `AGENTS.md`, `PROJECT_STATUS.md`, and local Git history.
  - `1ab4cf8`: Hardened GitHub API metadata/URL validation, Markdown escaping, rule edge cases, `AbortSignal`/`useScanner` concurrency, and production CSP.
  - `b2c238d` / `8f0cb40`: Minimalist technical UI identity (`#111318`, `#F7F7F2`, `#10B981`, `#F59E0B`, `#EF4444`), geometric logo, and expandable issue details.
  - `8158c7b`: ADRs (`docs/decisions/001–003`), `docs/traceability.md`, threat model in `SECURITY.md`, and `Certainty` filter width fix.
  - `aa015f5` / `c63e969` / `8ea23ed`: Pinned Vitest `4.1.12` and merged GitHub Pages deployment workflow.
  - `4fa7c8e` / `2bd390b` / `b28dffe` (PR #2): Semantic repository input validation, singular/plural labels, and in-flow skip-link fix; CI run `52995463959` passed and GitHub Pages deployed live at `https://sathwik-prabha.github.io/clonecheck/`.
- **Branch `fix/ssh-uri-and-evidence-harness` (2 separate local commits from `b28dffe`):**
  1. **Commit 1 (`5191bba` — `fix(parser): support standard GitHub SSH repository URIs`):**
     - Added `parseGitHubSshUri()` in `src/engine/parseRepoUrl.ts` supporting `ssh://git@github.com/owner/repo[.git][/]` alongside SCP-style `git@github.com:owner/repo.git`, HTTPS, and `owner/repo` shorthand.
     - Normalizes accepted SSH inputs to canonical `https://github.com/{owner}/{repo}` for public GitHub REST API metadata requests (zero SSH connections, zero content downloads, zero CSP/permission changes).
     - Rejects unauthorized hosts (`gitlab.com`, `www.github.com`), missing/non-`git` usernames, passwords (including empty `git:@`), custom ports (`:2222`, `:22`), query strings, fragments, backslashes, encoded slashes, dot traversal, empty segments, and extra path segments; reuses existing owner/repo validation.
     - Aligned `RepoInputForm.tsx` description/empty-validity copy, `parseRepoUrl.ts` error messages, and `README.md` supported format list; added regression unit tests in `tests/engine/parseRepoUrl.test.ts` and `tests/engine/githubClient.test.ts`.
  2. **Commit 2 (`docs: integrate evidence-first verification harness`):**
     - Appended Section `## 8. Evidence-First Verification Harness` to `AGENTS.md` with original Sections 1–7 verified byte-for-byte unchanged (`+15/-0`).
     - Updated `PROJECT_STATUS.md` with Checkpoint 019 verification evidence and remaining uncertainties.

## Verification Evidence (Evidence-First Classification)

- **Automated local checks — VERIFIED:**
  - `npm run typecheck` (`tsc --noEmit`): exit `0`
  - `npm test` (`vitest run`, Vitest `4.1.12`): exit `0` — 10 test files, **53/53 mocked/synthetic tests** (`+3` tests covering accepted SSH URIs, 25 rejected SSH URI variants, `validateGitHubRepoInput`, and end-to-end `scanGitHubRepository` HTTPS normalization for `ssh://git@github.com/octocat/Hello-World.git`)
  - `npm run build` (`tsc --noEmit && vite build`): exit `0` — `dist/index.html` 1.15 kB (CSP unchanged), CSS 5.26 kB gzip, JS 91.88 kB gzip
- **`AGENTS.md` preservation — VERIFIED:** `git diff --unified=2 AGENTS.md` confirmed strictly `+15/-0` appended after Section 7; zero edits to Sections 1–7.
- **Live browser UI, validation, mobile (`375×812`), console & CSP (`http://127.0.0.1:4173/`, reported by browser subagent and visually checked via `final_step_112.png`) — VERIFIED:**
  - `ssh://git@github.com/octocat/Hello-World.git`: `type="text"`, `:valid === true`, `:invalid === false`, `aria-invalid` absent; scan completed (`octocat/Hello-World`, `master`, `Complete scan`, `1 file`, `0 directories`, `0 findings`, `API quota: 52/60`).
  - `git@github.com:octocat/Hello-World.git` and `octocat/Hello-World`: `:valid === true`, `:invalid === false`, `aria-invalid` absent.
  - Invalid SSH URIs (`ssh://git@gitlab.com/...`, `ssh://git@github.com:2222/...`, `ssh://alice@github.com/...`): `:invalid === true`; submitting `ssh://alice@github.com/octocat/Hello-World.git` rendered `#scan-error-banner` (`role="alert"`) with `"git" username` error and set `aria-invalid="true"` + `aria-describedby="scan-error-banner"`; correcting to `ssh://git@github.com/octocat/Hello-World.git` immediately cleared both attributes.
  - Mobile `375×812`: zero horizontal overflow (`bodyBox.width = 360`, `maxRight = 360 <= 375`); `0` console errors; `0` CSP violations.
- **Live browser cross-origin network capture (`api.github.com` `fetch` trace) — BLOCKED:**
  - `page.networkRequests()` captured only same-origin `http://127.0.0.1:4173/` asset requests (`GET 200`/`304`); `page.waitForResponse` for `api.github.com` timed out and `window.performance.getEntriesByType('resource')` could not run because `page.evaluate()` is unsupported in the isolated browser worker. HTTPS-only normalization is independently **VERIFIED** via deterministic mocked `fetchImpl` in `tests/engine/githubClient.test.ts` and **INFERRED** in live browser via the live `52/60` quota update and returned `octocat/Hello-World` tree.
- **Remote PR / CI / Pages deployment for `fix/ssh-uri-and-evidence-harness` — NOT TESTED (awaiting approval):**
  - Branch has not been pushed, PR has not been opened, and GitHub Actions CI / Pages deployment have not run yet per Section 5 approval rules.

## Remaining Uncertainties & Blockers

- **Approval gate (blocker for remote steps):** Awaiting Harish's explicit approval to push `fix/ssh-uri-and-evidence-harness`, open the PR against `main`, verify CI, merge, and deploy.
- **Tool limitation (not a product defect):** Browser automation environment cannot capture live cross-origin `fetch` payloads in `page.networkRequests()` (marked `BLOCKED`).
- **Deferred note:** `docs/traceability.md` was not modified in this branch to keep the two commits strictly scoped to Task 1 and Task 2; can be refreshed in a follow-up if desired.

## Next Action

Await Harish's explicit approval to push `fix/ssh-uri-and-evidence-harness` to `origin` and open a single PR containing both commits against `main`.
