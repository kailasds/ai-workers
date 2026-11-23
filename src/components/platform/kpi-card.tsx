import { Kpi } from './hub'

/**
 * The design system's KPI card on its own (outside the blue Overview band): the shared `Kpi`,
 * bordered. A short note sits beside the value in small text, never on a line under it, so every
 * card in a row is one height (content-rules.md §3). Use this for every figure on a page.
 */
export function KpiCard({ caption, unit, loading = false, failed = false, ...props }: Omit<React.ComponentProps<typeof Kpi>, 'loading' | 'failed' | 'caption'> & { caption?: React.ReactNode; loading?: boolean; failed?: boolean }) {
  const note = unit && caption ? <>{unit} · {caption}</> : (unit ?? caption)
  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <Kpi loading={loading} failed={failed} unit={note} {...props} />
    </div>
  )
}
