import assert from 'node:assert/strict'
import { readdir, readFile } from 'node:fs/promises'
import { registerHooks } from 'node:module'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { JSDOM } from 'jsdom'
import { act, createElement as h, useState, type ComponentType } from 'react'
import { createRoot } from 'react-dom/client'

// Resolve @deepseek-ai/dsh-client-ui-primitives to real DOM controls backed by React.
const reactUrl = JSON.stringify(import.meta.resolve('react'))
const primitivesStubUrl = `data:text/javascript;base64,${Buffer.from(`
import { createElement as h, forwardRef } from ${reactUrl};

export const Button = forwardRef(function Button(
  { variant, size, icon, children, ...rest },
  ref,
) {
  return h('button', { ref, type: rest.type ?? 'button', 'data-variant': variant, 'data-size': size, ...rest }, icon, children);
});

export function StateDot({ state, size, className, appearance }) {
  return h('span', {
    'data-state-dot': state,
    'data-size': size,
    'data-appearance': appearance,
    className,
    'aria-hidden': 'true',
  });
}

export function Switch({ checked, onChange, label, disabled, title, className, autoFocus, describedBy }) {
  return h('button', {
    type: 'button',
    role: 'switch',
    'aria-checked': checked,
    'aria-label': label,
    'aria-describedby': describedBy,
    disabled: Boolean(disabled),
    title,
    className,
    autoFocus,
    onClick: () => { if (!disabled) onChange(!checked); },
  });
}

export function Toast({ text, holdMs, onDone }) {
  return h('div', { role: 'status', 'data-toast': '', 'data-hold-ms': holdMs, onClick: onDone }, text);
}
`).toString('base64')}`

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === '@deepseek-ai/dsh-client-ui-primitives') {
      return { url: primitivesStubUrl, shortCircuit: true }
    }
    return nextResolve(specifier, context)
  },
})

const dom = new JSDOM('<!doctype html><html><body></body></html>', { url: 'https://example.invalid/' })
const { window } = dom

class MockResizeObserver {
  static instances: MockResizeObserver[] = []
  readonly observed: Element[] = []
  disconnected = false
  private readonly callback: () => void
  constructor(callback: () => void) {
    this.callback = callback
    MockResizeObserver.instances.push(this)
  }
  observe(target: Element) { this.observed.push(target) }
  unobserve() {}
  disconnect() { this.disconnected = true }
  trigger() { this.callback() }
}

const cssMock = {
  supports: (_query: string) => true,
  escape: (value: string) => value.replace(/[^a-zA-Z0-9_-]/g, char => `\\${char}`),
}

Object.assign(globalThis, {
  window,
  document: window.document,
  HTMLElement: window.HTMLElement,
  HTMLButtonElement: window.HTMLButtonElement,
  Element: window.Element,
  Event: window.Event,
  KeyboardEvent: window.KeyboardEvent,
  MutationObserver: window.MutationObserver,
  ResizeObserver: MockResizeObserver,
  CSS: cssMock,
  IS_REACT_ACT_ENVIRONMENT: true,
})

const managerUi = await import('../dist/index.js')
const {
  HELD_FOCUS_CSS,
  PLUGIN_SWITCH_CSS,
  SEARCH_FILTERS,
  SEARCH_FILTER_CSS,
  MatchReasons,
  PluginTabPanel,
  SearchFilters,
  aliasesFor,
  beforeInstalled,
  canSplit,
  changeNotice,
  combine,
  defaultTabOrder,
  describeMatch,
  fields,
  heldFocusCss,
  marked,
  matchParts,
  memberState,
  normalize,
  registerPluginTab,
  registerTabOrder,
  searchTerms,
  useHeldFocus,
  usePluginSwitches,
  useReasonLabel,
} = managerUi

