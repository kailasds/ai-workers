import { Fragment, useState } from 'react'
import { Link } from 'react-router'
import {
  Bot,
  BrainCircuit,
  CalendarClock,
  CalendarX,
  ChevronDown,
  CirclePause,
  CircleDollarSign,
  Coins,
  FileCode2,
  Gauge,
  Layers,
  ListChecks,
  Play,
  Scale,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Sprout,
  Timer,
  type LucideIcon,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardHeader, CardTitle } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { CopyValue } from '@/components/platform/copy-value'
import { Fact, FactList } from '@/components/platform/fact-list'
import { type Hue } from '@/components/platform/hue'
import { IconTile } from '@/components/platform/icon-tile'
import { InfoTip } from '@/components/platform/info-tip'
import { KpiCard } from '@/components/platform/kpi-card'
import { ListPager, useListPage } from '@/components/platform/list-pager'
import { Pager } from '@/components/platform/pager'
import { ROW_PAGE } from '@/lib/list-sizes'
import { EmptyState } from '@/components/platform/states'
import { StatusBadge } from '@/components/platform/status-badge'
import { Timestamp } from '@/components/platform/timestamp'
import { formatCount, formatRunName, formatUsd } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { MemoryItem, WorkerOperations, WorkerWorkspace } from '@/lib/types/worker'

// Panels fed by the Worker operations read (worker-operations-v1). Each renders nothing when the
// console holds no report for the Worker, so the tabs fall back to what the portfolio says.

/** A figure on the Worker page: the shared KPI card. */
function Tile(props: { icon: LucideIcon; hue: Hue; label: string; value: React.ReactNode; caption?: React.ReactNode }) {
  return <KpiCard {...props} />
}

/** Runtimes tab, top: the monthly spending limit every run is capped against. */
export function SpendingLimitCard({ ops }: { ops: WorkerOperations }) {
  const s = ops.spending_limit
  if (!s) return null
  return (
    <Card className="gap-4 p-5">
      <div className="flex items-center gap-3">
        <IconTile icon={CircleDollarSign} size="sm" />
        <h2 className="flex min-w-0 flex-1 items-center gap-1.5 text-section">Spending limit<InfoTip label="About the spending limit">{s.applies}. Earlier learning across the platform, not attributed to a Worker: {formatUsd(s.unattributed_learning_usd)} ({s.unattributed_note}).</InfoTip></h2>
        <Button variant="outline" size="sm">Change</Button>
      </div>
      <dl className="grid gap-3 sm:grid-cols-3">
        <Tile icon={CircleDollarSign} hue="blue" label="Per month" value={formatUsd(s.per_month_usd)} caption={s.source} />
        <Tile icon={Coins} hue="amber" label="This month" value={s.spent_this_month_usd_at_least > 0 ? `≥ ${formatUsd(s.spent_this_month_usd_at_least)}` : <span className="text-body text-muted-foreground">Not measured</span>} caption={`Each run capped at ${formatUsd(s.per_run_cap_usd)}`} />
        <Tile icon={Sparkles} hue="violet" label="Learning this month" value={s.learning_this_month_usd > 0 ? formatUsd(s.learning_this_month_usd) : <span className="text-body text-muted-foreground">Not measured</span>} />
      </dl>
      {/* Who set it is a fact, not a figure: one line, not a stat-sized name. */}
      <p className="flex items-center gap-2 text-meta text-muted-foreground">
        <CalendarClock className="size-4" aria-hidden="true" />
        Set by <span className="max-w-64 truncate text-foreground" title={s.set_by}>{s.set_by}</span> · since <Timestamp iso={s.since} />
      </p>
    </Card>
  )
}

