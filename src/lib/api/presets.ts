// The Worker setup presets: what every new Worker is set up with (models, email, AI Pod,
// persistence, tools, enterprise context). Live mode reads `/presets`; mock mode serves the
// 2026-11-22 snapshot. A null value is a setting nobody has set yet, never an empty string.

import presetsCapture from '@/data/mock/presets.json'
import { apiGet, USE_MOCK } from './client'
import { mockRead } from './mock/read'

export interface PresetRow {
  label: string
  value: string | null
  mono?: boolean
}

export interface PresetSection {
  key: string
  title: string
  editable: boolean
  rows: PresetRow[]
}

export interface WorkerPresets {
  schema_version: 'worker-presets-v1'
  generated_at: string
  sections: PresetSection[]
}

export function getPresets({ signal, scenario }: { signal?: AbortSignal; scenario?: string | null } = {}): Promise<WorkerPresets> {
  if (USE_MOCK) return mockRead(scenario, () => presetsCapture as unknown as WorkerPresets, signal)
  return apiGet<WorkerPresets>('/presets', signal)
}
