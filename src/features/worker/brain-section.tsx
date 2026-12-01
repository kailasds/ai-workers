import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import {
  ArrowRight,
  Bot,
  BrainCircuit,
  ChevronRight,
  CircleCheck,
  Database,
  FileCode2,
  GitPullRequestArrow,
  Layers,
  Lightbulb,
  ListChecks,
  Play,
  RefreshCw,
  Scale,
  ShieldCheck,
  Sparkles,
  TriangleAlert,
  type LucideIcon,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { DetailSheet } from '@/components/platform/detail-sheet'
import { Fact, FactList } from '@/components/platform/fact-list'
import { HueTile, type Hue } from '@/components/platform/hue'
import { InfoTip } from '@/components/platform/info-tip'
import { ListPager, useListPage } from '@/components/platform/list-pager'
import { Panel } from '@/components/platform/panel'
import { StatusBadge } from '@/components/platform/status-badge'
import { TabBar } from '@/components/platform/tab-bar'
import { Timestamp } from '@/components/platform/timestamp'
import { useResource } from '@/hooks/use-resource'
import { getLearningSummary, type LearnedItem, type Lesson, type PipelineStage, type SkillPipeline, type WorkerLearningDetail } from '@/lib/api/learning'
import { formatCount, formatDay } from '@/lib/format'
import { ROW_PAGE } from '@/lib/list-sizes'
import { cn } from '@/lib/utils'
import type { WorkerOperations, WorkerWorkspace } from '@/lib/types/worker'
import { ItemSheet } from '../learning/learning-so-far'
import { countStates, LearningFlow } from '../learning/learning-flow'
import { detailFromItems } from '../learning/detail-from-items'
import { MemoryRecordsCard } from './operations'

type Tone = 'success' | 'warning' | 'danger' | 'info' | 'neutral'

/**
 * This Worker's learning: its record from the learning summary when there is one, otherwise built
 * from its learning items. Null while loading, or when the Worker has learned nothing at all.
 */
export function useLearningDetail(id: string): WorkerLearningDetail | null {
  const summary = useResource('learning-summary', (signal) => getLearningSummary({ signal }))
  const derived = useMemo(() => detailFromItems(id), [id])
  if (!summary.data && !summary.error) return null
  return summary.data?.details[id] ?? derived
}

// ── Skill pipeline ──────────────────────────────────────────────────────────

const STAGES: { key: PipelineStage; label: string; about: string }[] = [
  { key: 'noticed', label: 'Noticed', about: 'A run showed something worth turning into a Skill.' },
  { key: 'due', label: 'Due', about: 'Enough runs agreed that a draft is due.' },
  { key: 'drafted', label: 'Drafted', about: 'The Learner wrote a draft of the Skill.' },
  { key: 'checked', label: 'Checked', about: 'The draft passed the Learner’s own checks.' },
  { key: 'handed', label: 'Handed over', about: 'The draft was handed to the Worker to try.' },
  { key: 'sentinel', label: 'Sentinel', about: 'Sentinel decides whether the Worker may use it.' },
  { key: 'in_use', label: 'In use', about: 'The Worker uses the Skill in its runs.' },
]

const PIPE_STATE: Record<SkillPipeline['state'], { tone: Tone; label: string }> = {
  gathering: { tone: 'neutral', label: 'Gathering runs' },
  drafting: { tone: 'info', label: 'Drafting' },
  stopped: { tone: 'warning', label: 'Stuck' },
  waiting: { tone: 'warning', label: 'Waiting for Sentinel' },
  declined: { tone: 'danger', label: 'Not approved' },
  in_use: { tone: 'success', label: 'In use' },
}

// What needs a person first, then what is moving, then what is settled.
const PIPE_ORDER: SkillPipeline['state'][] = ['waiting', 'stopped', 'drafting', 'gathering', 'declined', 'in_use']

const pipeName = (p: SkillPipeline) => `${p.skill}${p.version ? ` v${p.version}` : ''}`

/** Seven dots on one line: filled up to the stage reached, the current one ringed, a failed end red. */
function MiniStepper({ p }: { p: SkillPipeline }) {
  const at = STAGES.findIndex((s) => s.key === p.stage)
  return (
    <span aria-label={`At ${STAGES[at].label}, stage ${at + 1} of ${STAGES.length}`} role="img" className="flex w-36 shrink-0 items-center">
      {STAGES.map((s, i) => {
        const failed = i === at && p.state === 'declined'
        const current = i === at && !failed && p.state !== 'in_use'
        const done = i < at || (i === at && p.state === 'in_use')
        return (
          <span key={s.key} className="flex flex-1 items-center last:flex-none">
            <span
              className={cn(
                'size-2.5 shrink-0 rounded-full border-[1.5px]',
                failed ? 'border-destructive bg-destructive' : done ? 'border-primary bg-primary' : current ? 'border-primary bg-card ring-3 ring-primary/20' : 'border-border bg-card',
              )}
            />
            {i < STAGES.length - 1 && <span className={cn('h-px flex-1', i < at ? 'bg-primary' : 'bg-border')} />}
          </span>
        )
      })}
    </span>
  )
}

/** The full path for one Skill: every stage with when it was reached, and why it sits where it is. */
function PipelineSheet({ p, onClose }: { p: SkillPipeline | null; onClose: () => void }) {
  const at = p ? STAGES.findIndex((s) => s.key === p.stage) : -1
  return (
    <DetailSheet mode="panel" open={p !== null} onClose={onClose} title={p ? pipeName(p) : ''} description="Skill in progress">
      {p && (
        <div className="flex flex-col gap-5 p-5">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge tone={PIPE_STATE[p.state].tone}>{PIPE_STATE[p.state].label}</StatusBadge>
            {p.attempts > 1 && <span className="text-meta text-muted-foreground">{p.attempts} attempts</span>}
          </div>
          <p className="text-body">{p.reason}</p>
          <ol className="flex flex-col">
            {STAGES.map((s, i) => {
              const step = p.steps.find((x) => x.stage === s.key)
              const failed = i === at && p.state === 'declined'
              const reached = i < at || (i === at && (p.state === 'in_use' || failed))
              const current = i === at && !failed && p.state !== 'in_use'
              const Icon = failed ? TriangleAlert : reached ? CircleCheck : current ? ArrowRight : null
              return (
                <li key={s.key} className="flex gap-3">
                  <span className="flex flex-col items-center">
                    <span className={cn('grid size-6 shrink-0 place-items-center rounded-full border', failed ? 'border-destructive bg-destructive/10 text-destructive' : reached ? 'border-primary bg-primary text-primary-foreground' : current ? 'border-primary text-primary' : 'border-border text-muted-foreground')}>
                      {Icon ? <Icon className="size-3.5" aria-hidden="true" /> : <span className="size-1.5 rounded-full bg-border" />}
                    </span>
                    {i < STAGES.length - 1 && <span className={cn('w-px flex-1', i < at ? 'bg-primary' : 'bg-border')} />}
                  </span>
                  <div className="min-w-0 flex-1 pb-4">
                    <p className="flex items-center gap-1.5 text-item">{s.label}<InfoTip label={`About ${s.label}`}>{s.about}</InfoTip></p>
                    <p className={cn('text-meta', failed ? 'text-destructive' : 'text-muted-foreground')}>
                      {failed ? 'Stopped here' : current ? 'Now' : step?.at && step.at !== 'unknown' ? formatDay(step.at) : reached ? 'Not reported' : 'Not reached'}
                    </p>
                  </div>
                </li>
              )
            })}
          </ol>
          <p className="text-meta text-muted-foreground">Last change <Timestamp iso={p.updated_at} /></p>
        </div>
      )}
    </DetailSheet>
  )
}

/** Skills on their way to being used: one row each, with a mini path and the reason it sits there. */
function SkillsInProgress({ pipeline }: { pipeline: SkillPipeline[] }) {
  const rows = [...pipeline].sort((a, b) => PIPE_ORDER.indexOf(a.state) - PIPE_ORDER.indexOf(b.state))
  const pg = useListPage(rows, ROW_PAGE)
  const [open, setOpen] = useState<SkillPipeline | null>(null)
  return (
    <Panel id="skills-in-progress" title="Skills in progress" icon={Sparkles} hue="violet" count={rows.length} flush aside={<InfoTip label="About Skills in progress">Each Skill moves through seven stages: noticed in runs, due, drafted, checked, handed to the Worker, decided by Sentinel, then in use. Open a row for every stage.</InfoTip>}>
      {rows.length === 0 ? (
        <p className="flex items-center gap-2 px-5 py-4 text-body text-muted-foreground"><Sparkles className="size-4" aria-hidden="true" />No Skill is being learned right now.</p>
      ) : (
        <ul className="divide-y">
          {pg.visible.map((p) => (
            <li key={p.id}>
              <button type="button" onClick={() => setOpen(p)} className="flex w-full items-center gap-4 px-5 py-3 text-left outline-none hover:bg-muted/50 focus-visible:bg-muted/50">
                <Sparkles className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-item">{pipeName(p)}</span>
                  <span className="block truncate text-meta text-muted-foreground">{p.reason}{p.attempts > 1 ? ` · ${p.attempts} attempts` : ''}</span>
                </span>
                <span className="hidden md:block"><MiniStepper p={p} /></span>
                <StatusBadge tone={PIPE_STATE[p.state].tone} className="shrink-0 justify-center md:w-40">{PIPE_STATE[p.state].label}</StatusBadge>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <ListPager p={pg} label="Skills in progress" />
      <PipelineSheet p={open} onClose={() => setOpen(null)} />
    </Panel>
  )
}

// ── What it learned ─────────────────────────────────────────────────────────

const ITEM_STATE: Record<LearnedItem['state'], { tone: Tone; label: string }> = {
  approved: { tone: 'success', label: 'Approved' },
  waiting: { tone: 'warning', label: 'Waiting for Sentinel' },
  gathering: { tone: 'neutral', label: 'Gathering evidence' },
}

const LESSON_STATE: Record<Lesson['state'], { tone: Tone; label: string }> = {
  open: { tone: 'info', label: 'Open' },
  resolved: { tone: 'success', label: 'Resolved' },
  dismissed: { tone: 'neutral', label: 'Dismissed' },
}

/** The same lesson from many runs reads as one row with its run count, not N identical rows. */
interface LessonGroup { key: string; title: string; will_do: string; runs: number; latest: string; best: string; state: Lesson['state'] }

function groupLessons(lessons: Lesson[]): LessonGroup[] {
  const by = new Map<string, Lesson[]>()
  for (const l of lessons) by.set(`${l.title}|${l.state}`, [...(by.get(`${l.title}|${l.state}`) ?? []), l])
  return [...by.entries()]
    .map(([key, ls]) => {
      const best = ls.reduce((a, b) => (b.criteria_met > a.criteria_met ? b : a))
      return { key, title: ls[0].title, will_do: ls[0].will_do, runs: ls.length, latest: ls.map((l) => l.learned_at).sort().at(-1)!, best: `${best.criteria_met} of ${best.criteria_total}`, state: ls[0].state }
    })
    .sort((a, b) => Number(a.state !== 'open') - Number(b.state !== 'open') || b.latest.localeCompare(a.latest))
}

const runsLabel = (n: number | null) => (n === null ? 'Supplied' : `${formatCount(n)} ${n === 1 ? 'run' : 'runs'}`)

function Rows<T>({ rows, label, render, empty }: { rows: T[]; label: string; render: (r: T) => React.ReactNode; empty: string }) {
  const pg = useListPage(rows, ROW_PAGE)
  if (rows.length === 0) return <p className="px-5 py-4 text-body text-muted-foreground">{empty}</p>
  return (
    <>
      <ul className="divide-y">{pg.visible.map(render)}</ul>
      <ListPager p={pg} label={label} />
    </>
  )
}

type LearnedTab = 'lessons' | 'knowledge' | 'models' | 'changes'

/** Everything the Worker drew from its runs, one kind per tab, a status on every row. */
function Learned({ detail }: { detail: WorkerLearningDetail }) {
  const [picked, setTab] = useState<LearnedTab | null>(null)
  const [item, setItem] = useState<LearnedItem | null>(null)
  const lessons = groupLessons(detail.lessons)
  const knowledge = detail.items.filter((i) => i.kind === 'fact' || i.kind === 'technique' || i.kind === 'pattern' || i.kind === 'experience')
  const models = detail.items.filter((i) => i.kind === 'model_choice')
  const changeMap = new Map<string, { skill: string; section: string; change: string; runs: number; copies: number; at: string }>()
  for (const c of detail.skill_changes.rows) {
    const k = `${c.skill}|${c.section}|${c.change}`
    const prev = changeMap.get(k)
    changeMap.set(k, prev ? { ...prev, copies: prev.copies + 1 } : { skill: c.skill, section: c.section, change: c.change, runs: c.runs, copies: 1, at: c.recorded_at })
  }
  const changes = [...changeMap.values()]
  // Only kinds this Worker has learned get a tab; the first one opens.
  const tabs = [
    { value: 'lessons', label: 'Lessons', icon: ListChecks, count: lessons.length },
    { value: 'knowledge', label: 'Knowledge', icon: Layers, count: knowledge.length },
    { value: 'models', label: 'Model choices', icon: Bot, count: models.length },
    { value: 'changes', label: 'Skill changes', icon: GitPullRequestArrow, count: changes.length },
  ].filter((t) => t.count > 0)
  const tab: LearnedTab = picked && tabs.some((t) => t.value === picked) ? picked : ((tabs[0]?.value as LearnedTab | undefined) ?? 'knowledge')

  const itemRow = (icon: LucideIcon) => (i: LearnedItem) => {
    const Icon = icon
    return (
      <li key={i.id}>
        <button type="button" onClick={() => setItem(i)} className="flex h-12 w-full items-center gap-3 px-5 text-left outline-none hover:bg-muted/50 focus-visible:bg-muted/50">
          <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <span className="min-w-0 flex-1 truncate text-body" title={i.title}>{i.title}</span>
          <span className="hidden w-20 shrink-0 text-right text-meta text-muted-foreground tabular-nums sm:block">{runsLabel(i.source_runs)}</span>
          <StatusBadge tone={ITEM_STATE[i.state].tone} className="shrink-0 justify-center md:w-44">{ITEM_STATE[i.state].label}</StatusBadge>
          <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        </button>
      </li>
    )
  }

  return (
    <Panel id="learned" title="What it learned" icon={Lightbulb} hue="amber" flush>
      <TabBar
        label="What it learned"
        variant="sub"
        value={tab}
        onChange={(v) => setTab(v as LearnedTab)}
        items={tabs}
      />
      {tab === 'lessons' && (
        <Rows
          key="lessons"
          rows={lessons}
          label="Lessons"
          empty="No lessons yet."
          render={(l) => (
            <li key={l.key} className="flex h-12 items-center gap-3 px-5">
              <ListChecks className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <span className="flex min-w-0 flex-1 items-center gap-1.5">
                <span className="truncate text-body" title={l.title}>{l.title}</span>
                <InfoTip label="What the Worker does with this lesson">{l.will_do} Best run met {l.best} criteria; latest {formatDay(l.latest)}.</InfoTip>
              </span>
              <span className="hidden w-20 shrink-0 text-right text-meta text-muted-foreground tabular-nums sm:block">{runsLabel(l.runs)}</span>
              <StatusBadge tone={LESSON_STATE[l.state].tone} className="shrink-0 justify-center md:w-44">{LESSON_STATE[l.state].label}</StatusBadge>
              <span className="size-4 shrink-0" />
            </li>
          )}
        />
      )}
      {tab === 'knowledge' && <Rows key="knowledge" rows={knowledge} label="Knowledge" empty="Nothing learned as knowledge yet." render={itemRow(Layers)} />}
      {tab === 'models' && <Rows key="models" rows={models} label="Model choices" empty="No model choices learned yet." render={itemRow(Bot)} />}
      {tab === 'changes' && (
        <Rows
          key="changes"
          rows={changes}
          label="Skill changes"
          empty="No Skill changes proposed."
          render={(c) => (
            <li key={`${c.skill}|${c.section}|${c.change}`} className="flex h-12 items-center gap-3 px-5">
              <GitPullRequestArrow className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate text-body" title={`${c.skill} · ${c.section}`}>{c.skill} <span className="text-muted-foreground">· {c.section}</span></span>
              <span className="hidden w-20 shrink-0 text-right text-meta text-muted-foreground tabular-nums sm:block">{runsLabel(c.runs)}</span>
              <StatusBadge tone="warning" className="shrink-0 justify-center md:w-44">{c.change}{c.copies > 1 ? ` ×${c.copies}` : ''}</StatusBadge>
              <span className="size-4 shrink-0" />
            </li>
          )}
        />
      )}
      <ItemSheet item={item} onClose={() => setItem(null)} />
    </Panel>
  )
}

/** What it is learning: the Skills on their way, then everything learned so far, then its memory. */
export function LearningView({ workerId, detail, ops }: { workerId: string; detail: WorkerLearningDetail; ops: WorkerOperations | null }) {
  const navigate = useNavigate()
  const board = (focus?: string) => navigate(`/learning/workers/${workerId}${focus ? `?focus=${focus}` : ''}#learning-so-far`)
  return (
    <div className="flex flex-col gap-5">
      <Panel id="learning-flow" title="Learning status" icon={BrainCircuit} hue="teal" flush aside={<span className="flex items-center gap-3"><span className="hidden text-meta text-muted-foreground sm:inline">{formatCount(detail.items.length)} items from {formatCount(new Set(detail.items.flatMap((i) => i.runs.map((r) => r.at))).size || detail.graph.source_runs)} runs</span><Button variant="outline" size="sm" onClick={() => board()}>Open board<ArrowRight aria-hidden="true" /></Button></span>}>
        <LearningFlow counts={countStates(detail.items)} onSelect={board} />
      </Panel>
      <SkillsInProgress pipeline={detail.skill_pipeline ?? []} />
      <Learned detail={detail} />
      {ops && <MemoryRecordsCard ops={ops} />}
    </div>
  )
}

// ── Attention ───────────────────────────────────────────────────────────────

/** Above every Brain view: what waits on a person or has stopped moving. Nothing when all is well. */
export function BrainAttention({ detail, onReview }: { detail: WorkerLearningDetail | null; onReview: () => void }) {
  const pipeline = detail?.skill_pipeline ?? []
  const waiting = pipeline.filter((p) => p.state === 'waiting')
  const stuck = pipeline.filter((p) => p.state === 'stopped')
  if (waiting.length + stuck.length === 0) return null
  const parts = [
    waiting.length > 0 && `${waiting.length} Skill ${waiting.length === 1 ? 'change waits' : 'changes wait'} for Sentinel`,
    ...stuck.map((s) => `${s.skill} stopped ${s.attempts} ${s.attempts === 1 ? 'time' : 'times'} at ${STAGES.find((x) => x.key === s.stage)!.label}`),
  ].filter(Boolean)
  return (
    <div role="status" className="flex items-center gap-3 rounded-xl border border-warning/30 bg-warning/10 px-5 py-3 text-body text-warning">
      <TriangleAlert className="size-5 shrink-0" aria-hidden="true" />
      <span className="min-w-0 flex-1">{parts.join(' · ')}</span>
      <Button size="sm" variant="outline" className="bg-card" onClick={onReview}>Review</Button>
    </div>
  )
}

// ── How it learns ───────────────────────────────────────────────────────────

const DURABILITY: Record<string, string> = { EPHEMERAL: 'Temporary: cleared when the task restarts', UNKNOWN: 'Not reported' }

interface LoopStep { icon: LucideIcon; hue: Hue; label: string; value: string; caption: string; about: string }

/** How it learns: the loop from runs to Skills in use, with this Worker's figure at each step. */
export function HowItLearnsView({ ws, detail }: { ws: WorkerWorkspace; detail: WorkerLearningDetail | null }) {
  const w = ws.worker
  const id = w.composition_id
  const sentinel = detail?.sentinel ?? []
  const reported = sentinel.filter((s) => s.value !== null)
  const memories = w.learning.memories
  const steps: LoopStep[] = [
    { icon: Play, hue: 'blue', label: 'Runs', value: formatCount(ws.runs.length), caption: 'kept to learn from', about: 'Every finished run is kept. Only runs that met the Definition of Done count as evidence.' },
    { icon: Database, hue: 'cyan', label: 'Memory', value: w.brain.engine ?? 'None', caption: `${formatCount(memories)} records`, about: 'The memory engine stores what each run saw and did, so later runs can draw on it.' },
    { icon: ListChecks, hue: 'amber', label: 'Lessons', value: detail ? formatCount(detail.learned.lessons_open) : '—', caption: 'open', about: `A lesson becomes a learned item once ${detail?.skill_changes.observations_needed ?? 'enough'} certified runs agree on it.` },
    { icon: ShieldCheck, hue: 'violet', label: 'Sentinel', value: reported.length ? reported[0].value! : 'Not reported', caption: 'review mode', about: sentinel.length ? `${sentinel.map((s) => `${s.label}: ${s.value ?? 'not reported'}`).join('. ')}. ${sentinel[0].note}` : 'Sentinel decides whether a learned Skill or model choice may be used.' },
    { icon: CircleCheck, hue: 'teal', label: 'In use', value: detail ? formatCount(detail.learned.skills_in_use) : '—', caption: 'learned Skills', about: 'Learned Skills the Worker now uses in its runs.' },
  ]
  const links: { label: string; icon: LucideIcon; to: string }[] = [
    { label: 'Lessons', icon: ListChecks, to: `/learning/workers/${id}/lessons` },
    { label: 'Skills', icon: Sparkles, to: `/learning/workers/${id}/skills` },
    { label: 'Knowledge', icon: Layers, to: `/learning/workers/${id}/knowledge` },
    { label: 'Context', icon: FileCode2, to: `/learning/workers/${id}/context` },
    { label: 'Rules', icon: Scale, to: `/learning/workers/${id}/rules` },
    { label: 'Model choices', icon: Bot, to: `/learning/workers/${id}/model-choices` },
    { label: 'Skill changes', icon: GitPullRequestArrow, to: `/learning/workers/${id}/skill-changes` },
  ]
  return (
    <div className="flex flex-col gap-5">
      <Panel id="loop" title="The learning loop" icon={RefreshCw} hue="teal">
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {steps.map((s, i) => (
            <li key={s.label} className="relative flex flex-col items-start gap-3 rounded-block border bg-muted/30 p-4">
              <HueTile hue={s.hue} icon={s.icon} size="sm" />
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-meta text-muted-foreground">{i + 1}. {s.label}<InfoTip label={`About ${s.label}`}>{s.about}</InfoTip></p>
                <p className="truncate text-section" title={s.value}>{s.value}</p>
                <p className="text-meta text-muted-foreground">{s.caption}</p>
              </div>
              {i < steps.length - 1 && <ArrowRight className="absolute top-1/2 -right-3.5 z-10 hidden size-5 -translate-y-1/2 rounded-full bg-card p-0.5 text-muted-foreground lg:block" aria-hidden="true" />}
            </li>
          ))}
        </ol>
      </Panel>

      <div className="grid items-start gap-5 xl:grid-cols-2">
        <Panel id="settings" title="Settings" icon={BrainCircuit} hue="blue">
          <FactList>
            <Fact label="Memory engine">{w.brain.engine ? `${w.brain.engine} ${w.brain.composed_engine_version ?? ''}` : 'No memory engine'}</Fact>
            <Fact label="Durability">{ws.brain ? ws.brain.durability.detail : (DURABILITY[w.brain.durability] ?? w.brain.durability)}</Fact>
            {detail && detail.skill_changes.observations_needed > 0 && <Fact label="Agreeing runs needed">{detail.skill_changes.observations_needed}</Fact>}
            {sentinel.length > 0 && (
              <Fact label="Sentinel approval">
                {reported.length === 0 ? (
                  <span className="flex items-center gap-1.5 text-muted-foreground">Not reported<InfoTip label="Why Sentinel settings are not reported">{sentinel[0].note}</InfoTip></span>
                ) : (
                  <ul>{sentinel.map((s) => <li key={s.label}>{s.label}: {s.value ?? <span className="text-muted-foreground">Not reported</span>}</li>)}</ul>
                )}
              </Fact>
            )}
          </FactList>
        </Panel>

        <Panel id="open-in-brain" title="Open in Learning" icon={ArrowRight} hue="cyan" flush>
          <ul className="divide-y">
            {links.map((l) => (
              <li key={l.label}>
                <Link to={l.to} className="flex h-12 items-center gap-3 px-5 text-body outline-none hover:bg-muted/50 focus-visible:bg-muted/50">
                  <l.icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <span className="flex-1">{l.label}</span>
                  <ChevronRight className="size-4 text-muted-foreground" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </div>
  )
}
