import { Link } from 'react-router'
import type { LucideIcon } from 'lucide-react'
import { HueTile, type Hue } from '@/components/platform/hue'
import { InfoTip } from '@/components/platform/info-tip'
import { cn } from '@/lib/utils'

// One card for everything the platform seals and ships (Packages, customer deliveries). With real
// data many cards carry the same Worker name, so the card leads with what tells them apart: the
// name, then an identifier line (revision · short id · when). The kind of work goes behind an i
// button instead of a coloured line above the name. The name is a stretched link, so the whole
// card opens it while footer actions stay their own buttons.

export interface ProductKpi {
  label: string
  value: React.ReactNode
}

export function ProductCard({
  hue,
  icon,
  status,
  title,
  meta,
  about,
  href,
  linkState,
  onOpen,
  tags,
  kpis,
  footer,
  className,
}: {
  hue: Hue
  icon: LucideIcon
  /** Right of the name. Leave it out when the section heading already says the state. */
  status?: React.ReactNode
  title: string
  /** The identifier line under the name: revision, short id, age. Tells same-named cards apart. */
  meta?: React.ReactNode
  /** What the Worker does, shown behind the i button. */
  about?: string | null
  href?: string
  linkState?: unknown
  onOpen?: () => void
  tags?: React.ReactNode
  kpis?: ProductKpi[]
  footer?: React.ReactNode
  className?: string
}) {
  const stretch = 'rounded-sm outline-none after:absolute after:inset-0 after:rounded-xl after:content-[""] focus-visible:after:ring-3 focus-visible:after:ring-ring/50'
  return (
    <article className={cn('group relative flex h-full flex-col overflow-hidden rounded-xl border bg-card text-card-foreground hover:border-primary/40', className)}>
      <div className="flex flex-1 flex-col gap-4 p-5">
        <div className="flex items-center gap-3">
          <HueTile hue={hue} icon={icon} />
          <div className="min-w-0 flex-1">
            <h4 className="flex min-w-0 items-center gap-1 text-item">
              {href ? (
                <Link to={href} state={linkState} title={title} className={cn(stretch, 'truncate group-hover:underline group-hover:underline-offset-4')}>{title}</Link>
              ) : onOpen ? (
                <button type="button" onClick={onOpen} title={title} className={cn(stretch, 'truncate text-left group-hover:underline group-hover:underline-offset-4')}>{title}</button>
              ) : (
                <span className="truncate">{title}</span>
              )}
              {about && <span className="relative z-10"><InfoTip label="What this Worker does">{about}</InfoTip></span>}
            </h4>
            {meta && <p className="mt-0.5 truncate text-meta text-muted-foreground tabular-nums">{meta}</p>}
          </div>
          {status && <span className="relative z-10 shrink-0">{status}</span>}
        </div>
        {tags && <div className="flex flex-wrap gap-1.5">{tags}</div>}
        {kpis && kpis.length > 0 && (
          <dl className={cn('mt-auto grid divide-x divide-border rounded-block bg-muted py-2.5', kpis.length === 4 ? 'grid-cols-4' : kpis.length === 2 ? 'grid-cols-2' : 'grid-cols-3')}>
            {kpis.map((k) => (
              <div key={k.label} className="min-w-0 px-3">
                <dt className="truncate text-overline text-muted-foreground">{k.label}</dt>
                <dd className="mt-0.5 truncate text-item tabular-nums">{k.value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
      {footer && <div className="relative z-10 flex items-center gap-2 border-t px-5 py-3">{footer}</div>}
    </article>
  )
}

/** A figure on a card that was never measured: a dash with the reason on hover, never 0. */
export function NotMeasured({ reason = 'Not measured' }: { reason?: string }) {
  return <span className="text-muted-foreground" title={reason}>—<span className="sr-only">{reason}</span></span>
}
