# Restricted Files & Areas

**Never edit these without explicit user approval**:

- Generated files: `dist/`, `build/`, `*.generated.*`, etc.
- Config/secrets: `.env*`, any credential files.
- Third-party / vendored: `node_modules/`, `vendor/`.
- Critical system files: (list e.g. `package.json` major changes require review).
- Historical/legacy: `legacy/` or specific paths.

**Sensitive Operations** (always ask):
- Database schema changes.
- Public API modifications.
- Dependency updates.
- Deployment configs.

Report any attempt to touch these.---
description: A description of your rule
---

Your rule content