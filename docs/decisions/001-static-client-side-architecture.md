# ADR-001: Pure Client-Side Static Architecture with Unauthenticated GitHub REST API

- **Status:** Accepted
- **Date:** 2026-12-31

## Context

CloneCheck needs to inspect public GitHub repositories for cross-platform filesystem compatibility before a developer runs `git clone`. This could be implemented either via a backend proxy/cloning service or directly in the user's browser against GitHub's public REST API.

## Decision

Keep CloneCheck strictly a static, client-side web application with a decoupled TypeScript engine (`src/engine/`) that makes unauthenticated `GET` requests only to `https://api.github.com/repos/{owner}/{repo}` and `https://api.github.com/repos/{owner}/{repo}/git/trees/{branch}?recursive=1`. Never clone repositories, download file contents, run a backend server, or embed API credentials.

## Alternatives Considered

1. **Backend server running `git ls-tree` or shallow clones:** Removes the 60 req/hr unauthenticated GitHub rate limit and handles arbitrary repository sizes, but introduces server hosting cost, abuse/SSRF surface, operational maintenance, and credential management.
2. **Client-side GitHub OAuth / PAT prompt:** Raises rate limits to 5,000 req/hr and enables private repository scanning, but requires token handling in browser memory/storage and expands the security threat model.

## Reasoning

- Static hosting makes CloneCheck trivial to self-host, audit, and deploy on GitHub Pages, Netlify, Cloudflare Pages, or any static file server.
- Zero credentials, zero telemetry, and zero file-content downloads minimize security and privacy exposure.
- Separating `src/engine/` from React UI enables deterministic Node/Vitest unit testing and future CLI reuse without coupling to the browser.

## Trade-offs

- Unauthenticated GitHub REST API requests are capped at 60 requests/hour per IP address (30 scans/hour at 2 requests per scan).
- Private repositories cannot be inspected and return HTTP 404.
- Very large repositories hit GitHub's recursive Git tree truncation limit (see ADR-003).

## Conditions for Revisiting

Revisit if CloneCheck adds an optional local CLI package (which can run `git ls-tree` directly on local or authenticated clones without browser rate limits) or if maintainers decide to offer an opt-in, strictly ephemeral user-supplied token mode with explicit security review.
