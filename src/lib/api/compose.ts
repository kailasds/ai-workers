// Compose drafts. MOCK: drafts are built from the captured packageable compositions and
// portfolio, then held in memory so creating a Worker, confirming checkpoints and archiving
// behave end to end in the browser. A reload restores the capture. Live mode would use
// `POST /compositions`, `/compositions/{id}/stage-runs`, `/compose/stage-runs/{id}/accept`.

import packageableCapture from '@/data/mock/packageable.json'
import portfolioCapture from '@/data/mock/worker-portfolio.json'
import assemblyCapture from '@/data/mock/compose-assembly.json'
import { apiGet, ApiError, USE_MOCK as USE_MOCK_COMPOSE } from './client'
import { mockRead } from './mock/read'
import { CHECKPOINTS, contextOf, SECTION_CHECKPOINT, type CheckpointKey } from '@/features/compose/compose-model'
import type { IdentityState, PackageableComposition, PortfolioWorker } from '@/lib/types/worker'

export interface Draft {
  composition_id: string
  name: string
  worker_type: string
  identity_key: string
  business_domain_key: string | null
  geography: string | null
  context_key: string
  growth_ceiling: string | null
  auto_assemble: boolean
  owner: string | null
  revision: number
  record_version: number
  status: 'ACTIVE' | 'ARCHIVED'
  created_at: string
  updated_at: string
  accepted: CheckpointKey[]
  attention: CheckpointKey[]
  issues: { code: string; message: string; section: string }[]
  package: PackageableComposition['package']
  identity: { status: IdentityState; bounded_scope: string; scope_excludes: string[] }
  contents: PackageableComposition['contents'] | null
  maturity: PackageableComposition['maturity'] | null
}

const packageable = (packageableCapture as unknown as { compositions: PackageableComposition[] }).compositions
const portfolio = (portfolioCapture as unknown as { workers: PortfolioWorker[] }).workers

function fromCapture(p: PackageableComposition): Draft {
  const w = portfolio.find((x) => x.composition_id === p.composition_id)
  const order = CHECKPOINTS.map((c) => c.key)
  const attention = [...new Set(p.issues.map((i) => SECTION_CHECKPOINT[i.section]).filter(Boolean))] as CheckpointKey[]
  const firstBlocked = attention.length ? Math.min(...attention.map((k) => order.indexOf(k))) : order.length
  return {
    composition_id: p.composition_id,
    name: p.name,
    worker_type: w?.worker_type ?? (p.bounded_context_key.startsWith('qe-') ? 'quality-engineering' : 'modernization'),
    identity_key: p.bounded_context_key.startsWith('qe-') ? 'qe-test-script-generation' : 'integration-modernization',
    business_domain_key: p.contents.business_domain_key || null,
    geography: null,
    context_key: p.bounded_context_key,
    growth_ceiling: null,
    auto_assemble: true,
    owner: w?.owner ?? null,
    revision: p.revision,
    record_version: p.revision,
    status: 'ACTIVE',
    created_at: p.created_at,
    updated_at: p.updated_at,
    accepted: order.slice(0, firstBlocked),
    attention,
    issues: p.issues,
    package: p.package,
    identity: { status: p.identity.status, bounded_scope: p.identity.bounded_scope, scope_excludes: p.identity.scope_excludes },
    contents: p.contents,
    maturity: p.maturity,
  }
}

const drafts = new Map<string, Draft>(packageable.map((p) => [p.composition_id, fromCapture(p)]))

export async function listDrafts(opts: { signal?: AbortSignal; scenario?: string | null } = {}) {
  return mockRead(opts.scenario, () => [...drafts.values()].sort((a, b) => b.updated_at.localeCompare(a.updated_at)), opts.signal)
}

export async function getDraft(id: string, opts: { signal?: AbortSignal; scenario?: string | null } = {}) {
  return mockRead(
    opts.scenario,
    () => {
      const d = drafts.get(id)
      if (!d) throw new ApiError(404, 'This draft was not found. It may have been archived.', 'NOT_FOUND')
      return d
    },
    opts.signal,
  )
}

export interface Declaration {
  name: string
  worker_type: string
  identity_key: string
  business_domain_key: string | null
  geography: string | null
  context_key: string
  growth_ceiling: string | null
  auto_assemble: boolean
}

/** Confirm identity: creates the draft and reserves its identity. Never creates twice for one call. */
export async function createDraft(decl: Declaration): Promise<Draft> {
  await new Promise((r) => setTimeout(r, 700))
  const ctx = contextOf(decl.context_key)
  const id = crypto.randomUUID()
  const now = new Date().toISOString()
  const draft: Draft = {
    composition_id: id,
    ...decl,
    name: decl.name.trim() || `${ctx?.label ?? 'New Worker'}${decl.business_domain_key ? ` · ${decl.business_domain_key}` : ''}`,
    owner: 'AI Worker Administrator',
    revision: 1,
    record_version: 1,
    status: 'ACTIVE',
    created_at: now,
    updated_at: now,
    accepted: [],
    attention: [],
    issues: [],
    package: null,
    identity: { status: 'PROVISIONED', bounded_scope: ctx?.includes ?? '', scope_excludes: ctx?.excludes ?? [] },
    contents: null,
    maturity: null,
  }
  drafts.set(id, draft)
  return structuredClone(draft)
}

