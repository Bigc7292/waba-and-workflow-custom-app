# Coding Standards

Follow these unless task specifies otherwise. Match existing project style when in doubt.

## General
- **Naming**: Descriptive, consistent (camelCase/ PascalCase / kebab-case per language conventions).
- **Functions**: Small (<50 lines ideal), single responsibility. Explicit types/returns.
- **Error Handling**: Use structured errors. Validate inputs. Never swallow errors silently.
- **Comments**: Only for "why", not "what". Prefer self-documenting code.
- **Imports**: Organized, no unused. Prefer absolute/aliased paths.

## Language-Specific (Adapt to project)
- **TypeScript/JavaScript**: Strict mode. Interfaces over types for public APIs. No `any`. Use `unknown` + guards.
- **Python**: Type hints. Black/ruff formatting. Descriptive exceptions.
- **Etc.** (Extend as needed).

## Architecture
- Separation of concerns: UI, business logic, data access.
- Immutable where possible.
- Dependency injection / clear boundaries.

## Testing
- Unit tests for logic, integration for flows.
- Test names: `should_do_X_when_Y`.
- Aim for high coverage on new code.

**Anti-Patterns**:
- God classes/files.
- Magic strings/numbers.
- Deep nesting.
- Direct DOM/DB access from UI.

**Examples**: Reference existing files via tools for patterns.---
description: A description of your rule
---

Your rule content