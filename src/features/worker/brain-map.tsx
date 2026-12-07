import { ArrowRight, Brain, Play, Scale, ShieldCheck, type LucideIcon } from 'lucide-react'
import { HUE, type Hue } from '@/components/platform/hue'
import { InfoTip } from '@/components/platform/info-tip'
import { Skeleton } from '@/components/ui/skeleton'
import { formatCount } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { WorkerLearningDetail } from '@/lib/api/learning'
import { countStates } from '../learning/learning-flow'
import type { Composition } from './use-composition'

export type BrainTarget = 'gathering' | 'waiting' | 'work' | 'judged'

interface Step {
  key: BrainTarget
  label: string
  icon: LucideIcon
  hue: Hue
  value: number | null
  unit: string
  caption: string
  about: string
  attention?: boolean
}

/** One step of the loop: icon and label, the figure with its unit beside it, one plain line. */
function Tile({ s, onGo }: { s: Step; onGo: (t: BrainTarget) => void }) {
  return (
    <div className={cn('relative flex min-w-0 flex-col gap-3 rounded-xl border bg-card p-4 transition-colors hover:bg-muted/40 sm:p-5', s.attention && 'border-warning/40 bg-warning/5')}>
      <p className="flex items-center gap-2.5 text-meta font-medium text-muted-foreground">
        <span aria-hidden="true" className={cn('grid size-8 shrink-0 place-items-center rounded-full [&>svg]:size-4', HUE[s.hue].soft, HUE[s.hue].text)}><s.icon /></span>
        <span className="min-w-0 flex-1 truncate">{s.label}</span>
        <InfoTip label={`About ${s.label}`} className="relative z-10">{s.about}</InfoTip>
      </p>
      <p className="flex items-baseline gap-1.5">
        {s.value === null ? <Skeleton className="h-9 w-16 bg-track" /> : <span className="text-stat tabular-nums">{formatCount(s.value)}</span>}
        <span className="truncate text-meta text-muted-foreground">{s.unit}</span>
      </p>
      <p className={cn('truncate text-meta', s.attention ? 'text-warning' : 'text-muted-foreground')}>{s.caption}</p>
      <button type="button" onClick={() => onGo(s.key)} className="absolute inset-0 rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
        <span className="sr-only">Go to {s.label}</span>
      </button>
    </div>
  )
}

/**
 * The Worker's brain in one line, read left to right: runs teach it, Sentinel decides what it may
 * use, what it knows does the work, and the checks judge the result. Each step jumps to its section.
 */
export function BrainMap({ runs, detail, comp, onGo }: { runs: number; detail: WorkerLearningDetail | null; comp: Composition; onGo: (t: BrainTarget) => void }) {
  const c = countStates(detail?.items ?? [])
  const p = comp.proposal
  const gates = p ? p.evals.filter((e) => e.hard_gate).length + p.rubrics.filter((r) => r.gating_by_default).length : 0
  const steps: Step[] = [
    {
      key: 'gathering', label: 'Learns from runs', icon: Play, hue: 'blue', value: runs, unit: 'runs',
      caption: `${formatCount(c.gathering)} notes still gathering evidence`,
      about: 'Every run leaves notes: facts, model choices and techniques. A note waits until enough certified runs agree.',
    },
    {
      key: 'waiting', label: 'Sentinel checks', icon: ShieldCheck, hue: 'amber', value: c.waiting, unit: 'waiting',
      caption: c.waiting > 0 ? 'Need a review before use' : 'Nothing waiting',
      about: 'Sentinel decides whether a confirmed note or Skill change may be used. Nothing reaches the brain without it.',
      attention: c.waiting > 0,
    },
    {
      key: 'work', label: 'It knows', icon: Brain, hue: 'violet', value: p ? p.skills.length + p.languages.length : null, unit: 'Skills and languages',
      caption: `+${formatCount(c.approved)} learned from runs`,
      about: 'How it does the work: the Skills and domain languages it was given, plus what Sentinel approved from its runs.',
    },
    {
      key: 'judged', label: 'Judged by', icon: Scale, hue: 'teal', value: p ? p.evals.length + p.rubrics.length : null, unit: 'checks and rules',
      caption: `${formatCount(gates)} must pass`,
      about: 'How its work is judged: EVAL Playbooks and the Definition of Done. A gate is a check every run must pass.',
    },
  ]
  return (
    <nav aria-label="Brain at a glance" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto_minmax(0,1fr)_auto_minmax(0,1fr)] xl:items-center xl:gap-2">
      {steps.map((s, i) => (
        <div key={s.key} className="contents">
          {i > 0 && <ArrowRight className="hidden size-5 text-muted-foreground xl:block" aria-hidden="true" />}
          <Tile s={s} onGo={onGo} />
        </div>
      ))}
    </nav>
  )
}