/** Writes a checkpoint's acceptance. Optimistic concurrency: a stale record version is refused. */
export async function acceptCheckpoint(id: string, key: CheckpointKey, recordVersion: number): Promise<Draft> {
  await new Promise((r) => setTimeout(r, 500))
  const d = drafts.get(id)
  if (!d) throw new ApiError(404, 'This draft was not found.')
  if (d.record_version !== recordVersion) throw new ApiError(409, 'This draft changed. Reload before saving.', 'CONFLICT')
  if (!d.accepted.includes(key)) d.accepted = [...d.accepted, key]
  d.attention = d.attention.filter((k) => k !== key)
  d.revision += 1
  d.record_version += 1
  d.updated_at = new Date().toISOString()
  return structuredClone(d)
}

/** Editing a decision restarts that stage and every later one. */
export async function reopenCheckpoint(id: string, key: CheckpointKey): Promise<Draft> {
  await new Promise((r) => setTimeout(r, 300))
  const d = drafts.get(id)
  if (!d) throw new ApiError(404, 'This draft was not found.')
  const order = CHECKPOINTS.map((c) => c.key)
  const from = order.indexOf(key)
  d.accepted = d.accepted.filter((k) => order.indexOf(k) < from)
  d.record_version += 1
  return structuredClone(d)
}

export async function archiveDraft(id: string, recordVersion: number): Promise<void> {
  await new Promise((r) => setTimeout(r, 500))
  const d = drafts.get(id)
  if (!d) throw new ApiError(404, 'This draft was not found.')
  if (d.package) throw new ApiError(409, 'A Package exists for this draft, so it cannot be archived.')
  if (d.record_version !== recordVersion) throw new ApiError(412, 'This draft changed in another session. Refresh the list, then archive it again.')
  d.status = 'ARCHIVED'
}

/** MOCK: records the sealed Package once a simulated build finishes. */
export function markPackaged(id: string) {
  const d = drafts.get(id)
  if (!d) return
  d.package = { id: crypto.randomUUID(), status: 'DRAFT_READY', composition_revision: d.revision, created_at: new Date().toISOString() }
}

export const PACKAGE_PHASES = [
  'Validate accepted revision',
  'Seal identity and instructions',
  'Render deterministic pipeline',
  'Pack agents, skills and Harness',
  'Bind EVALs, Definition of Done and governance',
  'Store package and integrity digest',
]

// ── What the server assembles for a bounded context (compose-assembly-v1) ─────────────────────

export interface ComposeAssembly {
  intent: { outcome: string; instructions: string; harness: string; model_choices: string; procedure: string; steps: { title: string; text: string; kind: string }[] }
  skills: { key: string; title: string; description: string; workers: number }[]
  languages: { key: string; name: string; version: string; bound: boolean; holds: string; why: string }[]
  evals: { name: string; passes_at: string; required: boolean; version: number; category: string | null; description: string }[]
  memory: { rows: [string, string][]; groups: { title: string; rows: [string, string, string | null][] }[] }
  dod: { title: string; threshold: string; required: boolean; measured_by: string; available: boolean; calculation: string }[]
  autonomy: {
    levels: { level: number; title: string; text: string }[]
    composed_level: number
    ceiling: number
    person_approves_promotion: boolean
    promotion: { title: string; rows: [string, string, string][] }
    release: [string, string][]
    sentinel: [string, string, string][]
    advanced: [string, string][]
    policy_tabs: [string, number | null][]
    learning_rules: [string, string][]
    governance: { group: string; rows: [string, string, string][] }[]
  }
  review: { title: string; step: string; rows: [string, string][] }[]
}

/**
 * What the platform assembled for a draft's bounded context: Skills, languages, EVALs, memory,
 * Definition of Done and autonomy. Live mode reads the draft's stage-run results; mock mode serves
 * the 2026-11-22 snapshot. Null when the snapshot holds nothing for the context.
 */
export async function getComposeAssembly(contextKey: string, opts: { signal?: AbortSignal; scenario?: string | null } = {}): Promise<ComposeAssembly | null> {
  if (!USE_MOCK_COMPOSE) return apiGet<ComposeAssembly>(`/compose/assembly?context=${encodeURIComponent(contextKey)}`, opts.signal).catch(() => null)
  return mockRead(opts.scenario, () => (assemblyCapture as unknown as { contexts: Record<string, ComposeAssembly> }).contexts[contextKey] ?? null, opts.signal, 150)
}