type PluginSwitchTranslate = import('../dist/plugin-switches.js').PluginSwitchTranslate
type BundleInfoLike = import('../dist/plugin-switches.js').BundleInfoLike
type PluginInfoLike = import('../dist/plugin-switches.js').PluginInfoLike
type PluginTabContext = import('../dist/plugin-tab.js').PluginTabContext
type TabOrderSlotRegistry = import('../dist/tab-order.js').TabOrderSlotRegistry
type TabOrderSlotEntry = import('../dist/tab-order.js').TabOrderSlotEntry

const translate: PluginSwitchTranslate = ((key: string, params?: Record<string, unknown>) => {
  if (params && 'name' in params) return `${key}:${String(params.name)}`
  if (params && 'reason' in params) return `${key}:${String(params.reason)}`
  return key
}) as PluginSwitchTranslate

async function mount(node: ReturnType<typeof h>) {
  const host = window.document.createElement('div')
  window.document.body.appendChild(host)
  const root = createRoot(host)
  await act(async () => { root.render(node) })
  return {
    host,
    async rerender(next: ReturnType<typeof h>) {
      await act(async () => { root.render(next) })
    },
    async unmount() {
      await act(async () => { root.unmount() })
      host.remove()
    },
  }
}

test('search-match normalizes, splits Han phrases, maps UTF-16 ranges, and keeps superset aliases', () => {
  assert.equal(normalize('Épingle Søłđðıħŧ_bar 侧边栏'), 'epinglesolddihtbar侧栏')
  assert.deepEqual(searchTerms('  Tools  tools\n侧边栏 '), ['tools', '侧栏'])
  assert.equal(canSplit('自动置顶'), true)
  assert.equal(canSplit('abc'), false)
  assert.deepEqual(matchParts('自动将会话置顶', '自动置顶'), ['自动', '置顶'])
  assert.equal(matchParts('自动将会话置顶', 'abc'), undefined)

  const afterArchive = aliasesFor('@miorin/dsh-workspace-after-archive')
  assert.ok(afterArchive.some(source => source.key === '归档后新建'))
  const activityHub = aliasesFor('@miorin/dsh-activity-hub')
  assert.ok(activityHub.some(source => source.key === '中控台'))
  assert.ok(activityHub.some(source => source.key === '审批收件箱'))
  assert.ok(activityHub.some(source => source.key === '提问收件箱'))
  assert.ok(activityHub.some(source => source.key === '@miorin/dshapprovalinbox'))
  assert.ok(activityHub.some(source => source.key === '@miorin/dshquestioninbox'))
  assert.ok(activityHub.some(source => source.key === '@miorin/dshbackgroundjobssidebar'))
  assert.ok(aliasesFor('@miorin/dsh-activity-hub/background-jobs').some(source => source.key === '后台进程'))
  assert.ok(aliasesFor('@miorin/dsh-activity-hub/approval').some(source => source.key === '审批收件箱'))
  assert.ok(aliasesFor('@miorin/dsh-activity-hub/question').some(source => source.key === '提问收件箱'))
  assert.deepEqual(aliasesFor('@miorin/dsh-approval-inbox'), [])
  assert.deepEqual(aliasesFor('@miorin/dsh-background-jobs-sidebar'), [])
  assert.deepEqual(aliasesFor('@miorin/does-not-exist'), [])

  const sources = [
    ...fields('title', { en: 'Tools', fr: 'Épinglé' }),
    ...fields('description', { en: `${'a'.repeat(40)}😀keepme${'b'.repeat(45)}` }),
    ...fields('identifier', '@scope/tools'),
  ]
  assert.equal(combine(sources).split('\0').length, sources.length)

  const empty = describeMatch({ sources, terms: [] }, 'Tools')
  assert.deepEqual(empty, { title: [], description: [], reasons: [] })

  const hit = describeMatch({ sources, terms: ['epingle', 'keepme'] }, '工具', '侧边栏开关')
  assert.deepEqual(hit.title, [])
  assert.deepEqual(hit.description, [])
  assert.equal(hit.reasons.length, 2)
  assert.deepEqual(hit.reasons[0], {
    kind: 'title',
    language: 'fr',
    text: 'Épinglé',
    ranges: [{ start: 0, end: 7 }],
  })
  assert.ok(hit.reasons[1].text.startsWith('…'))
  assert.ok(hit.reasons[1].text.endsWith('…'))
  const excerpt = hit.reasons[1].text
  const span = hit.reasons[1].ranges[0]
  assert.equal(excerpt.slice(span.start, span.end), 'keepme')

  const sidebar = describeMatch(
    { sources: fields('title', '侧边栏导航'), terms: ['侧栏'] },
    '侧边栏导航',
  )
  assert.deepEqual(sidebar.title, [{ start: 0, end: 3 }])

  const fuzzy = describeMatch(
    { sources: fields('title', 'alpha zed beta'), terms: ['ab'] },
    'alpha zed beta',
    '',
    (items, term) => term === 'ab' ? items[0] : undefined,
  )
  assert.deepEqual(fuzzy.title, [{ start: 0, end: 1 }, { start: 10, end: 11 }])
  assert.deepEqual(fuzzy.reasons, [])
})

