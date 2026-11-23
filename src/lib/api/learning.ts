// Fleet and per-Worker learning figures as the console reports them (`learning-summary-v1`):
// what Sentinel approved, what is still gathering evidence, Skill changes waiting for review,
// and for some Workers what they know, their lessons and their Skill changes. Live mode reads
// `/learning/summary`; mock mode serves the 2026-11-22 snapshot.

import summaryCapture from '@/data/mock/learning-summary.json'
import { apiGet, USE_MOCK } from './client'
import { mockRead } from './mock/read'

export interface KnowsEntry {
  key: string
  label: string
  summary: string
  version: number
  in_use_since: string
  leads_with: string[]
  versions: { version: number; in_use_since: string; replaced_at: string | null }[]
}

export interface Lesson {
  id: string
  title: string
  will_do: string
  step: string
  learned_at: string
  criteria_met: number
  criteria_total: number
  state: 'open' | 'resolved' | 'dismissed'
}

export interface SkillChangeRow {
  id: string
  skill: string
  section: string
  change: string
  runs: number
  recorded_at: string
}

export type LearnedKind = 'fact' | 'technique' | 'pattern' | 'model_choice' | 'enterprise_context' | 'application_context'

/** One learned item as the Worker's learning graph shows it, with its detail panel. */
export interface LearnedItem {
  id: string
  kind: LearnedKind
  state: 'approved' | 'gathering' | 'waiting'
  title: string
  /** Runs it was drawn from; null for supplied context. */
  source_runs: number | null
  latest: string
  evidence: string
  source_label: string
  what: string
  where: string
  runs: { at: string; verdict: string; minutes: number }[]
  runs_total?: number
  changed: string
  next: string
  applied: string
}

export interface WorkerLearningDetail {
  items: LearnedItem[]
  rules: { title: string; source: string }[]
  skills_in_use: { key: string; title: string }[]
  knows: KnowsEntry[]
  learned: {
    facts: number
    facts_approved: number
    facts_gathering: number
    fact_kinds: Record<string, number>
    lessons_open: number
    lessons_resolved: number
    lessons_dismissed: number
    skills_in_use: number
    model_choices: number
    model_choices_approved: number
    model_choices_gathering: number
  }
  graph: { learned: number; approved: number; gathering: number; waiting: number; source_runs: number; kinds: Record<string, number> }
  sentinel: { label: string; value: string | null; note: string }[]
  lessons: Lesson[]
  skill_changes: { source: string; received_at: string; observations_needed: number; rows: SkillChangeRow[] }
  model_choices: { id: string; title: string; state: 'approved' | 'gathering' | 'waiting'; source: string; runs: number; changed: string; next: string }[]
}

export interface LearningSummary {
  schema_version: 'learning-summary-v1'
  generated_at: string
  as_of: string
  fleet: { skill_changes: number; approved: number; gathering: number; waiting: number; learned: number; learned_knowledge: number; workers: number; removed_hidden: number }
  skill_change_groups: { worker_id: string; worker_name: string; changes: number }[]
  workers: Record<string, { new: number; learned: number; sentinel: number; stopped_as_of: string | null }>
  details: Record<string, WorkerLearningDetail>
}

export function getLearningSummary({ signal, scenario }: { signal?: AbortSignal; scenario?: string | null } = {}): Promise<LearningSummary> {
  if (USE_MOCK) return mockRead(scenario, () => summaryCapture as unknown as LearningSummary, signal, 150)
  return apiGet<LearningSummary>('/learning/summary', signal)
}
