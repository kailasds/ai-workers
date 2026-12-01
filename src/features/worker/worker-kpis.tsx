import { Activity, Building2, BrainCircuit, ClipboardCheck, GitBranch, Server, type LucideIcon } from 'lucide-react'
import { HUE, type Hue } from '@/components/platform/hue'
import { formatCount, formatPercent } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { WorkerOperations, WorkerWorkspace } from '@/lib/types/worker'

function Kpi({ icon: Icon, hue, label, value, caption }: { icon: LucideIcon; hue: Hue; label: string; value: React.ReactNode; caption?: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-3 rounded-xl bg-card p-4">
      <dt className="flex items-center gap-2 text-meta font-medium text-muted-foreground">
        <span aria-hidden="true" className={cn('grid size-8 shrink-0 place-items-center rounded-full [&>svg]:size-4', HUE[hue].soft, HUE[hue].text)}><Icon /></span>
        <span className="truncate">{label}</span>
      </dt>
      <dd>
        <span className="block text-stat tabular-nums">{value}</span>
        {/* Every card keeps the caption line so the row lines up, even when a card has no caption. */}
        <span className="mt-0.5 block truncate text-meta text-muted-foreground">{caption ?? ' '}</span>
      </dd>
    </div>
  )
}

/** The Worker's figures, read first: what it has done, how well, what it kept, where it runs and who has it. */
export function WorkerKpis({ ws, ops = null }: { ws: WorkerWorkspace; ops?: WorkerOperations | null }) {
  const w = ws.worker
  const m = ws.composition?.maturity
  const runs = ops?.kpis.completed_runs ?? m?.runs ?? w.last_outcome.runs
  const met = ops?.kpis.dod_met ?? m?.runs_met ?? null
  const live = ws.runtimes.filter((r) => r.state !== 'TERMINATED')
  const running = live.filter((r) => r.state === 'RUNNING').length
  // With an operations report, customers are counted for this composition only, as the console does.
  const customers = new Set((ops ? ws.deliveries : ws.versions.flatMap((v) => v.deliveries)).map((d) => d.destination_label ?? 'unnamed')).size
  const delivered = ws.versions.filter((v) => v.deliveries.length > 0).length
  const dash = <span className="text-muted-foreground">–</span>
  return (
    <dl className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      <Kpi icon={Activity} hue="cyan" label="Completed runs" value={runs === 0 ? dash : formatCount(runs)} caption={runs === 0 ? 'No runs yet' : ws.runs.length > runs ? `of ${formatCount(ws.runs.length)} started` : undefined} />
      <Kpi icon={ClipboardCheck} hue="teal" label="DoD met" value={met === null || runs === 0 ? dash : ops ? formatCount(met) : formatPercent(met / runs)} caption={met === null ? 'Not reported' : `${formatCount(met)} of ${formatCount(runs)} runs`} />
      <Kpi icon={BrainCircuit} hue="violet" label="Memory" value={formatCount(w.learning.memories)} caption={ops ? `${formatCount(ops.kpis.learning_items)} learning items · ${formatCount(ops.kpis.approved)} approved` : w.learning.contradictions > 0 ? `${w.learning.contradictions} contradictions` : 'Saved from runs'} />
      <Kpi icon={Server} hue="blue" label="Runtimes" value={formatCount(live.length)} caption={`${formatCount(running)} running`} />
      <Kpi icon={GitBranch} hue="amber" label="Versions" value={formatCount(ops ? w.revision : ws.versions.length)} caption={ops ? `${formatCount(ops.kpis.packaged_versions)} packaged` : `${formatCount(delivered)} delivered`} />
      <Kpi icon={Building2} hue="rose" label="Customers" value={formatCount(customers)} caption={customers > 0 && delivered > 0 ? `${formatCount(delivered)} ${delivered === 1 ? 'version' : 'versions'} delivered` : undefined} />
    </dl>
  )
}