test('search-state exports canonical filters and derives member visibility state', () => {
  assert.deepEqual(SEARCH_FILTERS, ['all', 'enabled', 'disabled', 'notInstalled'])
  assert.equal(memberState(undefined, true), undefined)
  assert.equal(memberState('notInstalled', true), 'notInstalled')
  assert.equal(memberState('disabled', true), 'disabled')
  assert.equal(memberState('enabled', undefined), undefined)
  assert.equal(memberState('enabled', true), 'enabled')
  assert.equal(memberState('enabled', false), 'disabled')
})

test('useHeldFocus keeps focus across disable/enable and respects user focus movement', async () => {
  assert.ok(HELD_FOCUS_CSS.includes(':is(.dsh-atlas-dev-control, .dsh-plugin-switches):focus'))
  assert.ok(PLUGIN_SWITCH_CSS.includes(heldFocusCss('.dsh-plugin-switches')))

  function Harness({ disabled }: { disabled: boolean }) {
    const group = useHeldFocus<HTMLSpanElement>()
    return h('span', { className: 'dsh-atlas-dev-control', ref: group, tabIndex: -1 },
      h('button', { type: 'button', disabled }, 'toggle'))
  }

  const outside = window.document.createElement('button')
  window.document.body.appendChild(outside)
  const mounted = await mount(h(Harness, { disabled: false }))
  const container = mounted.host.querySelector<HTMLSpanElement>('.dsh-atlas-dev-control')!
  const btn = mounted.host.querySelector<HTMLButtonElement>('button')!

  btn.focus()
  assert.ok(window.document.activeElement === btn)

  await mounted.rerender(h(Harness, { disabled: true }))
  assert.ok(window.document.activeElement === container)

  await mounted.rerender(h(Harness, { disabled: false }))
  assert.ok(window.document.activeElement === btn)

  // If focus leaves while disabled, re-enabling must not steal it back.
  await mounted.rerender(h(Harness, { disabled: true }))
  assert.ok(window.document.activeElement === container)
  outside.focus()
  assert.ok(window.document.activeElement === outside)
  await mounted.rerender(h(Harness, { disabled: false }))
  assert.ok(window.document.activeElement === outside)

  outside.remove()
  await mounted.unmount()
})

