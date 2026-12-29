# @miorin/dsh-plugin-manager-ui

Shared plugin manager tabs, enable/disable switches, held focus, and multilingual search primitives
for DeepSeek Harness client plugins.

See [DESIGN.md](DESIGN.md) for boundaries, structural typing, and invariants.
See [README.zh.md](README.zh.md) for the Chinese overview.

## Installation

Install as a build-time dependency; the plugin build inlines this package while keeping `react`
and `@deepseek-ai/*` external.

```sh
pnpm add -D @miorin/dsh-plugin-manager-ui
```

```sh
npm install --save-dev @miorin/dsh-plugin-manager-ui
```

## Subpath exports

| Subpath | Runtime imports | Exports |
| --- | --- | --- |
| `@miorin/dsh-plugin-manager-ui` | `react`, primitives | Re-exports all modules below. |
| `@miorin/dsh-plugin-manager-ui/tab-order` | `react` | `beforeInstalled`, `defaultTabOrder`, `registerTabOrder`, structural slot types. |
| `@miorin/dsh-plugin-manager-ui/plugin-tab` | `react` | `PluginTabPanel`, `registerPluginTab`, `PluginTabContext`, `PluginTabOptions<P>`. |
| `@miorin/dsh-plugin-manager-ui/plugin-switches` | `react`, primitives | `useHeldFocus`, `heldFocusCss`, `HELD_FOCUS_CSS`, `changeNotice`, `usePluginSwitches`, `PLUGIN_SWITCH_CSS`, structural manager & `PluginSwitchTranslate` types. |
| `@miorin/dsh-plugin-manager-ui/search-match` | None | `normalize`, `fields`, `aliasesFor`, `searchTerms`, `combine`, `canSplit`, `matchParts`, `describeMatch`. |
| `@miorin/dsh-plugin-manager-ui/search-state` | None | `SEARCH_FILTERS`, `SearchFilter`, `SearchState`, `memberState`. |
| `@miorin/dsh-plugin-manager-ui/search-evidence` | `react` | `useReasonLabel`, `marked`, `MatchReasons`, `ReasonLabel`. |
| `@miorin/dsh-plugin-manager-ui/search-filters` | `react`, primitives | `SearchFilters`, `SEARCH_FILTER_CSS`. |
| `@miorin/dsh-plugin-manager-ui/diagnostic` | None | `sanitizeDiagnostic`, `formatManagementError`, `formatChangeFailure`, `formatErrorDetail`, and structural `Diagnostic*` interfaces. |

## Usage

```tsx
import { registerPluginTab } from '@miorin/dsh-plugin-manager-ui/plugin-tab'
import { usePluginSwitches, PLUGIN_SWITCH_CSS } from '@miorin/dsh-plugin-manager-ui/plugin-switches'
import { describeMatch, fields, aliasesFor } from '@miorin/dsh-plugin-manager-ui/search-match'
```

`PluginSwitchTranslate` uses overloaded call signatures for `{ name }`, `{ reason }`,
and zero-argument keys so `TranslateNS<'pluginManager'>` assigns directly without `any` casts.
`usePluginSwitches` is generic over `TEntryId extends string = string` so branded `PluginEntryId` values
from `@deepseek-ai/dsh-api-remotes/client` flow without casts.

## Development

```sh
pnpm install --frozen-lockfile
npm run check
```
