import { useCallback } from 'react'
import { useSearchParams } from 'react-router'

export type WorkerView = 'package' | 'versions' | 'runs' | 'brain' | 'knowledge' | 'learning' | 'sentinel' | 'runtimes' | 'delivery' | 'meetings'

export const WORKER_VIEWS: { value: WorkerView; label: string }[] = [
  { value: 'package', label: 'Package' },
  { value: 'versions', label: 'Versions and customers' },
  { value: 'runs', label: 'Runs' },
  { value: 'brain', label: 'Brain activity' },
  { value: 'knowledge', label: 'Knowledge' },
  { value: 'learning', label: 'Learning' },
  { value: 'sentinel', label: 'Sentinel' },
  { value: 'runtimes', label: 'Runtimes' },
  { value: 'delivery', label: 'Delivery' },
  { value: 'meetings', label: 'Meetings' },
]

const DEFAULT_VIEW: WorkerView = 'package'

/**
 * The six tabs a person sees. The ten views above stay addressable (old links work), but each now
 * lives inside one section: Brain holds what it knows, what it learned and its memory; Runs holds
 * meetings; Versions and customers holds deliveries.
 */
export type WorkerSection = 'package' | 'runs' | 'brain' | 'sentinel' | 'runtimes' | 'versions'

export const WORKER_SECTIONS: { value: WorkerSection; label: string; view: WorkerView }[] = [
  { value: 'package', label: 'Overview', view: 'package' },
  { value: 'runs', label: 'Runs', view: 'runs' },
  { value: 'brain', label: 'Brain', view: 'knowledge' },
  { value: 'sentinel', label: 'Sentinel', view: 'sentinel' },
  { value: 'runtimes', label: 'Runtimes', view: 'runtimes' },
  { value: 'versions', label: 'Versions and customers', view: 'versions' },
]

export const SECTION_OF: Record<WorkerView, WorkerSection> = {
  package: 'package',
  runs: 'runs',
  meetings: 'runs',
  brain: 'brain',
  knowledge: 'brain',
  learning: 'brain',
  sentinel: 'sentinel',
  runtimes: 'runtimes',
  versions: 'versions',
  delivery: 'versions',
}

// Older links keep working: the legacy view keys fold into the current sections.
const LEGACY: Record<string, WorkerView> = {
  overview: 'package',
  passport: 'package',
  instructions: 'package',
  dod: 'knowledge',
  memory: 'brain',
}

export function useWorkerParams() {
  const [params, setParams] = useSearchParams()
  const raw = params.get('view') ?? DEFAULT_VIEW
  const view: WorkerView = WORKER_VIEWS.some((v) => v.value === raw) ? (raw as WorkerView) : (LEGACY[raw] ?? DEFAULT_VIEW)
  const run = params.get('run')
  const scenario = params.get('mock')

  const update = useCallback(
    (changes: Record<string, string | null>, push = false) => {
      setParams(
        (current) => {
          const next = new URLSearchParams(current)
          for (const [key, value] of Object.entries(changes)) {
            if (value === null || (key === 'view' && value === DEFAULT_VIEW)) next.delete(key)
            else next.set(key, value)
          }
          return next
        },
        { replace: !push, preventScrollReset: true },
      )
    },
    [setParams],
  )

  return { view, run, scenario, update }
}
