# Security Policy

## Security Architecture

CloneCheck is designed with a minimal attack surface:

- **Static client-side application:** No backend server stores user input or repository metadata.
- **No code execution or cloning:** CloneCheck never runs `git clone`, downloads blob contents, or evaluates repository files. It requests only repository metadata and Git tree path listings from `https://api.github.com`.
- **No embedded credentials:** The application contains no API keys, personal access tokens, or OAuth secrets.
- **Safe rendering:** All repository paths, descriptions, and API responses are rendered as plain text via React escaping (never `dangerouslySetInnerHTML`).

## Reporting a Vulnerability

If you discover a security vulnerability in CloneCheck (such as cross-site scripting in report rendering/exports, unsafe URL handling, or supply-chain issues):

1. **Do not** disclose the issue publicly in a GitHub issue before maintainers have had a chance to investigate.
2. Report it privately via GitHub Security Advisories (**Security → Advisories → Report a vulnerability**) on the repository where CloneCheck is hosted, or contact the project maintainer directly.
3. Include a clear description of the issue, reproduction steps, and affected versions.

We aim to acknowledge reports within 72 hours and provide a fix or mitigation plan promptly once confirmed.