test('changeNotice maps every application outcome and restart reason', () => {
  const failure = (detail: string) => `ERR:${detail}`
  assert.equal(changeNotice({ application: 'applied' }, 'pkg', translate, failure), undefined)
  assert.equal(changeNotice({ application: 'overridden' }, 'pkg', translate, failure), 'overriddenNotice:pkg')
  assert.equal(changeNotice({ application: 'cancelled' }, 'pkg', translate, failure), 'installCancelledShort')
  assert.equal(
    changeNotice({ application: 'failed', error: { code: 'management-required' } }, 'pkg', translate, failure),
    'ERR:reasonManagementRequired',
  )
  assert.equal(
    changeNotice({ application: 'failed', error: { code: 'unaddressable' } }, 'pkg', translate, failure),
    'ERR:reasonUnaddressable',
  )
  assert.equal(
    changeNotice({ application: 'failed', error: { code: 'unknown-plugin' } }, 'pkg', translate, failure),
    'ERR:reasonUnknownPlugin',
  )
  assert.equal(
    changeNotice({ application: 'failed', error: { code: 'incompatible-version' } }, 'pkg', translate, failure),
    'ERR:reasonIncompatibleVersionUnnamed',
  )
  assert.equal(
    changeNotice({ application: 'failed', error: { code: 'unsupported-platform' } }, 'pkg', translate, failure),
    'ERR:reasonUnsupportedPlatform',
  )
  assert.equal(
    changeNotice({ application: 'failed', error: { code: 'bundle-in-use' } }, 'pkg', translate, failure),
    'ERR:reasonBundleInUse',
  )
  assert.equal(
    changeNotice({ application: 'failed', error: { code: 'not-removable' } }, 'pkg', translate, failure),
    'ERR:reasonNotRemovable',
  )
  assert.equal(
    changeNotice({ application: 'failed', error: { code: 'stop-profile' } }, 'pkg', translate, failure),
    'ERR:reasonStopProfile',
  )
  assert.equal(
    changeNotice({ application: 'failed', error: { code: 'operation-error', diagnostic: 'boom' } }, 'pkg', translate, failure),
    'ERR:boom',
  )
  assert.equal(changeNotice({ application: 'failed' }, 'pkg', translate, failure), 'ERR:reasonOperationError')
  assert.equal(
    changeNotice({ application: 'restart-required', restartReason: 'no-hmr' }, 'pkg', translate, failure),
    'restartNotice:restartReasonNoHmr',
  )
  assert.equal(
    changeNotice({ application: 'restart-required', restartReason: 'package-moved' }, 'pkg', translate, failure),
    'restartNotice:restartReasonPackageMoved',
  )
  assert.equal(
    changeNotice({ application: 'restart-required', restartReason: 'host-module' }, 'pkg', translate, failure),
    'restartNotice:restartReasonHostModule',
  )
  assert.equal(
    changeNotice({ application: 'restart-required', restartReason: 'unmanaged-plugin' }, 'pkg', translate, failure),
    'restartNotice:restartReasonUnmanagedPlugin',
  )
  assert.equal(
    changeNotice({ application: 'restart-required', restartReason: 'module-comparison' }, 'pkg', translate, failure),
    'restartNotice:restartReasonModuleComparison',
  )
  assert.equal(changeNotice({ application: 'restart-required' }, 'pkg', translate, failure), 'restartNotice:')
})

