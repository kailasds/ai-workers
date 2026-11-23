import { ChevronRight, type LucideIcon } from 'lucide-react'
import { formatCount } from '@/lib/format'
import { cn } from '@/lib/utils'

export interface TabBarItem {
  value: string
  label: string
  icon: LucideIcon
  count?: number
  /** Something in this tab waits for the user. */
  alert?: boolean
}

/**
 * Tabs that sit on top of the list they switch, inside the same card: icon, label and count, with
 * a bar under the selected one. With `steps`, a chevron between tabs reads them as a sequence.
 */
/**
 * `variant="sub"` is for tabs nested under another TabBar: a tinted strip with the selected tab as
 * a raised pill, so it never reads as the same level as the underlined tabs above it.
 */
export function TabBar({ items, value, onChange, label, steps = false, variant = 'primary', className }: { items: TabBarItem[]; value: string; onChange: (v: string) => void; label: string; steps?: boolean; variant?: 'primary' | 'sub'; className?: string }) {
  const sub = variant === 'sub'
  return (
    <div role="tablist" aria-label={label} className={cn('flex items-center overflow-x-auto [scrollbar-width:none]', sub ? 'gap-1 border-b bg-muted/60 px-3 py-2' : 'border-b px-2', className)}>
      {items.map((t, i) => {
        const on = t.value === value
        return (
          <div key={t.value} className="flex shrink-0 items-center">
            {steps && i > 0 && <ChevronRight className="size-4 text-muted-foreground/60" aria-hidden="true" />}
            <button
              type="button"
              role="tab"
              aria-selected={on}
              onClick={() => onChange(t.value)}
              className={cn(
                'relative flex items-center whitespace-nowrap outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset',
                sub ? 'h-8 gap-1.5 rounded-lg px-2.5 text-meta font-medium' : 'h-12 gap-2 px-3 text-item',
                sub && on && 'bg-card shadow-sm ring-1 ring-border',
                on ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <t.icon className={cn('shrink-0', sub ? 'size-3.5' : 'size-4', on && 'text-primary')} aria-hidden="true" />
              {t.label}
              {t.count !== undefined && <span title={t.alert ? 'Needs review' : undefined} className={cn('rounded-full text-meta font-medium tabular-nums', sub ? 'px-1.5' : 'px-2 py-0.5', t.alert ? 'bg-destructive text-white' : on ? 'bg-primary text-primary-foreground' : 'bg-chip-neutral text-foreground')}>{formatCount(t.count)}{t.alert && <span className="sr-only">, needs review</span>}</span>}
              {on && !sub && <span aria-hidden="true" className="absolute inset-x-2 bottom-0 h-0.5 rounded-full bg-primary" />}
            </button>
          </div>
        )
      })}
    </div>
  )
}
