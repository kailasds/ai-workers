import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { BrainCircuit, ChevronRight, LayoutGrid, List, Search, SearchX, ShieldCheck, Sparkles, TriangleAlert, Users } from 'lucide-react'
import { Checkbox } from '@/components/ui/checkbox'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group'
import { Label } from '@/components/ui/label'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { HUE, Tag, workerTypeMeta, contextHue } from '@/components/platform/hue'
import { ListPager, useListPage } from '@/components/platform/list-pager'
import { Panel } from '@/components/platform/panel'
import { EmptyState } from '@/components/platform/states'
import { formatCount, formatDay } from '@/lib/format'
import { CARD_PAGE, ROW_PAGE } from '@/lib/list-sizes'
import { initials } from '@/lib/session'
import { cn } from '@/lib/utils'
import type { LearningSummary } from '@/lib/api/learning'
import type { PortfolioWorker } from '@/lib/types/worker'
import { WORKERS } from '@/features/sentinel/demo/platform'
import { useDemo } from '@/features/sentinel/demo/store'

// Brain › Learning: every Worker with learning, as cards (or rows), each with what is new, what it
// learned and what waits on the Sentinel. Workers the learning summary reports come first, in its
// order; a card opens that Worker's learning page.

interface Row {
  worker: PortfolioWorker
  fresh: number
  learned: number
  sentinel: number
  asOf: string | null
  removed: boolean
}

function useRows(summary: LearningSummary | null) {
  return useMemo(() => {
    const reported = summary ? Object.keys(summary.workers) : []
    const byId = new Map(WORKERS.map((w) => [w.composition_id, w]))
    const rows: Row[] = []
    for (const id of reported) {
      const w = byId.get(id)
      const f = summary!.workers[id]
      if (w) rows.push({ worker: w, fresh: f.new, learned: f.learned, sentinel: f.sentinel, asOf: f.stopped_as_of, removed: false })
    }
    const rest = WORKERS.filter((w) => !reported.includes(w.composition_id) && (w.learning.memories > 0 || w.last_outcome.runs > 0))
      .sort((a, b) => b.learning.memories - a.learning.memories || b.created_at.localeCompare(a.created_at))
    // Workers with no live runtime and nothing learned count as removed, hidden unless asked for.
    for (const w of rest) rows.push({ worker: w, fresh: 0, learned: w.learning.memories, sentinel: 0, asOf: w.last_outcome.last_run_at, removed: w.learning.memories === 0 })
    return rows
  }, [summary])
}

function Figure({ icon: Icon, label, value, tone }: { icon: typeof Sparkles; label: string; value: number; tone?: string }) {
  return (
    <div className="flex flex-col items-center gap-0.5 rounded-block bg-muted/60 py-2.5">
      <dd className={cn('flex items-center gap-1.5 text-section tabular-nums', tone)}><Icon className="size-4 text-muted-foreground" aria-hidden="true" />{formatCount(value)}</dd>
      <dt className="text-meta text-muted-foreground">{label}</dt>
    </div>
  )
}

function StateLabel({ r }: { r: Row }) {
  const stopped = useDemo().workers[r.worker.composition_id]?.status === 'stopped' || r.worker.runtime.serving === 0
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border bg-card px-2.5 py-1 text-meta whitespace-nowrap text-muted-foreground">
      <span aria-hidden="true" className={cn('size-2 rounded-full', stopped ? 'bg-foreground/70' : 'bg-success')} />
      {stopped ? 'Stopped' : 'Serving'}{r.asOf && ` · as of ${formatDay(r.asOf).split(',')[0]}`}
    </span>
  )
}

function WorkerCard({ r }: { r: Row }) {
  const w = r.worker
  const type = workerTypeMeta(w.worker_type)
  const hue = contextHue(w.bounded_context.key)
  const alert = r.sentinel > 0
  return (
    <Link
      to={`/learning/workers/${w.composition_id}`}
      className={cn('group flex h-full flex-col gap-4 rounded-xl border bg-card p-5 outline-none hover:border-primary/50 hover:bg-primary-soft/40 focus-visible:ring-3 focus-visible:ring-ring/50', alert && 'border-destructive/50')}
    >
      <div className="flex items-center gap-2">
        <Tag hue={type.hue} icon={type.icon} className="min-w-0">{type.short}</Tag>
        <span className="ml-auto" />
        <StateLabel r={r} />
        {alert && <span role="img" aria-label={`${r.sentinel} waiting for the Sentinel`} title={`${r.sentinel} waiting for the Sentinel`} className="grid size-6 shrink-0 place-items-center rounded-full bg-destructive text-white"><TriangleAlert className="size-3.5" aria-hidden="true" /></span>}
      </div>
      <div className="flex items-center gap-3">
        <span aria-hidden="true" className={cn('grid size-11 shrink-0 place-items-center rounded-full text-meta font-semibold', HUE[hue].solid)}>{initials(w.name.replace(/·/g, ' '))}</span>
        <div className="min-w-0">
          <h3 className="line-clamp-2 text-section" title={w.name}>{w.name}</h3>
          <p className="text-meta text-muted-foreground">Created {formatDay(w.created_at).split(',')[0]}</p>
        </div>
      </div>
      <dl className="mt-auto grid grid-cols-3 gap-2 border-t pt-4">
        <Figure icon={Sparkles} label="New" value={r.fresh} />
        <Figure icon={BrainCircuit} label="Learned" value={r.learned} />
        <Figure icon={ShieldCheck} label="Sentinel" value={r.sentinel} tone={alert ? 'text-destructive' : undefined} />
      </dl>
    </Link>
  )
}