test('usePluginSwitches drives bundle and row toggles, held focus, notices, and refresh reconciliation', async () => {
  const calls: string[] = []
  let resolveBundle: ((value: { ok: true; value: { application: 'applied' } } | { ok: false; error: { message: string } }) => void) | undefined
  let pluginReply: () => Promise<{ ok: true; value: { application: 'applied' } } | { ok: false; error: { message: string } }> =
    async () => ({ ok: false, error: { message: 'denied' } })
  let refreshError: Error | undefined

  const manager = {
    setBundleEnabled(name: string, enabled: boolean) {
      calls.push(`bundle:${name}:${enabled}`)
      return new Promise<{ ok: true; value: { application: 'applied' } } | { ok: false; error: { message: string } }>(resolve => {
        resolveBundle = resolve
      })
    },
    setPluginEnabled(id: string, enabled: boolean) {
      calls.push(`row:${id}:${enabled}`)
      return pluginReply()
    },
  }

  const bundle: BundleInfoLike = {
    name: '@scope/pkg',
    availability: 'profile',
    enabled: true,
    rows: [
      { rowId: 'main', entryId: 'entry-1' },
      { rowId: 'dup', entryId: 'entry-2' },
      { rowId: 'dup', entryId: 'entry-3' },
      { rowId: 'orphan', entryId: 'missing-entry' },
    ],
  }
  const offBundle: BundleInfoLike = {
    name: '@scope/off',
    availability: 'profile',
    enabled: false,
    rows: [{ rowId: 'sub', entryId: 'entry-off' }],
  }
  const missingBundle: BundleInfoLike = {
    name: '@scope/missing',
    availability: 'missing',
    enabled: false,
    rows: [{ rowId: 'sub' }],
  }
  const plugins: PluginInfoLike[] = [
    { entryId: 'entry-1', enabled: true, fiberPhase: 'active' },
  ]

  let refreshCount = 0
  function Harness() {
    const switches = usePluginSwitches({
      manager,
      t: translate,
      enabledLabel: 'on',
      deniedLabel: 'readonly',
      plugins,
      canSetBundles: true,
      canSetPlugins: true,
      busy: false,
      refresh: () => {
        refreshCount += 1
        if (refreshError) throw refreshError
      },
    })
    return h('div', { 'data-busy': String(switches.busy) },
      switches.bundle(undefined, 'none'),
      switches.bundle(missingBundle, 'missing'),
      switches.bundle(bundle, 'Pkg'),
      switches.row(missingBundle, 'sub', 'Missing'),
      switches.row(bundle, 'dup', 'Dup'),
      switches.row(bundle, 'orphan', 'Orphan'),
      switches.row(offBundle, 'sub', 'OffSub'),
      switches.row(bundle, 'main', 'Main'),
      switches.notice,
    )
  }

  const mounted = await mount(h(Harness))
  assert.ok(mounted.host.querySelector('[data-plugin-toggle-bundle="@scope/missing"]') === null)
  assert.ok(mounted.host.querySelector('[data-plugin-toggle-row="dup"]') === null)
  assert.ok(mounted.host.querySelector('[data-plugin-toggle-row="orphan"]') === null)
  const offRow = mounted.host.querySelector('[data-plugin-toggle-row="sub"]')!
  assert.equal(offRow.textContent, 'partOff')
  assert.ok(offRow.querySelector('button') === null)

  const bundleGroup = mounted.host.querySelector<HTMLSpanElement>('[data-plugin-toggle-bundle="@scope/pkg"]')!
  const bundleSwitch = bundleGroup.querySelector<HTMLButtonElement>('[role="switch"]')!
  assert.equal(bundleSwitch.getAttribute('aria-checked'), 'true')
  bundleSwitch.focus()
  assert.ok(window.document.activeElement === bundleSwitch)

  await act(async () => { bundleSwitch.click() })
  assert.deepEqual(calls, ['bundle:@scope/pkg:false'])
  assert.equal(bundleGroup.getAttribute('aria-busy'), 'true')
  assert.ok(bundleSwitch.disabled)
  assert.ok(window.document.activeElement === bundleGroup)
  assert.equal(bundleGroup.querySelector('[data-state-dot]')?.getAttribute('data-state-dot'), 'ongoing')

  // Duplicate clicks while pending are ignored.
  const rowSwitch = mounted.host.querySelector<HTMLButtonElement>('[data-plugin-toggle-row="main"] [role="switch"]')!
  await act(async () => { rowSwitch.click() })
  assert.deepEqual(calls, ['bundle:@scope/pkg:false'])

  await act(async () => { resolveBundle?.({ ok: true, value: { application: 'applied' } }) })
  assert.equal(refreshCount, 1)
  assert.equal(bundleGroup.getAttribute('aria-busy'), 'false')
  assert.ok(window.document.activeElement === bundleSwitch)
  assert.ok(mounted.host.querySelector('[data-toast]') === null)

  await act(async () => { rowSwitch.click() })
  assert.deepEqual(calls, ['bundle:@scope/pkg:false', 'row:entry-1:false'])
  assert.equal(mounted.host.querySelector('[data-toast]')?.textContent, 'Main · failedRowDisable:denied')

  pluginReply = async () => { throw new Error('network down') }
  await act(async () => { rowSwitch.click() })
  assert.equal(mounted.host.querySelector('[data-toast]')?.textContent, 'Main · failedRowDisable:network down')

  refreshError = new Error('refresh failed')
  pluginReply = async () => ({ ok: true, value: { application: 'applied' } })
  await act(async () => { rowSwitch.click() })
  assert.equal(mounted.host.querySelector('[data-toast]')?.textContent, 'refreshError')

  await mounted.unmount()
})

