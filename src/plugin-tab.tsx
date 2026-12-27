import { useSyncExternalStore, type ComponentType, type ReactNode } from 'react'
import { beforeInstalled, registerTabOrder, type TabOrderSlotRegistry } from './tab-order.js'

export interface PluginTabLocaleRuntime {
  subscribe(listener: () => void): () => void
}

export interface PluginTabSlotRegistry extends TabOrderSlotRegistry {
  inject(key: 'shell.overlay' | 'plugins.tab', callback: () => () => void): () => void
  register(
    options: { name: 'shell.overlay'; id: string; priority: number },
    component: ComponentType<any>,
  ): () => void
  register(
    options: { name: 'plugins.tab'; id: string; label: () => string; order: number },
    component: ComponentType<any>,
  ): () => void
}

export interface PluginTabContext {
  effect(execute: () => () => void, label?: string): unknown
  readonly slots: PluginTabSlotRegistry
  readonly locale: PluginTabLocaleRuntime
}

export interface PluginTabOptions<P = any> {
  readonly id: string
  readonly label: () => string
  /** Optional full localized heading. Omit it for panels with their own header. */
  readonly title?: () => string
  /** Native order for tabs outside the shared group before Installed. */
  readonly order?: number
  readonly Panel: ComponentType<P>
}

const headingStyle = {
  margin: '0 0 16px', overflowWrap: 'anywhere', fontSize: 16, lineHeight: '24px',
  fontWeight: 600, color: 'var(--dsw-alias-label-primary)',
} as const

/** Keep the localized heading separate from the controls reused on a bundle's detail page. */
export function PluginTabPanel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div style={{ minWidth: 0 }}>
      <h2 style={headingStyle}>{title}</h2>
      {children}
    </div>
  )
}

/** Register a native tab. The panel keeps all host props, including openPackage for the return trip. */
export function registerPluginTab<P = any>(
  ctx: PluginTabContext,
  { id, label, title, order = 0, Panel }: PluginTabOptions<P>,
): void {
  const priority = beforeInstalled.get(id)
  const subscribe = (notify: () => void) => ctx.locale.subscribe(notify)
  const Tab = title ? function TitledTab(props: P) {
    const heading = useSyncExternalStore(subscribe, title)
    return <PluginTabPanel title={heading}><Panel {...(props as any)} /></PluginTabPanel>
  } : Panel

  ctx.effect(() => ctx.slots.inject('plugins.tab', () => ctx.slots.register(
    { name: 'plugins.tab', id, label, order: priority ?? order }, Tab,
  )), `${id}: tab`)
  if (priority !== undefined) ctx.effect(() => registerTabOrder(ctx.slots, priority), `${id}: tab order`)
}
