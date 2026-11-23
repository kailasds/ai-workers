// The Workers tab's secondary figures ("More figures"): window comparisons, packaging, cost, the
// lab and learning totals. Live mode reads `/worker-portfolio/figures?window=30d`; mock mode serves
// the 2026-11-22 snapshot.

import figuresCapture from '@/data/mock/registry-figures.json'
import { apiGet, USE_MOCK } from './client'
import { mockRead } from './mock/read'

export interface RegistryFigures {
  schema_version: 'registry-figures-v1'
  generated_at: string
  window: string
  met_dod: { value: number; previous: number | null }
  runs: { value: number; previous: number | null }
  packaged: { value: number; of: number }
  cost_per_run: { at_least_usd: number | null; tokens_per_run: number | null; per_dod_met_run_usd: number | null }
  lab: { workers: number; serving: number; stopped: number; no_live_runtime: number; drafts: number }
  certified_runs: { value: number; window: string }
  learned: { value: number; approved: number; waiting: number; gathering: number }
  ready_to_promote: { value: number }
  readiness_rule: string
}

export function getRegistryFigures({ signal, scenario }: { signal?: AbortSignal; scenario?: string | null } = {}): Promise<RegistryFigures> {
  if (USE_MOCK) return mockRead(scenario, () => figuresCapture as unknown as RegistryFigures, signal)
  return apiGet<RegistryFigures>('/worker-portfolio/figures?window=30d', signal)
}