test('SearchFilters and MatchReasons render accessible state and highlighted excerpts', async () => {
  assert.ok(SEARCH_FILTER_CSS.includes('.dsh-search-filters'))
  const selected: string[] = []
  function FilterHarness() {
    const [filter, setFilter] = useState<typeof SEARCH_FILTERS[number]>('all')
    return h(SearchFilters, {
      value: filter,
      onChange: next => { selected.push(next); setFilter(next) },
      t: key => `label:${key}`,
    })
  }
  const mountedFilters = await mount(h(FilterHarness))
  const group = mountedFilters.host.querySelector('[role="group"]')!
  assert.equal(group.getAttribute('aria-label'), 'label:stateFilter')
  const buttons = [...group.querySelectorAll<HTMLButtonElement>('button[data-search-filter]')]
  assert.deepEqual(buttons.map(b => b.dataset.searchFilter), [...SEARCH_FILTERS])
  assert.deepEqual(buttons.map(b => b.getAttribute('aria-pressed')), ['true', 'false', 'false', 'false'])

  await act(async () => { buttons[2].click() })
  assert.deepEqual(selected, ['disabled'])
  assert.equal(buttons[2].getAttribute('aria-pressed'), 'true')
  await mountedFilters.unmount()

  function EvidenceHarness() {
    const label = useReasonLabel('en', key => `k:${key}`)
    return h('div', null,
      h('p', { 'data-marked': '' }, marked('hello world', [{ start: 6, end: 11 }])),
      h(MatchReasons, {
        label,
        reasons: [
          { kind: 'alias', language: undefined, text: 'memo', ranges: [{ start: 0, end: 4 }] },
          { kind: 'title', language: 'invalid_locale_tag', text: 'bad', ranges: [] },
        ],
      }),
    )
  }
  const mountedEvidence = await mount(h(EvidenceHarness))
  assert.equal(mountedEvidence.host.querySelector('[data-marked] mark.dsh-search-mark')?.textContent, 'world')
  const reasons = [...mountedEvidence.host.querySelectorAll('.dsh-search-reason')]
  assert.equal(reasons.length, 2)
  assert.equal(reasons[0].textContent, 'k:matchAlias · memo')
  assert.equal(reasons[0].querySelector('mark.dsh-search-mark')?.textContent, 'memo')
  assert.equal(reasons[1].textContent, 'invalid_locale_tag · k:matchTitle · bad')
  await mountedEvidence.unmount()
})

