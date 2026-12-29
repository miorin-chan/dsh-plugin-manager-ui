export {
  formatChangeFailure,
  formatErrorDetail,
  formatManagementError,
  sanitizeDiagnostic,
  type DiagnosticChangeResult,
  type DiagnosticIncompatiblePackage,
  type DiagnosticManagementError,
  type DiagnosticPackageResult,
} from './diagnostic.js'

export {
  beforeInstalled,
  defaultTabOrder,
  registerTabOrder,
  type TabOrderArrange,
  type TabOrderPanelProps,
  type TabOrderSlotEntry,
  type TabOrderSlotRegistry,
} from './tab-order.js'

export {
  PluginTabPanel,
  registerPluginTab,
  type PluginTabContext,
  type PluginTabLocaleRuntime,
  type PluginTabOptions,
  type PluginTabSlotRegistry,
} from './plugin-tab.js'

export {
  HELD_FOCUS_CSS,
  PLUGIN_SWITCH_CSS,
  changeNotice,
  heldFocusCss,
  useHeldFocus,
  usePluginSwitches,
  type BundleInfoLike,
  type BundleRowLike,
  type ChangeResultLike,
  type ManagementErrorLike,
  type PluginInfoLike,
  type PluginManagerRemoteLike,
  type PluginSwitchOptions,
  type PluginSwitchRemoteResult,
  type PluginSwitchStateDot,
  type PluginSwitchTranslate,
  type PluginSwitches,
  type RestartReasonLike,
} from './plugin-switches.js'

export {
  aliasesFor,
  canSplit,
  combine,
  describeMatch,
  fields,
  matchParts,
  normalize,
  searchTerms,
  type Match,
  type MatchReason,
  type Source,
  type SourceKind,
  type TextRange,
} from './search-match.js'

export {
  SEARCH_FILTERS,
  memberState,
  type SearchFilter,
  type SearchState,
} from './search-state.js'

export {
  MatchReasons,
  marked,
  useReasonLabel,
  type ReasonLabel,
} from './search-evidence.js'

export {
  SEARCH_FILTER_CSS,
  SearchFilters,
} from './search-filters.js'
