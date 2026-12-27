// Structural declarations for DSH runtime primitives kept external at build time.
// Never emitted into dist/ and never re-exported from src/.
declare module '@deepseek-ai/dsh-client-ui-primitives' {
  import type {
    ButtonHTMLAttributes,
    ForwardRefExoticComponent,
    JSX,
    ReactNode,
    ReactPortal,
    RefAttributes,
  } from 'react'

  export type ButtonVariant = 'primary' | 'ghost' | 'outline' | 'toolbar'
  export type StateDotState = 'done' | 'warning' | 'ongoing' | 'error' | 'idle'

  export const Button: ForwardRefExoticComponent<
    {
      variant?: ButtonVariant
      size?: 'md' | 'sm'
      icon?: ReactNode
      className?: string | undefined
      children?: ReactNode
    } & ButtonHTMLAttributes<HTMLButtonElement> & RefAttributes<HTMLButtonElement>
  >

  export function StateDot(props: {
    state: StateDotState
    size?: number | undefined
    className?: string | undefined
    appearance?: 'dot' | 'step'
  }): JSX.Element

  export function Switch(props: {
    checked: boolean
    onChange: (next: boolean) => void
    label: string
    disabled?: boolean
    title?: string | undefined
    className?: string | undefined
    autoFocus?: boolean
    describedBy?: string | undefined
  }): JSX.Element

  export function Toast(props: {
    text: string
    icon?: ReactNode
    tone?: 'success'
    anchor?: HTMLElement | null
    holdMs?: number
    actions?: readonly {
      label: string
      prefix?: string
      onClick: () => void
    }[]
    onDone: () => void
  }): ReactPortal
}