test('registerPluginTab wraps titled tabs, preserves host props, and registers tab order only for leading tabs', async () => {
  const effects: { label?: string; disposer: () => void }[] = []
  const registered: { options: Record<string, unknown>; component: ComponentType<any> }[] = []
  const localeListeners = new Set<() => void>()
  let heading = 'Initial Title'

  const slots: PluginTabContext['slots'] = {
    inject(_key, callback) {
      const dispose = callback()
      return dispose
    },
    register(options: { name: 'shell.overlay' | 'plugins.tab'; id: string; priority?: number; label?: () => string; order?: number }, component: ComponentType<any>) {
      registered.push({ options, component })
      return () => {}
    },
    subscribe() { return () => {} },
    getVersion() { return 0 },
    entries() { return [] },
  }
  const ctx: PluginTabContext = {
    effect(execute, label) {
      const disposer = execute()
      effects.push({ label, disposer })
      return disposer
    },
    slots,
    locale: {
      subscribe(listener) {
        localeListeners.add(listener)
        return () => { localeListeners.delete(listener) }
      },
    },
  }

  function SamplePanel({ openPackage }: { openPackage: (name: string) => void }) {
    return h('button', { type: 'button', onClick: () => openPackage('@scope/demo') }, 'open')
  }

  registerPluginTab(ctx, {
    id: 'dsh-atlas-dev',
    label: () => 'Dev',
    title: () => heading,
    Panel: SamplePanel,
  })
  registerPluginTab(ctx, {
    id: 'custom-tab',
    label: () => 'Custom',
    order: 42,
    Panel: SamplePanel,
  })

  assert.deepEqual(effects.map(item => item.label), [
    'dsh-atlas-dev: tab',
    'dsh-atlas-dev: tab order',
    'custom-tab: tab',
  ])
  assert.equal(registered[0].options.order, beforeInstalled.get('dsh-atlas-dev'))
  assert.equal(registered[1].options.name, 'shell.overlay')
  assert.equal(registered[1].options.id, 'miorin.plugin-tab-order')
  assert.equal(registered[2].options.order, 42)
  assert.ok(registered[2].component === SamplePanel)

  const opened: string[] = []
  const TitledTab = registered[0].component
  const mounted = await mount(h(TitledTab, { openPackage: (name: string) => opened.push(name) }))
  assert.equal(mounted.host.querySelector('h2')?.textContent, 'Initial Title')
  await act(async () => {
    heading = 'Updated Title'
    for (const listener of localeListeners) listener()
  })
  assert.equal(mounted.host.querySelector('h2')?.textContent, 'Updated Title')
  mounted.host.querySelector<HTMLButtonElement>('button')!.click()
  assert.deepEqual(opened, ['@scope/demo'])
  await mounted.unmount()

  const panelMounted = await mount(h(PluginTabPanel, { title: 'Standalone', children: h('span', null, 'body') }))
  assert.equal(panelMounted.host.querySelector('h2')?.textContent, 'Standalone')
  assert.equal(panelMounted.host.querySelector('span')?.textContent, 'body')
  await panelMounted.unmount()
})

