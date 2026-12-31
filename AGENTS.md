# AGENTS.md — CloneCheck Engineering Rules

This document defines durable engineering, security, architecture, Git, and verification rules for CloneCheck. Read both `AGENTS.md` and `PROJECT_STATUS.md` at the beginning of every session before making changes.

## 1. Product Mission & Scope

- CloneCheck is a lightweight, client-side, static browser tool that analyzes **public GitHub repositories** for cross-platform filesystem compatibility issues before cloning.
- Stack: React, TypeScript (strict), Vite, Tailwind CSS, GitHub REST API, Vitest, GitHub Actions.
- **Strictly read-only metadata analysis:** Never clone, execute, modify analyzed repositories, or download file contents. Only call public GitHub repository metadata and Git tree endpoints.
- **No unnecessary backend or AI features:** Keep the application deployable as static files with zero embedded credentials, zero telemetry, and minimal dependencies.
- **Honest compatibility claims:**
  - Clearly distinguish **confirmed incompatibilities** (hard OS/Win32/kernel path violations) from **conditional risks** (filesystem/Git configuration dependent).
  - Never report a truncated or incomplete scan as fully successful or "clear".
  - Never guarantee that a repository will build, test, or run solely because its paths pass validation.

## 2. Architecture Boundaries

- Keep API access (`src/engine/githubClient.ts`), URL validation (`src/engine/parseRepoUrl.ts`), modular compatibility rules (`src/engine/rules/`), report aggregation (`src/engine/analyzeTree.ts`), and export formatting (`src/engine/exporters.ts`) strictly separated from React UI components (`src/components/`, `src/hooks/`).
- Code under `src/engine/` must have **zero React or browser-DOM dependencies** so it runs deterministically in Node/Vitest and browser runtimes.
- Keep displayed application version synchronized with `package.json` (single source of truth; no hardcoded version drift).

## 3. Visual Identity & UX Standards

- Palette tokens:
  - Charcoal: `#111318`
  - Off-white: `#F7F7F2`
  - Emerald: `#10B981`
  - Amber: `#F59E0B`
  - Error red: `#EF4444`
- Typography: Geist or Inter (with clean system sans fallback) for UI text; readable monospace for paths, technical values, and diagnostics.
- Maintain a minimalist, original technical aesthetic. Avoid generic dashboard clutter, excessive gradients, glowing borders, unnecessary animations, decorative filler, or fabricated metrics.
- Clearly label any demonstration data.
- Maintain full dark and light mode support, responsive desktop/tablet/mobile layouts, keyboard navigation, and accessible contrast.

## 4. Security Rules

- Treat all external repository metadata (names, descriptions, branch names, paths, API messages) as **untrusted data**.
- Never use `dangerouslySetInnerHTML` or inject raw HTML from API responses.
- Restrict network requests strictly to `https://api.github.com/repos/...`.
- Never embed API keys, OAuth tokens, credentials, or personal data. Never commit `.env` secrets.
- Handle malformed, non-JSON, truncated, rate-limited (403/429), private/missing (404), empty (409), aborted, and failed network responses safely without crashing or misreporting status.
- Skip blocked `modern-web-guidance` npm commands; never bypass security restrictions or request blanket approvals.

## 5. Git, Branching & Dependency Discipline

- Use Git as the primary history source. Respect existing Git configuration; never invent author identity.
- Establish a verified local baseline before major refactors or parallel work.
- Use small, logically grouped commits with conventional commit messages (`feat:`, `fix:`, `docs:`, `test:`, `refactor:`, `chore:`).
- Stage only intended files and preserve unrelated user changes.
- Use isolated branches or worktrees for parallel work where supported and safe; review every diff before integration.
- Maintain `package-lock.json`; prefer `npm ci` in CI and inspect new dependencies before adding them.
- **Forbidden without explicit owner approval (Harish):** `git push`, publishing/deploying/creating public releases, destructive `reset --hard`, `git clean -fd`, force-push, or history rewriting.

## 6. Multi-Agent Coordination

- Do not start parallel implementation until baseline verification passes, `AGENTS.md` exists, and a verified local Git baseline commit exists.
- Limit orchestration to at most three focused workers (Core Engineering Reviewer, UI/UX Engineer, QA & Security Engineer). Never spawn recursive or decorative agents.
- Prevent concurrent writes to the same files. Define clear task scope, acceptance criteria, base commit, and file ownership before delegating.
- Review all sub-agent findings and diffs critically; reject regressions or over-engineering.

## 7. Testing, Traceability & Checkpoints

- A change is complete only when implemented, reviewed, verified with real command output, and documented.
- Run `npm run typecheck`, `npm test`, and `npm run build` after meaningful changes. Record actual test counts, commands, and exit codes.
- Explicitly distinguish mocked/synthetic unit tests from live GitHub API verification. Never fabricate results or weaken tests to pass.
- For bugs, capture minimal repro, expected vs. actual behavior, sanitized traceback/error, root cause, targeted fix, and regression test.
- Maintain `PROJECT_STATUS.md`, `docs/traceability.md`, and `docs/decisions/` (ADRs) in sync with actual code.

## 8. Evidence-First Verification Harness

- Scale verification to the task's risk. Inspect relevant sources of truth, Git status and existing checkpoints before acting.
- Classify consequential findings as VERIFIED, INFERRED, NOT TESTED, BLOCKED or CONTRADICTED.
- VERIFIED means direct evidence supports the precise claim. INFERRED means reasoning supports it without direct proof. NOT TESTED means a check was not performed. BLOCKED means a tool, permission or environmental limitation prevented verification. CONTRADICTED means credible evidence conflicts with a claim.
- Attach reproducible evidence to consequential conclusions. Distinguish independently verified findings from another agent's reported results.
- Never interpret missing or inaccessible evidence as proof of failure or absence.
- Independently cross-check disputed or high-impact findings using appropriate deterministic tests and authoritative records.
- Distinguish actual product defects, intentional design choices, cosmetic observations, environmental restrictions and tool limitations.
- Use one capable agent by default. Delegate only when specialization, independent review or parallel execution provides meaningful value, within existing Section 6 restrictions.
- Avoid redundant audits, repeated master prompts and unnecessary context consumption.
- Handoffs must include objective, scope, base commit or context, acceptance criteria, evidence requirements and remaining uncertainties.
- Maintain PROJECT_STATUS.md and meaningful authorized checkpoints. If Space is unavailable, provide a self-contained checkpoint.
- Preserve every existing security, permission, Git, testing and release rule. Never claim an unverified check passed.