/** Runtimes tab: the agents deployed in the selected runtime, one per pipeline stage. */
export function DeploymentCard({ ops }: { ops: WorkerOperations }) {
  const d = ops.deployment
  const pg = useListPage(d?.stages ?? [], ROW_PAGE)
  if (!d) return null
  return (
    <Card className="gap-0 py-0 [--card-spacing:--spacing(5)]">
      <CardHeader className="border-b py-5">
        <div className="flex items-center gap-3">
          <IconTile icon={Bot} size="sm" />
          <CardTitle>Selected deployment</CardTitle>
        </div>
        <CardAction className="text-meta text-muted-foreground tabular-nums">{formatCount(d.stages.length)} agents</CardAction>
      </CardHeader>
      <div className="px-5 py-4">
        <FactList>
          <Fact label="Runtime ID"><CopyValue value={d.runtime_id} label="runtime ID" /></Fact>
          <Fact label="Restarts">{formatCount(d.restarts)}</Fact>
          <Fact label="Stopped reason">{d.stopped_reason ?? <span className="text-muted-foreground">Not stopped</span>}</Fact>
        </FactList>
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="pl-5">Stage</TableHead>
            <TableHead>Agent</TableHead>
            <TableHead className="text-right">Version at deploy</TableHead>
            <TableHead className="pr-5">Model deployment</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {pg.visible.map((s) => (
            <TableRow key={s.agent}>
              <TableCell className="pl-5">
                <span className="flex items-center gap-2"><Layers className="size-4 text-muted-foreground" aria-hidden="true" />{s.stage}</span>
              </TableCell>
              <TableCell className="max-w-0 truncate font-mono text-meta" title={s.agent}>{s.agent}</TableCell>
              <TableCell className="text-right tabular-nums">{s.version}</TableCell>
              <TableCell className="pr-5">{s.model}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <ListPager p={pg} label="agents" />
    </Card>
  )
}

/** Runtimes tab: sample inputs the selected runtime can run, each with its own Run button. */
export function SamplesCard({ ops, running = true }: { ops: WorkerOperations; running?: boolean }) {
  const pg = useListPage(ops.samples, ROW_PAGE)
  if (ops.samples.length === 0) return null
  return (
    <Card className="gap-0 py-0 [--card-spacing:--spacing(5)]">
      <CardHeader className="border-b py-5">
        <div className="flex items-center gap-3">
          <IconTile icon={Play} size="sm" />
          <CardTitle>Run sample</CardTitle>
        </div>
        <CardAction>{running ? <StatusBadge tone="success">Runtime running</StatusBadge> : <StatusBadge tone="neutral" icon={CirclePause}>Needs a running runtime</StatusBadge>}</CardAction>
      </CardHeader>
      <ul className="divide-y">
        {pg.visible.map((s) => (
          <li key={s.key} className="flex flex-col gap-3 px-5 py-4 md:flex-row md:items-center">
            <IconTile icon={FileCode2} size="sm" tone="neutral" />
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 text-item">{s.title}<InfoTip label={`About ${s.title}`}>{s.summary}</InfoTip></p>
              <p className="text-meta text-muted-foreground">{s.conversion} · {s.size_kb} KB</p>
            </div>
            <Button variant="outline" size="sm" disabled={!running} title={running ? undefined : 'Start or resume a runtime first'}><Play aria-hidden="true" />Run sample</Button>
          </li>
        ))}
      </ul>
      <ListPager p={pg} label="samples" />
    </Card>
  )
}

/** Runs tab, top: cost and tokens per run, and how many runs carry a price. */
export function RunEconomics({ ops }: { ops: WorkerOperations }) {
  const e = ops.run_economics
  return (
    <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <Tile icon={CircleDollarSign} hue="blue" label="Cost per run" value={e.cost_per_run_usd === null ? '–' : formatUsd(e.cost_per_run_usd)} />
      <Tile icon={Coins} hue="violet" label="Tokens per run" value={e.tokens_per_run === null ? '–' : formatCount(e.tokens_per_run)} />
      <Tile icon={Gauge} hue="teal" label="Per DoD-met run" value={e.per_dod_met_run_usd === null ? 'Not measured' : formatUsd(e.per_dod_met_run_usd)} />
      <Tile icon={ListChecks} hue="amber" label="Runs priced" value={`${formatCount(e.priced_runs)} of ${formatCount(e.completed_runs)}`} />
    </dl>
  )
}

const VERDICT: Record<MemoryItem['verdict'], { label: string; tone: 'success' | 'danger' | 'neutral' }> = {
  MET: { label: 'Met its bar', tone: 'success' },
  MISSED: { label: 'Missed its bar', tone: 'danger' },
  AWAITING: { label: 'Awaiting evidence', tone: 'neutral' },
}
const MEMORY_PAGE = ROW_PAGE

/** Brain activity tab: recorded knowledge by kind, then each memory record and the run it came from. */
/** "0.57", "85%", ">= 0.8", "true" → a comparable number (percent as a ratio). */
function asNumber(v: string, ratio: boolean) {
  const t = v.replace('>=', '').trim()
  if (t === 'true') return 1
  if (t === 'false') return 0
  const n = Number.parseFloat(t)
  if (Number.isNaN(n)) return null
  return t.endsWith('%') || (ratio && n > 1) ? n / 100 : n
}

/**
 * The row's own headline. The backend gives every record of a kind the same template sentence,
 * so the row says what differs: which checks the run missed, or that all passed.
 */
function memoryHeadline(i: MemoryItem) {
  if (!i.criteria || i.criteria.length === 0) {
    // No per-check results: keep what follows the template's "A run converting X …" opening.
    const after = i.text.split(': ')[1]
    if (after) return `Missed ${after.replace(/\.$/, '')}`
    const m = i.text.match(/^A run (?:converting .+? )?((?:did not meet|met|could not be judged).*)$/)
    return m ? m[1].charAt(0).toUpperCase() + m[1].slice(1) : i.text
  }
  const missed = i.criteria.filter((c) => {
    const target = asNumber(c.target, false)
    const measured = asNumber(c.measured, c.target.trim().endsWith('%'))
    return target !== null && measured !== null && measured < target
  })
  if (missed.length === 0) return i.verdict === 'MET' ? `All ${i.criteria.length} checks passed` : i.text
  return `Missed ${missed[0].label}${missed.length > 1 ? ` and ${missed.length - 1} more` : ''}`
}

export function MemoryRecordsCard({ ops }: { ops: WorkerOperations }) {
  const m = ops.memory
  const [kind, setKind] = useState<string>('all')
  const [contradictions, setContradictions] = useState(false)
  const [open, setOpen] = useState<string | null>(m.items.find((i) => i.criteria)?.id ?? null)
  const [page, setPage] = useState(1)
  const rows = m.items.filter((i) => (kind === 'all' || i.kind === kind) && (!contradictions || i.contradiction))
  const visible = rows.slice((page - 1) * MEMORY_PAGE, page * MEMORY_PAGE)
  const kinds: { key: 'episodic' | 'semantic' | 'procedural'; label: string; hint: string; icon: LucideIcon }[] = [
    { key: 'episodic', label: 'Episodic', hint: 'Something that happened on one run', icon: CalendarClock },
    { key: 'semantic', label: 'Semantic', hint: 'A fact it now holds about the domain', icon: Layers },
    { key: 'procedural', label: 'Procedural', hint: 'A way of doing something, learned by doing it', icon: Sparkles },
  ]
  return (
    <Card className="gap-0 py-0 [--card-spacing:--spacing(5)]">
      <CardHeader className="border-b py-5">
        <div className="flex items-center gap-3">
          <IconTile icon={BrainCircuit} size="sm" />
          <CardTitle>Memory records</CardTitle>
        </div>
        <CardAction className="text-meta text-muted-foreground tabular-nums">{formatCount(m.items.length)} records</CardAction>
      </CardHeader>
      {/* Three counts read at a glance as chips; bars for 18 against 0 said nothing more. */}
      <div className="flex flex-wrap items-center gap-2 border-b px-5 py-4">
        {kinds.map((k) => {
          const n = m.kinds[k.key]
          return (
            <span key={k.key} title={k.hint} className="inline-flex h-8 items-center gap-2 rounded-full bg-muted px-3 text-body">
              <k.icon className="size-4 text-muted-foreground" aria-hidden="true" />
              {k.label}
              {n === null ? <span className="text-meta text-muted-foreground">not kept</span> : <span className="font-medium tabular-nums">{formatCount(n)}</span>}
            </span>
          )
        })}
        <span className="ml-auto flex items-center gap-1 text-meta text-muted-foreground tabular-nums">
          {formatCount(m.missed_bar)} from runs that missed · {formatCount(m.awaiting_evidence)} awaiting evidence
          <InfoTip>Procedural memory is kept only when the Worker's memory policy allows it.</InfoTip>
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-4 border-b px-5 py-3">
        <Select value={kind} onValueChange={(v) => { setKind(v); setPage(1) }}>
          <SelectTrigger size="sm" className="w-40" aria-label="Type"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All types</SelectItem>
            <SelectItem value="episodic">Episodic</SelectItem>
            <SelectItem value="semantic">Semantic</SelectItem>
            <SelectItem value="procedural">Procedural</SelectItem>
          </SelectContent>
        </Select>
        <div className="flex items-center gap-2">
          <Checkbox id="contradictions" checked={contradictions} onCheckedChange={(c) => { setContradictions(c === true); setPage(1) }} />
          <Label htmlFor="contradictions" className="text-body font-normal">Contradictions only</Label>
        </div>
      </div>
      {rows.length === 0 ? (
        <EmptyState className="m-5" icon={BrainCircuit} title="No matching records" />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-5">What the run showed</TableHead>
              <TableHead>From the run</TableHead>
              <TableHead>Verdict</TableHead>
              <TableHead className="w-10 pr-5"><span className="sr-only">Evidence</span></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {visible.map((i) => {
              const expanded = open === i.id
              return (
                <Fragment key={i.id}>
                  <TableRow className="cursor-pointer" onClick={() => setOpen(expanded ? null : i.id)}>
                    <TableCell className="max-w-0 pl-5">
                      <span className="flex items-center gap-2">
                        <CalendarClock className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                        <span className="truncate" title={i.text}>{memoryHeadline(i)}</span>
                      </span>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <Link to={`?view=runs&run=${i.run_ref}`} onClick={(e) => e.stopPropagation()} className="text-primary-strong underline-offset-4 hover:underline">{formatRunName(i.run_at)}</Link>
                    </TableCell>
                    <TableCell><StatusBadge tone={VERDICT[i.verdict].tone} icon={null}>{VERDICT[i.verdict].label}</StatusBadge></TableCell>
                    <TableCell className="pr-5">
                      <Button variant="ghost" size="icon-sm" aria-expanded={expanded} aria-label={expanded ? 'Hide evidence' : 'Show evidence'}>
                        <ChevronDown className={cn('transition-transform', expanded && 'rotate-180')} aria-hidden="true" />
                      </Button>
                    </TableCell>
                  </TableRow>
                  {expanded && (
                    <TableRow className="bg-muted/40 hover:bg-muted/40">
                      <TableCell colSpan={4} className="px-5 py-4 whitespace-normal">
                        <p className="mb-3 text-body">{i.text}</p>
                        {i.criteria ? (
                          <dl className="grid gap-x-6 gap-y-2 sm:grid-cols-2">
                            {i.criteria.map((c) => (
                              <div key={c.label} className="flex items-baseline justify-between gap-3 border-b pb-2">
                                <dt className="min-w-0 text-meta">{c.label}{c.gating && <span className="text-muted-foreground"> · gating</span>}</dt>
                                <dd className="shrink-0 text-meta tabular-nums"><span className="text-foreground">{c.measured}</span> <span className="text-muted-foreground">/ {c.target}</span></dd>
                              </div>
                            ))}
                          </dl>
                        ) : (
                          <p className="text-meta text-muted-foreground">Per-criterion results were not kept with this record.</p>
                        )}
                        <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-meta text-muted-foreground">
                          <span className="flex items-center gap-1.5">Run ID <CopyValue value={i.run_ref} label="run ID" /></span>
                          <span>Recall weight {i.recall_weight.toFixed(2)}</span>
                          {i.scope && <span>{i.scope}</span>}
                          <span>Kept <Timestamp iso={i.kept_at} /></span>
                        </p>
                      </TableCell>
                    </TableRow>
                  )}
                </Fragment>
              )
            })}
          </TableBody>
        </Table>
      )}
      {rows.length > MEMORY_PAGE && (
        <div className="border-t px-5 py-3">
          <Pager page={page} pageSize={MEMORY_PAGE} total={rows.length} onPage={setPage} order="time" label="memory records" />
        </div>
      )}
    </Card>
  )
}

/** Brain activity tab: what the Worker's own memory engine says, or why it could not be asked. */
export function MemoryEngineCard({ ops }: { ops: WorkerOperations }) {
  const m = ops.memory
  return (
    <Card className="gap-4 p-5">
      <div className="flex items-center gap-3">
        <IconTile icon={BrainCircuit} size="sm" />
        <h2 className="flex items-center gap-1.5 text-section">Memory engine<InfoTip label="About the memory engine">{m.note}</InfoTip></h2>
      </div>
      <FactList>
        <Fact label="Engine">{m.engine ?? <span className="text-muted-foreground">None</span>}</Fact>
        <Fact label="Status">{m.status}</Fact>
        <Fact label="Storage">{m.storage}</Fact>
        {m.unknown.length > 0 && <Fact label="Not reported">{m.unknown.join(' · ')}</Fact>}
      </FactList>
    </Card>
  )
}

/** Learning tab: the four learning counts, then where each kind of learning is read. */
export function LearningSummary({ ops, ws }: { ops: WorkerOperations; ws: WorkerWorkspace }) {
  const l = ops.learning
  const id = ws.worker.composition_id
  const rows: { label: string; icon: LucideIcon; to: string }[] = [
    { label: 'Lessons', icon: ListChecks, to: `/learning/workers/${id}/lessons` },
    { label: 'Skills', icon: Sparkles, to: `/learning/workers/${id}/skills` },
    { label: 'Knowledge', icon: Layers, to: `/learning/workers/${id}/knowledge` },
    { label: 'Context', icon: FileCode2, to: `/learning/workers/${id}/context` },
    { label: 'Rules', icon: Scale, to: `/learning/workers/${id}/rules` },
    { label: 'Model choices', icon: Bot, to: `/learning/workers/${id}/model-choices` },
  ]
  return (
    <div className="flex flex-col gap-5">
      {l.learned + l.approved + l.gathering + l.waiting === 0 ? (
        // Four zero cards say less than one line saying why there is nothing yet.
        <div role="status" className="flex items-center gap-3 rounded-xl border bg-card px-5 py-4">
          <IconTile icon={Sprout} size="sm" tone="warning" />
          <p className="min-w-0 flex-1 text-body">
            Nothing learned yet. {ops.kpis.dod_met === 0 ? `None of its ${formatCount(ops.kpis.completed_runs)} completed runs met the Definition of Done, and learning starts from runs that do.` : 'Its runs have not yet agreed on anything worth keeping.'}
          </p>
          <InfoTip>A learning item is proposed once enough runs that met their Definition of Done agree on it. Sentinel then reviews it before it is approved.</InfoTip>
        </div>
      ) : (
      <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Tile icon={Sparkles} hue="violet" label="Learned" value={formatCount(l.learned)} />
        <Tile icon={ShieldCheck} hue="teal" label="Approved" value={formatCount(l.approved)} />
        <Tile icon={Layers} hue="blue" label="Gathering" value={formatCount(l.gathering)} />
        <Tile icon={Timer} hue="amber" label="Waiting for Sentinel" value={formatCount(l.waiting)} />
      </dl>
      )}
      <Card className="gap-0 py-0 [--card-spacing:--spacing(5)]">
        <CardHeader className="border-b py-5">
          <div className="flex items-center gap-3">
            <IconTile icon={BrainCircuit} size="sm" />
            <CardTitle>Learning for this Worker</CardTitle>
          </div>
          <CardAction>
            <Button asChild variant="outline" size="sm"><Link to={`/learning/workers/${id}`}>Open in Brain</Link></Button>
          </CardAction>
        </CardHeader>
        <ul className="divide-y">
          {rows.map((r) => (
            <li key={r.label}>
              <Link to={r.to} className="flex items-center gap-3 px-5 py-3 text-body outline-none hover:bg-muted/50 focus-visible:bg-muted/50">
                <r.icon className="size-4 text-muted-foreground" aria-hidden="true" />
                <span className="flex-1">{r.label}</span>
                <ChevronDown className="size-4 -rotate-90 text-muted-foreground" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  )
}

/** Sentinel tab: what the Worker Sentinel reports, its autonomy ladder and what it was composed with. */
export function SentinelReport({ ops }: { ops: WorkerOperations }) {
  const s = ops.sentinel
  const a = s.autonomy
  const c = s.composed
  return (
    <div className="flex flex-col gap-5">
      <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Tile icon={ShieldCheck} hue="violet" label="Mode in force" value={s.mode_in_force ?? 'Not reported'} />
        <Tile icon={Scale} hue="blue" label="Decisions this week" value={formatCount(s.decisions_this_week)} caption={`${s.waiting_for_person} waiting`} />
        <Tile icon={CalendarClock} hue="teal" label="Last decision" value={s.last_decision ?? 'None'} />
        <Tile icon={FileCode2} hue="amber" label="Policy" value={`Rev. ${s.policy_revision}`} />
      </dl>

      <Card className="gap-0 py-0 [--card-spacing:--spacing(5)]">
        <CardHeader className="border-b py-5">
          <div className="flex items-center gap-3">
            <IconTile icon={Gauge} size="sm" />
            <CardTitle className="flex items-center gap-1.5">Autonomy<InfoTip label="About autonomy">{a.note}</InfoTip></CardTitle>
          </div>
          <CardAction className="flex items-center gap-2">
            <StatusBadge tone="neutral">{a.state === 'applied' ? 'Applied' : 'Recorded, not applied'}</StatusBadge>
          </CardAction>
        </CardHeader>
        <p className="border-b px-5 py-3 text-meta text-muted-foreground">Last synced <Timestamp iso={a.last_synced} /></p>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-5">Ladder</TableHead>
              <TableHead>Start</TableHead>
              <TableHead>Now</TableHead>
              <TableHead>Ceiling</TableHead>
              <TableHead className="pr-5">Next move</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {a.ladder.map((l) => (
              <TableRow key={l.ladder}>
                <TableCell className="pl-5 font-medium">{l.ladder}</TableCell>
                <TableCell>{l.start}</TableCell>
                <TableCell>{l.now}</TableCell>
                <TableCell>{l.ceiling}</TableCell>
                <TableCell className="max-w-0 pr-5"><span className="block truncate" title={l.next}>{l.next}</span></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <div className="grid gap-4 border-t px-5 py-4 sm:grid-cols-2">
          <p className="text-meta text-muted-foreground"><span className="text-foreground">Decisions:</span> {a.decisions.length === 0 ? 'None' : a.decisions.length}</p>
          <p className="text-meta text-muted-foreground"><span className="text-foreground">Promotions:</span> {a.promotions.length === 0 ? 'None.' : a.promotions.length}</p>
        </div>
      </Card>

      <Card className="gap-4 p-5">
        <div className="flex items-center gap-3">
          <IconTile icon={ShieldAlert} size="sm" tone="info" />
          <h2 className="flex min-w-0 flex-1 items-center gap-1.5 text-section">Oversight in force<InfoTip label="About model choices">{s.oversight.model_choices}</InfoTip></h2>
          <span className="text-meta text-muted-foreground">{s.oversight.runtime}</span>
        </div>
        <p className="rounded-block bg-info/10 px-3 py-2.5 text-body text-info">{s.oversight.note}</p>
      </Card>

      <Card className="gap-4 p-5">
        <div className="flex items-center gap-3">
          <IconTile icon={ShieldCheck} size="sm" />
          <h2 className="flex min-w-0 flex-1 items-center gap-1.5 text-section">Composed in the Package<InfoTip label="Source">{c.source}</InfoTip></h2>
          <Button asChild variant="outline" size="sm"><Link to={`/compose/guided/${ops.composition_id}?mode=review`}>Change in Compose</Link></Button>
        </div>
        <div className="grid gap-5 lg:grid-cols-3">
          <section className="flex flex-col gap-2">
            <h3 className="text-overline text-muted-foreground">What it watches</h3>
            <ul className="flex list-disc flex-col gap-1 pl-5 text-body">{c.detectors.map((d) => <li key={d}>{d}</li>)}</ul>
            <p className="text-meta text-muted-foreground">Tells {c.notifies.join(', ')}</p>
          </section>
          <section className="flex flex-col gap-2">
            <h3 className="flex items-center gap-1.5 text-overline text-muted-foreground">When something new contradicts it<InfoTip label="How long it holds both">{c.contradiction_holds}</InfoTip></h3>
            <p className="text-body">{c.contradiction_does}</p>
          </section>
          <section className="flex flex-col gap-2">
            <h3 className="flex items-center gap-1.5 text-overline text-muted-foreground">What it may never do<InfoTip label="What never changes">Never changes: {c.never_changes.join(', ')}</InfoTip></h3>
            <ul className="flex list-disc flex-col gap-1 pl-5 text-body">{c.prohibited.map((d) => <li key={d}>{d}</li>)}</ul>
          </section>
        </div>
      </Card>
    </div>
  )
}

/** Meetings tab: calls the Worker joined or was invited to. */
export function MeetingsTab({ ops }: { ops: WorkerOperations | null }) {
  const meetings = ops?.meetings ?? []
  const pg = useListPage(meetings, ROW_PAGE)
  return (
    <Card className="gap-0 py-0 [--card-spacing:--spacing(5)]">
      <CardHeader className="border-b py-5">
        <div className="flex items-center gap-3">
          <IconTile icon={CalendarClock} size="sm" />
          <CardTitle>Meetings</CardTitle>
        </div>
      </CardHeader>
      {meetings.length === 0 ? (
        <EmptyState className="m-5" icon={CalendarX} title="No meetings yet" />
      ) : (
        <ul className="divide-y">
          {pg.visible.map((m) => (
            <li key={m.id} className="flex items-center gap-3 px-5 py-3">
              <CalendarClock className="size-4 text-muted-foreground" aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate text-body">{m.title}</span>
              <span className="text-meta text-muted-foreground"><Timestamp iso={m.at} /> · {m.channel}</span>
            </li>
          ))}
        </ul>
      )}
      <ListPager p={pg} label="meetings" />
    </Card>
  )
}

