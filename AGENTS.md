# Agent Guidelines

Package-specific rules for `@miorin/dsh-plugin-manager-ui`, supplementing the enclosing workspace `AGENTS.md`,
`AGENTS.local.md`, and `packages/AGENTS.md`.

## Scope

- This package is a zero-runtime-dependency `L0-shared` library providing plugin manager tabs,
  switches, held focus, and multilingual search primitives.
  Keep it within the scope and invariants recorded in [DESIGN.md](DESIGN.md).
- Do not add plugin-specific search indexes, install/remove modals, or host configuration forms.

## Project documentation

- `README.md` is for consumers and prefers English; `README.zh.md` is its Chinese version.
- [DESIGN.md](DESIGN.md) is the product design entry point in Chinese.
- `CHANGELOG.md` records changes for each release.

## Implementation

- Keep `dependencies` absent and keep `react` in `peerDependencies` (`^18.3.0 || ^19.0.0`).
- Do not install `@deepseek-ai/*` in `devDependencies`.
  Keep external primitive shapes strictly in `types/dsh-primitives.d.ts`, never emitted into `dist/`.
- Published `dist/**/*.d.ts` files must not reference `@deepseek-ai/`.
- Keep `src/search-match.ts` and `src/search-state.ts` pure TypeScript with zero `react` imports.
- Run `npm run check`, `npm pack --dry-run`,
  and `node tools/dsh-notices/cli.mts --check packages/dsh-plugin-manager-ui`.
