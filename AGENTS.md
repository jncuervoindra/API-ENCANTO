# AGENTS.md

## Overview
Webpack/babel bundle that builds a single-file JavaScript library for Google Apps Script. Output is `dist/code.js` (intended to be pasted/uploaded into a GAS project). `dist/` is gitignored; there is no `.clasp.json` or CI, so delivery is manual.

## Commands
- Build: `npm run build` -> writes `dist/code.js` (production mode, `minimize: false`, target `web`, transpiled with `@babel/preset-env`).
- No test, lint, or typecheck scripts are configured. Verification = building successfully and manually testing in GAS.

## Structure & conventions
- Entry: `src/index.js` (currently empty). Webpack entry is hardcoded to `./src/index.js` — don't use alternate entry points without editing `webpack.config.js`.
- Code organization follows `src/repositories/` (data access), `src/services/` (business logic), `src/utils/` (helpers). Keep new code in these buckets.
- CommonJS modules (`type: commonjs`, webpack bundles them together). `module.exports`/`require` will still bundle correctly.
- Repo comments are written in Spanish — match that convention.

## Runtime caveats
- `target: "web"` means the bundle expects a browser-style environment; browser globals won't exist in GAS. Avoid DOM/HTTP APIs that GAS doesn't provide (use its `UrlFetchApp`, `CacheService`, etc.).
- Avoid bundling server-only or Node-only packages; everything must run inside the GAS V8 runtime.