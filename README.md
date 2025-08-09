# LeetCode VS Code Extension

Solve LeetCode problems without leaving VS Code: browse, read, scaffold code, and run sample tests.

## Features

- Fetch all problems (stable REST with optional GraphQL) and sort by frontend ID ascending.
- Paginated Quick Pick (default 15 per page) with Previous/Next and a global “Search all problems…” option.
- Problem detail webview (content, difficulty, sample input, code snippets).
- One-click boilerplate generation (JavaScript or TypeScript) with README and module.exports wiring.
- Run sample tests for JavaScript solutions (TypeScript shows a helpful message for now).
- Robust logging with a dedicated “LeetCode Helper” output channel and masked secrets.

## Install & Build

```bash
git clone https://github.com/yourusername/leetcode-vscode-extension.git
cd leetcode-vscode-extension
npm install
npm run compile
```

## Commands (Cmd/Ctrl+Shift+P)

- LeetCode: Fetch Problems — fetch, sort, paginate, and search problems; opens details.
- LeetCode: Generate Boilerplate Code — creates solution file and README for last selected problem.
- LeetCode: Run Sample Tests — runs JS sample tests for the last selected problem.

## Settings (leetcodeHelper)

- defaultLanguage: "javascript" | "typescript" (default: javascript)
- pageSize: number (default: 15) — items per page in the picker
- preferGraphql: boolean (default: false) — try GraphQL list first, then fallback to REST
- maxProblems: number (default: 0 = all) — cap total problems fetched
- sessionCookie: string — optional LEETCODE_SESSION for protected endpoints
- csrfToken: string — optional csrftoken to pair with sessionCookie
- useServerSort/graphqlSortBy/graphqlSortOrder: placeholders for future server-side sort

Note: Your session cookie stays local; it’s only used for requests you trigger.

## Development

- F5 “Run Extension” launches an Extension Development Host.
- Debug configs:
   - Debug Tests (All) — mocha + ts-node over the curated test suite
   - Debug Tests (Current File) — run just the open test file
- Pre-launch tasks run formatting then tests then compile for Run Extension; test configs run format+compile before starting mocha.

## Tests

- Unit tests cover: sorting, API client (REST/GraphQL/fallback, detail fetch), boilerplate generation, and sample runner.
- Run:
   - npm test
   - or use the “Debug Tests …” launch configs for breakpoint debugging

## Formatting

- Prettier is configured. Format all files:
   - npm run format
- VS Code will format before debug via the composite pre-launch task.

## Boilerplate output

- Location: `leetcode/<slug>/<slug>.js|.ts` and a README.md with the problem link.
- The exported function is auto-wired via `module.exports = <fn>`.

## Troubleshooting

- API 400s or missing fields: check the “LeetCode Helper” output channel; the extension falls back to REST when possible.
- No workspace folder: open a folder before generating boilerplate or running tests.

## Contributing

PRs welcome. Please keep tests passing and run prettier before committing.

## License

MIT
