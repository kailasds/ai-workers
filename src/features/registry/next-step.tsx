import { useState } from 'react'
import { Link } from 'react-router'
import { ArrowRight, Package, PencilRuler, Rocket, TriangleAlert, type LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { HueTile, type Hue } from '@/components/platform/hue'
import { InfoTip } from '@/components/platform/info-tip'
import { ListPager, useListPage } from '@/components/platform/list-pager'
import { LoadingRegion } from '@/components/platform/states'
import { TabBar } from '@/components/platform/tab-bar'
import type { Draft } from '@/lib/api/compose'
import { formatRelative } from '@/lib/format'
import { ROW_PAGE } from '@/lib/list-sizes'
import type { PortfolioWorker, RuntimeRecord } from '@/lib/types/worker'
import { queueOf } from './pipeline-model'

// What waits on the user, at the top of Home: one card, a tab per kind of next step, rows paged at
// 7. Replaces a 2 × 2 grid whose short groups left holes. Every row carries an identifier (revision
// and age) because many Workers share a name.

type Step = 'composing' | 'package' | 'deploy' | 'attention'

interface Row {
  id: string
  name: string
  meta: string
  to: string
  action: string
}

const STEPS: Record<Step, { label: string; icon: LucideIcon; hue: Hue; action: string }> = {
  composing: { label: 'Still composing', icon: PencilRuler, hue: 'violet', action: 'Continue' },
  package: { label: 'Ready to package', icon: Package, hue: 'amber', action: 'Package' },
  deploy: { label: 'Packaged, not deployed', icon: Rocket, hue: 'blue', action: 'Deploy' },
  attention: { label: 'Needs attention', icon: TriangleAlert, hue: 'rose', action: 'Open' },
}

function buildRows(drafts: Draft[], records: RuntimeRecord[], workers: PortfolioWorker[]): Record<Step, Row[]> {
  const active = drafts.filter((d) => d.status === 'ACTIVE').sort((a, b) => b.updated_at.localeCompare(a.updated_at))
  const draftRow = (d: Draft, to: string): Row => ({ id: d.composition_id, name: d.name, meta: `r${d.revision} · ${formatRelative(d.updated_at)}`, to, action: '' })
  return {
    composing: active.filter((d) => queueOf(d, records) === 'work' && d.issues.length > 0).map((d) => ({ ...draftRow(d, `/compose/guided/${d.composition_id}`), meta: `r${d.revision} · ${d.issues.length === 1 ? '1 part open' : `${d.issues.length} parts open`} · ${formatRelative(d.updated_at)}` })),
    package: active.filter((d) => queueOf(d, records) === 'work' && d.issues.length === 0).map((d) => draftRow(d, '/packaging')),
    deploy: active.filter((d) => queueOf(d, records) === 'packaged').map((d) => ({ ...draftRow(d, `/workers/${d.composition_id}?view=runtimes`), meta: `r${d.package!.composition_revision} · sealed ${formatRelative(d.package!.created_at)}` })),
    attention: workers.filter((w) => w.runtime.attention > 0).map((w) => ({ id: w.composition_id, name: w.name, meta: `r${w.revision} · ${w.runtime.attention === 1 ? '1 runtime failed' : `${w.runtime.attention} runtimes failed`}`, to: `/workers/${w.composition_id}?view=runtimes`, action: '' })),
  }
}

export function NextStep({ drafts, records, workers }: { drafts?: Draft[] | null; records?: RuntimeRecord[] | null; workers?: PortfolioWorker[] | null }) {
  const rows = drafts && records && workers ? buildRows(drafts, records, workers) : null
  const order: Step[] = ['attention', 'composing', 'package', 'deploy']
  // Open on the first step that has something in it, attention first.
  const [chosen, setChosen] = useState<Step | null>(null)
  const step = chosen ?? (rows ? (order.find((k) => rows[k].length > 0) ?? 'composing') : 'composing')
  const list = rows?.[step] ?? []
  const page = useListPage(list, ROW_PAGE)
  const open = rows ? order.reduce((n, k) => n + rows[k].length, 0) : null
  const meta = STEPS[step]

  if (rows && open === 0) return null
  return (
    <section aria-labelledby="next-step-title" className="overflow-hidden rounded-xl border bg-card">
      <header className="flex items-center gap-3 px-5 pt-4">
        <h2 id="next-step-title" className="flex items-center gap-2 text-section">
          Next step
          <InfoTip>Everything waiting on you, from composing to deploying. Each row opens where the step is done.</InfoTip>
        </h2>
        {open !== null && <span className="ml-auto text-meta text-muted-foreground tabular-nums">{open} open</span>}
      </header>
      <TabBar
        label="Next step"
        value={step}
        onChange={(v) => setChosen(v as Step)}
        items={order.map((k) => ({ value: k, label: STEPS[k].label, icon: STEPS[k].icon, count: rows ? rows[k].length : undefined, alert: k === 'attention' && Boolean(rows?.attention.length) }))}
      />
      {!rows ? (
        <LoadingRegion label="Reading what is waiting…" className="flex flex-col gap-2 p-5">
          {Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-12 w-full bg-track" />)}
        </LoadingRegion>
      ) : list.length === 0 ? (
        <p className="flex items-center gap-2 px-5 py-6 text-body text-muted-foreground"><meta.icon className="size-4" aria-hidden="true" />Nothing here right now.</p>
      ) : (
        <ul className="divide-y">
          {page.visible.map((r) => (
            <li key={`${step}:${r.id}`} className="flex items-center gap-3 px-5 py-3">
              <HueTile hue={meta.hue} icon={meta.icon} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-item" title={r.name}>{r.name}</p>
                <p className="truncate text-meta text-muted-foreground tabular-nums"><span className="font-mono text-[0.75rem]">{r.id.slice(0, 8)}</span> · {r.meta}</p>
              </div>
              <Button asChild size="sm" variant="outline" className="shrink-0">
                <Link to={r.to}>{meta.action}<ArrowRight aria-hidden="true" /></Link>
              </Button>
            </li>
          ))}
        </ul>
      )}
      <ListPager p={page} label={meta.label} />
    </section>
  )
}
