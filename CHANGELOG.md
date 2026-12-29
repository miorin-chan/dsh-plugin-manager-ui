# Changelog

All notable changes to this project will be documented in this file.

## 0.1.2 — 2026-12-29

- Route retired activity collector search aliases (`@miorin/dsh-approval-inbox`, `@miorin/dsh-question-inbox`,
  and `@miorin/dsh-background-jobs-sidebar`) to `@miorin/dsh-activity-hub` and its built-in `/background-jobs`,
  `/approval`, and `/question` subpaths.

## 0.1.1 — 2026-12-28

- Add the React-free `./diagnostic` subpath exporting `sanitizeDiagnostic`, `formatManagementError`,
  `formatChangeFailure`, `formatErrorDetail`, and their structural input types (`DiagnosticChangeResult`,
  `DiagnosticIncompatiblePackage`, `DiagnosticManagementError`, `DiagnosticPackageResult`).

## 0.1.0

- Extracted shared plugin manager tab ordering (`./tab-order`) and tab registration (`./plugin-tab`)
  with structural slot and locale interfaces.
- Unified plugin/row enable switches and keyboard held-focus management (`./plugin-switches`) with `useHeldFocus`,
  `heldFocusCss`, `HELD_FOCUS_CSS`, `PLUGIN_SWITCH_CSS`, `changeNotice`, `usePluginSwitches`,
  and overloaded `PluginSwitchTranslate`.
- Extracted React-free multilingual search matching (`./search-match`, including all 43 `featureTerms` entries)
  and filter state derivation (`./search-state`).
- Extracted match evidence highlighting (`./search-evidence`) and state filter buttons (`./search-filters`).
