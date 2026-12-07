import { useMemo, useState } from 'react'
import { Link } from 'react-router'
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
import { Timestamp } from '@/components/platform/timestamp'
import { useResource } from '@/hooks/use-resource'
import { getLearningSummary, type PipelineStage, type SkillPipeline, type WorkerLearningDetail } from '@/lib/api/learning'
import { formatCount, formatDay } from '@/lib/format'
import { ROW_PAGE } from '@/lib/list-sizes'
import { cn } from '@/lib/utils'
import type { WorkerOperations, WorkerWorkspace } from '@/lib/types/worker'
import { LearningSoFar, type SoFarTab } from '../learning/learning-so-far'
import { BrainTab } from './brain-tabs'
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
function PipelineBody({ p }: { p: SkillPipeline }) {
  const at = STAGES.findIndex((s) => s.key === p.stage)
  return (
    <div className="w-full rounded-xl border bg-card p-6">
      {(
        <div className="flex flex-col gap-5">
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
    </div>
  )
}

/** Skills on their way to being used: one row each, with a mini path and the reason it sits there. */
function SkillsInProgress({ pipeline, onOpen }: { pipeline: SkillPipeline[]; onOpen: (p: SkillPipeline) => void }) {
  const rows = [...pipeline].sort((a, b) => PIPE_ORDER.indexOf(a.state) - PIPE_ORDER.indexOf(b.state))
  const pg = useListPage(rows, ROW_PAGE)
  return (
    <Panel id="skills-in-progress" title="Skills in progress" icon={Sparkles} hue="violet" count={rows.length} flush aside={<InfoTip label="About Skills in progress">Each Skill moves through seven stages: noticed in runs, due, drafted, checked, handed to the Worker, decided by Sentinel, then in use. Open a row for every stage.</InfoTip>}>
      {rows.length === 0 ? (
        <p className="flex items-center gap-2 px-5 py-4 text-body text-muted-foreground"><Sparkles className="size-4" aria-hidden="true" />No Skill is being learned right now.</p>
      ) : (
        <ul className="divide-y">
          {pg.visible.map((p) => (
            <li key={p.id}>
              <button type="button" onClick={() => onOpen(p)} className="flex w-full items-center gap-4 px-5 py-3 text-left outline-none hover:bg-muted/50 focus-visible:bg-muted/50">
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
    </Panel>
  )
}

/**
 * Skills in progress as their own page, opened from the Brain alert. A row swaps the page to that
 * Skill's full path; Back returns to the list, then to the Brain.
 */
export function SkillsInProgressPage({ open, onClose, pipeline }: { open: boolean; onClose: () => void; pipeline: SkillPipeline[] }) {
  const [row, setRow] = useState<SkillPipeline | null>(null)
  const close = () => (row ? setRow(null) : onClose())
  return (
    <DetailSheet open={open} onClose={close} title={row ? pipeName(row) : 'Skills in progress'} description={row ? 'Skill in progress' : undefined} bare>
      {row ? <PipelineBody p={row} /> : <SkillsInProgress pipeline={pipeline} onOpen={setRow} />}
    </DetailSheet>
  )
}

// ── What it is learning ─────────────────────────────────────────────────────

/**
 * What it is learning: the flow and the board, then its memory. Skills in progress open from the
 * Brain alert; How it learns opens from the heading button.
 */
export function LearningView({ ws, detail, ops, howOpen, onHow }: { ws: WorkerWorkspace; detail: WorkerLearningDetail; ops: WorkerOperations | null; howOpen: boolean; onHow: (open: boolean) => void }) {
  const [tab, setTab] = useState<SoFarTab>('overview')
  return (
    <div className="flex flex-col gap-5">
      <LearningSoFar title="What it is learning" detail={detail} tab={tab} onTab={setTab} aside={<HowItLearnsButton onClick={() => onHow(true)} />} />
      {ops && <MemoryRecordsCard ops={ops} />}
      <HowItLearnsSheet open={howOpen} onClose={() => onHow(false)} ws={ws} detail={detail} ops={ops} />
    </div>
  )
}

export function HowItLearnsButton({ onClick }: { onClick: () => void }) {
  return <Button variant="outline" size="sm" onClick={onClick}><RefreshCw aria-hidden="true" />How it learns</Button>
}

/** How it learns, opened on demand: the loop and settings, or the memory engine when there is no learning record. */
export function HowItLearnsSheet({ open, onClose, ws, detail, ops }: { open: boolean; onClose: () => void; ws: WorkerWorkspace; detail: WorkerLearningDetail | null; ops: WorkerOperations | null }) {
  return (
    <DetailSheet open={open} onClose={onClose} title="How it learns" bare>
      {detail ? <HowItLearnsView ws={ws} detail={detail} /> : <BrainTab ws={ws} ops={ops} />}
    </DetailSheet>
  )
}

// ── Attention ───────────────────────────────────────────────────────────────

/** Above every Brain view: what waits on a person or has stopped moving. Nothing when all is well. */
export function BrainAttention({ detail, onReview }: { detail: WorkerLearningDetail | null; onReview: () => void }) {
  const pipeline = detail?.skill_pipeline ?? []
  if (pipeline.length === 0) return null
  const waiting = pipeline.filter((p) => p.state === 'waiting').length
  const stuck = pipeline.filter((p) => p.state === 'stopped').length
  const needs = waiting + stuck > 0
  const parts = [
    `${pipeline.length} ${pipeline.length === 1 ? 'Skill' : 'Skills'} improving`,
    waiting > 0 && `${waiting} ${waiting === 1 ? 'waits' : 'wait'} for Sentinel`,
    stuck > 0 && `${stuck} stuck`,
  ].filter(Boolean)
  return (
    <div role="status" className={cn('flex items-center gap-3 rounded-xl border px-5 py-3 text-body', needs ? 'border-warning/30 bg-warning/10 text-warning' : 'bg-card')}>
      {needs ? <TriangleAlert className="size-5 shrink-0" aria-hidden="true" /> : <Sparkles className="size-5 shrink-0 text-hue-violet" aria-hidden="true" />}
      <span className="min-w-0 flex-1">{parts.join(' · ')}</span>
      <Button size="sm" variant="outline" className="bg-card" onClick={onReview}>{needs ? 'Review' : 'View'}</Button>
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