function WorkerRow({ r }: { r: Row }) {
  const hue = contextHue(r.worker.bounded_context.key)
  return (
    <Link to={`/learning/workers/${r.worker.composition_id}`} className="flex items-center gap-4 px-5 py-3.5 outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset">
      <span aria-hidden="true" className={cn('grid size-8 shrink-0 place-items-center rounded-full text-meta font-semibold', HUE[hue].solid)}>{initials(r.worker.name.replace(/·/g, ' '))}</span>
      <span className="min-w-0 flex-1 truncate text-item" title={r.worker.name}>{r.worker.name}</span>
      <span className="inline-flex items-center gap-1 text-meta tabular-nums" title="New"><Sparkles className="size-3.5 text-muted-foreground" aria-hidden="true" />{r.fresh}</span>
      <span className="inline-flex items-center gap-1 text-meta tabular-nums" title="Learned"><BrainCircuit className="size-3.5 text-muted-foreground" aria-hidden="true" />{r.learned}</span>
      <span className={cn('inline-flex items-center gap-1 text-meta tabular-nums', r.sentinel > 0 && 'text-destructive')} title="Sentinel"><ShieldCheck className="size-3.5 text-muted-foreground" aria-hidden="true" />{r.sentinel}</span>
      <ChevronRight className="size-4 text-muted-foreground" aria-hidden="true" />
    </Link>
  )
}

export function LearningWorkers({ summary }: { summary: LearningSummary | null }) {
  const all = useRows(summary)
  const [q, setQ] = useState('')
  const [showRemoved, setShowRemoved] = useState(false)
  const [view, setView] = useState<'grid' | 'list'>('grid')
  const term = q.trim().toLowerCase()
  const removed = all.filter((r) => r.removed).length
  const rows = all.filter((r) => (showRemoved || !r.removed) && (!term || r.worker.name.toLowerCase().includes(term)))
  const pg = useListPage(rows, view === 'grid' ? CARD_PAGE : ROW_PAGE)

  return (
    <Panel
      id="learning-workers"
      title="Workers"
      icon={Users}
      hue="blue"
      count={rows.length}
      flush
      aside={
        <>
          <InputGroup className="h-8 w-full sm:w-60">
            <InputGroupAddon><Search aria-hidden="true" /></InputGroupAddon>
            <InputGroupInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search Workers" aria-label="Search Workers" />
          </InputGroup>
          {removed > 0 && (
            <div className="flex items-center gap-2">
              <Checkbox id="lw-removed" checked={showRemoved} onCheckedChange={(c) => setShowRemoved(c === true)} />
              <Label htmlFor="lw-removed" className="font-normal whitespace-nowrap" title={`${removed} removed Workers hidden`}>Show removed · {removed}</Label>
            </div>
          )}
          <ToggleGroup type="single" variant="outline" size="sm" spacing={0} value={view} onValueChange={(v) => v && setView(v as 'grid' | 'list')} aria-label="View">
            <ToggleGroupItem value="grid" aria-label="Card view"><LayoutGrid aria-hidden="true" /></ToggleGroupItem>
            <ToggleGroupItem value="list" aria-label="List view"><List aria-hidden="true" /></ToggleGroupItem>
          </ToggleGroup>
        </>
      }
    >
      {rows.length === 0 ? (
        <EmptyState className="m-5" icon={SearchX} title="No Worker matches" />
      ) : view === 'grid' ? (
        <ul aria-label="Workers with learning" className="grid gap-4 p-5 md:grid-cols-2 xl:grid-cols-3">
          {pg.visible.map((r) => <li key={r.worker.composition_id}><WorkerCard r={r} /></li>)}
        </ul>
      ) : (
        <ul aria-label="Workers with learning" className="divide-y">
          {pg.visible.map((r) => <li key={r.worker.composition_id}><WorkerRow r={r} /></li>)}
        </ul>
      )}
      <ListPager p={pg} label="Workers" />
    </Panel>
  )
}
