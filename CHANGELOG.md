# Changelog

All notable changes to this project will be documented in this file.

## [0.1.0] - 2025-08-10

### Added
- Problem list with stable REST source, optional GraphQL-first, and ascending sort by frontend ID.
- Paginated Quick Pick with page size setting (default 15) and a global “Search all problems…” item.
- Problem detail webview with content, difficulty, sample input, and code snippets.
- Boilerplate generation (JS/TS) with README and module.exports wiring.
- JavaScript sample test runner; helpful message for TypeScript.
- Output logging channel with masked secrets; detailed error snippets.
- Unit test suite (sorting, API REST/GraphQL/fallback, question detail, boilerplate, runner).
- Debugger configs for tests (all/current) and extension host.
- Prettier formatting and pre-launch tasks to format → test → compile.

### Changed
- Unified architecture around `src/extension.ts` and modernized webview.
- Configuration surface: defaultLanguage, pageSize, preferGraphql, maxProblems, sessionCookie/csrfToken.
- More resilient LeetCode API usage and graceful fallbacks.

### Fixed
- Guarded against undefined IDs in labels; ensured correct ascending sorting.
- Removed unused/legacy files from packaging and added ignore rules.
