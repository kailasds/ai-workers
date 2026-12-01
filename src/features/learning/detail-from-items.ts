// Most Workers have no learning record of their own in the learning summary, but every Worker that
// has run has learning items in the learning snapshot. This turns those items into the same
// WorkerLearningDetail shape, so the brain map, the board and the Brain tab read the same way for
// every Worker. Fields the items do not carry (lessons, context, Sentinel settings) stay empty and
// `derived` is set, so screens can leave those parts out instead of showing zeros.

import type { LearnedItem, LearnedKind, PipelineStage, SkillPipeline, WorkerLearningDetail } from '@/lib/api/learning'
import { itemsOf, STATES, type CategoryKey, type LearningItem, type StateKey } from './model'

const STATE_OF: Record<StateKey, LearnedItem['state']> = {
  agreed: 'approved',
  proposed: 'waiting',
  gathering: 'gathering',
  recorded: 'gathering',
}

const KIND_OF: Record<CategoryKey, LearnedKind> = {
  experiences: 'experience',
  facts: 'fact',
  techniques: 'technique',
  patterns: 'pattern',
  'skill-changes': 'skill_change',
}

const VERDICT = { MET: 'Met', NOT_MET: 'Not met', NOT_ADJUDICABLE: 'Not adjudicable' } as const

function toLearned(i: LearningItem): LearnedItem {
  const runs = i.evidence.flatMap((e) => (e.run ? [{ at: e.run.at, verdict: VERDICT[e.run.verdict], minutes: e.run.seconds ? Math.max(1, Math.round(e.run.seconds / 60)) : 0 }] : []))
  const facts = i.details.map((d) => `${d.label}: ${d.value}`).join(' · ')
  return {
    id: i.id,
    kind: KIND_OF[i.category],
    state: STATE_OF[i.state],
    title: i.title,
    source_runs: runs.length,
    latest: i.when.iso,
    evidence: `${runs.length} ${runs.length === 1 ? 'run' : 'runs'} · ${STATES[i.state].label}`,
    source_label: i.source,
    what: i.summary,
    where: i.why,
    runs: runs.slice(-8).reverse(),
    runs_total: runs.length,
    changed: facts || i.summary,
    next: STATES[i.state].meaning,
    applied: i.state === 'agreed' ? 'Kept by the Worker and used in its runs.' : 'Not applied yet: it changes nothing until it is agreed.',
  }
}

const STAGE_ORDER: PipelineStage[] = ['noticed', 'due', 'drafted', 'checked', 'handed', 'sentinel', 'in_use']

/** A proposed or agreed Skill change becomes a Skill in progress. */
function toPipeline(i: LearningItem): SkillPipeline {
  const stage: PipelineStage = i.state === 'agreed' ? 'in_use' : i.state === 'proposed' ? 'sentinel' : 'due'
  const at = STAGE_ORDER.indexOf(stage)
  return {
    id: i.id,
    skill: i.skill?.title ?? i.title,
    version: null,
    stage,
    state: i.state === 'agreed' ? 'in_use' : i.state === 'proposed' ? 'waiting' : 'gathering',
    reason: i.why || i.summary,
    attempts: 0,
    updated_at: i.when.iso,
    steps: STAGE_ORDER.map((s, k) => ({ stage: s, at: k < at ? 'unknown' : k === at && stage === 'in_use' ? i.when.iso : null })),
  }
}

export function detailFromItems(workerId: string): WorkerLearningDetail | null {
  const source = itemsOf(workerId)
  if (source.length === 0) return null
  const items = source.filter((i) => i.category !== 'skill-changes').map(toLearned)
  const count = (pred: (i: LearnedItem) => boolean) => items.filter(pred).length
  const factLike = (i: LearnedItem) => i.kind === 'fact' || i.kind === 'technique' || i.kind === 'pattern' || i.kind === 'experience'
  const kinds: Record<string, number> = {}
  for (const i of items) kinds[i.kind] = (kinds[i.kind] ?? 0) + 1
  return {
    derived: true,
    skill_pipeline: source.filter((i) => i.category === 'skill-changes').map(toPipeline),
    items,
    rules: [],
    skills_in_use: [],
    knows: [],
    learned: {
      facts: count(factLike),
      facts_approved: count((i) => factLike(i) && i.state === 'approved'),
      facts_gathering: count((i) => factLike(i) && i.state === 'gathering'),
      fact_kinds: kinds,
      lessons_open: 0,
      lessons_resolved: 0,
      lessons_dismissed: 0,
      skills_in_use: source.filter((i) => i.category === 'skill-changes' && i.state === 'agreed').length,
      model_choices: 0,
      model_choices_approved: 0,
      model_choices_gathering: 0,
    },
    graph: {
      learned: items.length,
      approved: count((i) => i.state === 'approved'),
      gathering: count((i) => i.state === 'gathering'),
      waiting: count((i) => i.state === 'waiting'),
      source_runs: new Set(items.flatMap((i) => i.runs.map((r) => r.at))).size,
      kinds,
    },
    sentinel: [],
    lessons: [],
    skill_changes: { source: '', received_at: '', observations_needed: 0, rows: [] },
    model_choices: [],
  }
}
