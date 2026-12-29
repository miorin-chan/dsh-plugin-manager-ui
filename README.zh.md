# @miorin/dsh-plugin-manager-ui

DeepSeek Harness 客户端插件共用的插件管理器页签、启停开关、焦点击留与多语言检索原语。
定位、类型隔离与成功标准见 [DESIGN.md](DESIGN.md)，英文说明见 [README.md](README.md)。

## 安装

作为构建期 `devDependencies` 安装；插件构建时内联本包，保持 `react` 与 `@deepseek-ai/*` 外置。

```sh
pnpm add -D @miorin/dsh-plugin-manager-ui
```

```sh
npm install --save-dev @miorin/dsh-plugin-manager-ui
```

## 子路径导出

| 子路径 | 运行时依赖 | 主要导出 |
| --- | --- | --- |
| `.` | `react`、primitives | 汇总导出以下全部符号与类型。 |
| `./tab-order` | `react` | `beforeInstalled`、`defaultTabOrder`、`registerTabOrder` 及结构化插槽契约。 |
| `./plugin-tab` | `react` | `PluginTabPanel`、`registerPluginTab`、`PluginTabContext`、`PluginTabOptions<P>`。 |
| `./plugin-switches` | `react`、primitives | `useHeldFocus`、`heldFocusCss`、`HELD_FOCUS_CSS`、`changeNotice`、`usePluginSwitches`、`PLUGIN_SWITCH_CSS` 及远端/文案结构类型。 |
| `./search-match` | 无 | `normalize`、`fields`、`aliasesFor`、`searchTerms`、`combine`、`canSplit`、`matchParts`、`describeMatch`。 |
| `./search-state` | 无 | `SEARCH_FILTERS`、`SearchFilter`、`SearchState`、`memberState`。 |
| `./search-evidence` | `react` | `useReasonLabel`、`marked`、`MatchReasons`、`ReasonLabel`。 |
| `./search-filters` | `react`、primitives | `SearchFilters`、`SEARCH_FILTER_CSS`。 |
| `./diagnostic` | 无 | `sanitizeDiagnostic`、`formatManagementError`、`formatChangeFailure`、`formatErrorDetail` 及结构化 `Diagnostic*` 接口。 |

`PluginSwitchTranslate` 通过重载签名精确约束 `{ name }`、`{ reason }` 与无参文案键，
`usePluginSwitches<TEntryId>` 兼容品牌化的 `PluginEntryId`，
消费端可直接传入宿主 `TranslateNS<'pluginManager'>` 与 `remote.pluginManager`。

## 开发

```sh
pnpm install --frozen-lockfile
npm run check
```
