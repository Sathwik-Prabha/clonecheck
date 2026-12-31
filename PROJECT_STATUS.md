# CloneCheck — Project Status

- **Last updated:** 2026-12-31
- **Release target:** `v0.1.0` (synchronized with `package.json` via Vite `__APP_VERSION__`)
- **Current phase:** Checkpoint 016 — Scoped validation, pluralization & skip-link fix branch (`fix/input-validation-pluralization-a11y`)
- **Status:** In progress (branch pushed; PR creation, PR CI run, and post-merge Pages deployment pending GitHub PR creation)

## Completed Work

- **Baseline & prior milestones (on `main` through `8ea23ed`):**
  - `83d9cdd`: Established `AGENTS.md`, `PROJECT_STATUS.md`, `v0.1.0` alignment, and local Git baseline.
  - `1ab4cf8`: Hardened GitHub API metadata/URL validation, Markdown escaping, rule edge cases, `AbortSignal`/`useScanner` concurrency, and production CSP.
  - `b2c238d` / `8f0cb40`: Upgraded minimalist technical UI identity (`#111318`, `#F7F7F2`, `#10B981`, `#F59E0B`, `#EF4444`), geometric logo, and expandable issue details.
  - `8158c7b`: Added ADRs (`docs/decisions/001–003`), `docs/traceability.md`, threat model in `SECURITY.md`, and `Certainty` filter width fix.
  - `aa015f5` / `c63e969` / `8ea23ed`: Pinned Vitest `4.1.12` and merged GitHub Pages deployment workflow (CI run `52991052621` passed; Pages live at `https://sathwik-prabha.github.io/clonecheck/` HTTP `200`).
- **Checkpoint 016 scoped fixes (`4fa7c8e` on `fix/input-validation-pluralization-a11y`):**
  - **Semantic input validation aligned with parser:** Exported `validateGitHubRepoInput()` from `src/engine/parseRepoUrl.ts`; changed `#github-repo-url` in `src/components/RepoInputForm.tsx` from `type="url"` to `type="text"` (`inputMode="url"`) with `setCustomValidity()` synced to `validateGitHubRepoInput()`, plus `aria-invalid` and `aria-describedby="scan-error-banner"` wired to `ErrorBanner`. Accepted SSH (`git@github.com:owner/repo.git`) and shorthand (`owner/repo`, `github.com/owner/repo`) inputs are no longer falsely marked `:invalid`.
  - **Singular/plural labels:** Fixed singular/plural formatting across `ReportHeader.tsx` (`file`/`files`, `directory`/`directories`, `submodule`/`submodules`, `finding`/`findings`), `TruncationBanner.tsx` (`entry`/`entries`), `IssueList.tsx` (`the 1 finding`), `exporters.ts` (Markdown summary counts), `src/engine/index.ts` (`path`/`paths`), and `githubClient.ts` (`second`/`seconds`).
  - **Skip-link overlap fix:** Changed skip link in `src/App.tsx` from `focus:fixed focus:top-3 focus:left-3` (which overlapped the header logo/title at viewports `<= 1270px`, including `375px`) to in-flow `focus:block focus:w-full` above `<Header>`.
  - **Unchanged per scope:** Initial quota display (`Header.tsx`), CSP (`vite.config.ts`, `index.html`), architecture, and dependencies (`package.json`, `package-lock.json`).

## Verification Evidence

- **Git sync:** `git pull --ff-only` on `main` exited `0` (`Already up to date.` at `8ea23ed`).
- **Automated local checks (on `fix/input-validation-pluralization-a11y`):**
  - `npm run typecheck` (`tsc --noEmit`): **PASS** (exit `0`)
  - `npm test` (`vitest run`, Vitest `4.1.12`): **PASS** (exit `0` — 10 test files, **50/50 mocked/synthetic tests**, +2 new test cases for `validateGitHubRepoInput` and singular/plural exports/retry-after)
  - `npm run build` (`tsc --noEmit && vite build`): **PASS** (exit `0` — `dist/index.html` 1.15 kB, CSS 5.24 kB gzip, JS 91.26 kB gzip)
- **Live Browser E2E (`http://127.0.0.1:4173/`, rebuilt production preview):**
  - **Console / Network / CSP:** `0` console errors, `0` CSP violations, `12` clean same-origin static asset requests + live `https://api.github.com/repos/...` calls confirmed via quota transitions (`56/60` → `54/60` → `58/60`).
  - **Semantic input validation:** `git@github.com:octocat/Hello-World.git` and `octocat/Hello-World` both evaluated `:valid === true` / `:invalid === false` with `aria-invalid` absent; `https://gitlab.com/foo/bar` evaluated `:invalid === true`, set `aria-invalid="true"` + `aria-describedby="scan-error-banner"` on submit, and cleared immediately when edited to `octocat/Hello-World`.
  - **Singular/plural labels:** Live scan of `octocat/Hello-World` rendered `1 file · 0 directories · 0 findings`; downloaded Markdown contained `- **Entries analyzed:** 1 (1 file, 0 directories)`.
  - **`375×812` viewport & keyboard accessibility:** Zero horizontal overflow (`bodyBox.width = 360`, `maxRight = 360 <= 375`); `Tab` focused `Skip to main content` (`bottom = 36.67px <= header.top = 36.67px`, zero overlap); `Enter` moved focus to `#main-content`; subsequent `Tab` reached `#github-repo-url` and `Scan Repository`.
  - **Conditional-risk live scan (`elastic/elasticsearch`) & exported files:** Rendered `6` conditional-risk Windows `MAX_PATH` findings (`Incomplete — risks found`), `Certainty` bar (`All` / `Confirmed` / `Conditional`) displayed with zero truncation; actual downloaded JSON (`9,920` bytes) parsed cleanly (`schemaVersion: "1.0.0"`, `scanStatus: "partial"`, `truncated: true`, `issues.length: 6`, all `certainty: "conditional"`) and downloaded Markdown (`6,705` bytes) verified complete header, truncation warning, OS table, and 6 `Conditional risk` items with `Suggested fix`.
- **Remote CI & Deployment status:**
  - `main` (`8ea23ed`): GitHub Actions run `52991052621` (`CI`) = `completed` / `success`; GitHub Pages (`https://sathwik-prabha.github.io/clonecheck/`) = HTTP `200` (1,192 bytes).
  - `fix/input-validation-pluralization-a11y` (`4fa7c8e`): Pushed to `origin`; PR not yet opened because `gh` CLI is not installed locally (PR CI and post-merge Pages deployment for this branch remain pending).

## Remaining Blockers & GO/NO-GO

- **Branch/PR readiness:** **GO** to open PR for `fix/input-validation-pluralization-a11y` → `main` (`https://github.com/Sathwik-Prabha/clonecheck/pull/new/fix/input-validation-pluralization-a11y`).
- **Production release (`v0.1.0` deploy of this fix):** **NO-GO until PR is opened, GitHub Actions `verify` (Node 20/22) passes on the PR, PR is merged to `main`, and post-merge `build_pages`/`deploy_pages` succeeds.**

## Next Action

Open the PR for `fix/input-validation-pluralization-a11y` against `main` on GitHub, confirm CI `verify` passes on Node 20 and 22, merge upon Harish's approval, and re-verify the live GitHub Pages deployment at `https://sathwik-prabha.github.io/clonecheck/`.