test('registerTabOrder reorders tabs, handles keyboard navigation, and respects active panel', async () => {
  assert.deepEqual(defaultTabOrder(['installed', 'custom']), ['installed', 'custom'])
  assert.deepEqual(
    defaultTabOrder(['installed', 'custom', 'dsh-atlas-dev', 'dsh-atlas-universe']),
    ['dsh-atlas-dev', 'dsh-atlas-universe', 'installed', 'custom'],
  )

  const panel = window.document.createElement('div')
  panel.setAttribute('data-plugin-panel', '')
  const body = window.document.createElement('div')
  body.setAttribute('data-plugin-body', '')
  const tabsWrap = window.document.createElement('div')
  tabsWrap.setAttribute('data-plugin-header-part', 'tabs')
  const tablist = window.document.createElement('div')
  tablist.setAttribute('role', 'tablist')
  const indicator = window.document.createElement('span')
  indicator.setAttribute('aria-hidden', 'true')

  const clicks: string[] = []
  const buttons = ['installed', 'dsh-atlas-dev', 'custom'].map((id, idx) => {
    const btn = window.document.createElement('button')
    btn.type = 'button'
    btn.id = `tabs-${id}`
    btn.setAttribute('role', 'tab')
    btn.setAttribute('aria-selected', idx === 0 ? 'true' : 'false')
    btn.textContent = id
    btn.addEventListener('click', () => clicks.push(id))
    return btn
  })
  tablist.append(indicator, ...buttons)
  tabsWrap.appendChild(tablist)
  body.appendChild(tabsWrap)
  panel.appendChild(body)
  window.document.body.appendChild(panel)

  const tabEntries: TabOrderSlotEntry[] = [
    { options: { id: 'dsh-atlas-dev' } },
    { options: { id: 'custom' } },
  ]
  let registeredAdapter: ComponentType<{ usePanelInfo: (select: (panel: { activePanelId: string | null }) => boolean) => boolean }> | undefined
  const slots: TabOrderSlotRegistry = {
    inject(_key, callback) { return callback() },
    register(_options, component) {
      registeredAdapter = component
      return () => {}
    },
    subscribe() { return () => {} },
    getVersion() { return 1 },
    entries() { return tabEntries },
  }

  let seenViewport: HTMLElement | undefined
  function Action({ viewport }: { viewport: HTMLElement }) {
    seenViewport = viewport
    return h('span', { 'data-tab-action': '' })
  }

  // Visual order: [dsh-atlas-dev (1), custom (2), installed (0)]
  const useArrange = () => (ids: string[]) => [ids[1], ids[2], ids[0]]
  const dispose = registerTabOrder(slots, -800, useArrange, Action)
  assert.ok(registeredAdapter !== undefined)

  const inactiveMounted = await mount(h(registeredAdapter, {
    usePanelInfo: select => select({ activePanelId: 'settings' }),
  }))
  assert.ok(inactiveMounted.host.querySelector('style') === null)
  await inactiveMounted.unmount()

  const activeMounted = await mount(h(registeredAdapter, {
    usePanelInfo: select => select({ activePanelId: 'plugins' }),
  }))
  const styleText = activeMounted.host.querySelector('style')?.textContent ?? ''
  assert.ok(styleText.includes('order: 0;'))
  assert.ok(styleText.includes('translateX(200%)'))
  assert.ok(seenViewport === tabsWrap)
  assert.ok(activeMounted.host.querySelector('[data-tab-action]') !== null)

  // Moving ArrowRight from installed (visual index 2) wraps to dsh-atlas-dev (visual index 0).
  buttons[0].focus()
  const right = new window.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true })
  buttons[0].dispatchEvent(right)
  assert.equal(right.defaultPrevented, true)
  assert.ok(window.document.activeElement === buttons[1])
  assert.deepEqual(clicks, ['dsh-atlas-dev'])

  // Moving ArrowLeft from dsh-atlas-dev (visual index 0) wraps to installed (visual index 2).
  const left = new window.KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true, cancelable: true })
  buttons[1].dispatchEvent(left)
  assert.equal(left.defaultPrevented, true)
  assert.ok(window.document.activeElement === buttons[0])
  assert.deepEqual(clicks, ['dsh-atlas-dev', 'installed'])

  // Modified keys are ignored.
  const shifted = new window.KeyboardEvent('keydown', { key: 'ArrowRight', shiftKey: true, bubbles: true, cancelable: true })
  buttons[0].dispatchEvent(shifted)
  assert.equal(shifted.defaultPrevented, false)
  assert.deepEqual(clicks, ['dsh-atlas-dev', 'installed'])

  await activeMounted.unmount()
  dispose()
  panel.remove()

  // Unsupported :has() leaves the adapter inert.
  const prevSupports = cssMock.supports
  cssMock.supports = () => false
  try {
    const unsupportedMounted = await mount(h(registeredAdapter, {
      usePanelInfo: select => select({ activePanelId: 'plugins' }),
    }))
    assert.ok(unsupportedMounted.host.querySelector('style') === null)
    await unsupportedMounted.unmount()
  } finally {
    cssMock.supports = prevSupports
  }
})

test('dist artifacts stay free of host type leaks and pure search modules stay React-free', async () => {
  const distDir = fileURLToPath(new URL('../dist', import.meta.url))
  const entries = await readdir(distDir, { recursive: true })
  assert.ok(!entries.some(name => name.includes('dsh-primitives')))
  const dtsFiles = entries.filter(name => name.endsWith('.d.ts'))
  assert.ok(dtsFiles.length >= 8)
  for (const file of dtsFiles) {
    const content = await readFile(join(distDir, file), 'utf8')
    assert.ok(!content.includes('@deepseek-ai/'), `dist/${file} leaked @deepseek-ai/`)
  }
  for (const pureFile of ['search-match.js', 'search-state.js']) {
    const content = await readFile(join(distDir, pureFile), 'utf8')
    assert.ok(!/from\s+['"]react/.test(content), `dist/${pureFile} imported react`)
    assert.ok(!content.includes('@deepseek-ai/'), `dist/${pureFile} referenced @deepseek-ai/`)
  }
})
