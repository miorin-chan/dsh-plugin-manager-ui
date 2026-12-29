# dsh-plugin-manager-ui 设计

本文记录 `@miorin/dsh-plugin-manager-ui` 的定位、子路径边界、类型隔离与成功标准。
安装与导出示例见 [README.zh.md](README.zh.md) 与 [README.md](README.md)。

## 要解决的问题

此前多个 DSH 客户端插件通过 `tools/dsh-plugin-ts/sync-template.mts` 各自拷贝同一组插件管理界面源码：
页签顺序适配、页签注册、插件/子行开关与焦点击留、多语言检索匹配、状态筛选与命中证据高亮。
`dsh-atlas-dev` 还单独维护了一份 `held-focus.ts` 与改写后的 `plugin-switches.tsx`，导致模板与实装代码出现分叉。

把这些共性收口到独立 `L0-shared` 包 `@miorin/dsh-plugin-manager-ui` 后，消费插件在构建期按子路径内联所需模块，
同时消除模板拷贝漂移与宿主类型泄漏。

## 定位与边界

本包是零运行时 `dependencies` 的构建期共享库，仅把 `react` 列为 `peerDependencies`（`^18.3.0 || ^19.0.0`），
`src/` 不依赖任何 `@deepseek-ai/*` 类型包，仅在运行时模块中保留外置的 `@deepseek-ai/dsh-client-ui-primitives` 导入。

| 子路径 | 依赖 | 提供 |
| --- | --- | --- |
| `./tab-order` | `react` | `beforeInstalled`、`defaultTabOrder`、`registerTabOrder` 及结构化插槽契约。 |
| `./plugin-tab` | `react` | `PluginTabPanel`、`registerPluginTab` 及泛化的 `PluginTabContext` / `PluginTabOptions<P>`。 |
| `./plugin-switches` | `react` + 外置 primitives | `useHeldFocus`、`heldFocusCss`、`HELD_FOCUS_CSS`、`changeNotice`、`usePluginSwitches`、`PLUGIN_SWITCH_CSS` 及与 `pluginManager` 远端和 `TranslateNS<'pluginManager'>` 结构兼容的接口。 |
| `./search-match` | 无（纯 TS） | `normalize`、`fields`、`aliasesFor`（完整 `featureTerms` 超集）、`searchTerms`、`combine`、`canSplit`、`matchParts`、`describeMatch`。 |
| `./search-state` | 无（纯 TS） | `SEARCH_FILTERS`、`SearchFilter`、`SearchState`、`memberState`。 |
| `./search-evidence` | `react` | `useReasonLabel`、`marked`、`MatchReasons`。 |
| `./search-filters` | `react` + 外置 primitives | `SearchFilters`、`SEARCH_FILTER_CSS`。 |
| `./diagnostic` | 无（纯 TS） | `sanitizeDiagnostic`、`formatManagementError`、`formatChangeFailure`、`formatErrorDetail` 及与 `@deepseek-ai/dsh-plugin-manager` 结构兼容的 `Diagnostic*` 接口。 |
| `.` | 聚合导出 | 重导出上述 8 个子路径的全部公开值与类型。 |

不提供的能力：不包含插件业务检索索引（如 `createBundleSearch`）、安装/卸载弹窗或宿主配置表单。

## 类型与构建隔离

- **无宿主 `devDependencies`**：本包不安装任何 `@deepseek-ai/*` 包。
  `types/dsh-primitives.d.ts` 仅声明 `Button`、`StateDot`、`Switch`、`Toast` 与 `StateDotState` 的最小结构签名，
  经 `tsconfig.build.json` 的 `"files"` 参与编译检查，不输出到 `dist/`。
- **结构化兼容性**：`TabOrderSlotRegistry`、`PluginTabContext`、`PluginManagerRemoteLike<TEntryId>`、
  `BundleInfoLike<TEntryId>`、`PluginInfoLike<TEntryId>` 与重载的 `PluginSwitchTranslate` 均按宿主契约建模，
  使消费端可直接传入真实的 `SlotRegistry`、`Context`、
  `remote.pluginManager` 与 `TranslateNS<'pluginManager'>` 而无需 `any` 强转。
- **纯 TS 子路径零 React**：`./search-match`、`./search-state` 与 `./diagnostic` 不导入 `react`，
  可供非 React 索引、诊断格式化或宿主测试直接复用。
- **焦点击留统一**：`useHeldFocus` 与 `heldFocusCss(selector)` 成为唯一实现，
  `HELD_FOCUS_CSS` 覆盖 `:is(.dsh-atlas-dev-control, .dsh-plugin-switches)`，
  `PLUGIN_SWITCH_CSS` 复用 `heldFocusCss('.dsh-plugin-switches')`。

## 分发方式

消费者把 `@miorin/dsh-plugin-manager-ui` 列为 `devDependencies`，由 esbuild 在构建时内联，
保持 `react`、`react/jsx-runtime` 与 `@deepseek-ai/*` 外置。
`dist/**/*.d.ts` 不含任何 `@deepseek-ai/` 引用。

## 成功标准

| 场景 | 可观察结果 |
| --- | --- |
| 页签注册与排序 | `beforeInstalled` 前置页签按优先级注册 `registerTabOrder`；支持重排、`CSS.supports('selector(:has(*))')` 守卫、`ArrowLeft`/`ArrowRight`/`Home`/`End` 循环切换及修饰键放行。 |
| 开关与焦点击留 | `usePluginSwitches` 在写请求期间禁用开关并将焦点停留在容器上，完成后恢复到原按钮；用户移开焦点时不抢回；并发点击被忽略，`refresh()` 异常会提示 `refreshError`。 |
| 多语言检索与证据 | `search-match` 覆盖全部 44 条 `featureTerms`（含 `@miorin/dsh-workspace-after-archive`、`@miorin/dsh-activity-hub` 及其 `/background-jobs`、`/approval`、`/question` 子路径与退役包名别名），正确处理音标剥离、`侧边栏` 折叠映射、汉字拆分与代理对安全截断。 |
| 类型与产物卫生 | `npm run check` 与 `npm pack --dry-run` 通过；`dist/**/*.d.ts` 无 `@deepseek-ai/`；`dist/search-match.js`、`dist/search-state.js` 与 `dist/diagnostic.js` 无 `react` 导入。 |
