# Changelog

All notable changes to this project will be documented in this file.

## 0.1.1 — 2026-12-28

- Add the React-free `./diagnostic` subpath exporting `sanitizeDiagnostic`,
  `formatManagementError`, `formatChangeFailure`, `formatErrorDetail`, and their
  structural input types (`DiagnosticChangeResult`, `DiagnosticIncompatiblePackage`,
  `DiagnosticManagementError`, `DiagnosticPackageResult`).

## 0.1.0

- Extracted shared plugin manager tab ordering (`./tab-order`) and tab registration (`./plugin-tab`)
  with structural slot and locale interfaces.
- Unified plugin/row enable switches and keyboard held-focus management (`./plugin-switches`) with `useHeldFocus`,
  `heldFocusCss`, `HELD_FOCUS_CSS`, `PLUGIN_SWITCH_CSS`, `changeNotice`, `usePluginSwitches`,
  and overloaded `PluginSwitchTranslate`.
- Extracted React-free multilingual search matching (`./search-match`, including all 43 `featureTerms` entries)
  and filter state derivation (`./search-state`).
- Extracted match evidence highlighting (`./search-evidence`) and state filter buttons (`./search-filters`).
