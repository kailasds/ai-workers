// The demo's starting point: the 2026-11-22 Sentinel screens replayed as a fixed timeline through
// the same validated actions the administrator uses, so the initial data obeys the same rules.
// Worker ids, stop times and shares are the platform's; the reasons are not on those screens.

import { approveAgreement, proposeAgreement, resumeWorker, stopWorker, suspendAgreement, type Ctx, type Result } from './engine'
import { workerLabel, WORKERS } from './platform'
import type { DemoState, Policy } from './types'

const ADMIN = { kind: 'administrator' as const, name: 'Administrator' }
const WORKER_SENTINEL = { kind: 'worker_sentinel' as const, name: 'Worker Sentinel' }
const at = (iso: string, actor: Ctx['actor'] = ADMIN): Ctx => ({ at: iso, actor })

// Workers named on the 2026-11-22 Sentinel screens, found by name and creation day (IST).
function byName(name: string, createdPrefix?: string) {
  const w = WORKERS.find((x) => x.name === name && (!createdPrefix || x.created_at.startsWith(createdPrefix)))
  return w?.composition_id
}

const INITIAL_POLICY: Policy = { mode: 'recording_only', sharingEnabled: true, requireReceiverApproval: true, minIndependentWorkers: 2, costPerRunLimit: null, suspendSharingOnStop: true }

function step(_previous: DemoState, r: Result): DemoState {
  if (!r.ok) throw new Error(`Demo seed step failed: ${r.error}`)
  return r.state
}

/** IST wall time, as shown on screen, to UTC ISO. */
const ist = (stamp: string) => new Date(`${stamp}:00+05:30`).toISOString()

export function buildSeed(): DemoState {
  const main = byName('Integration modernisation · Payments', '2026-10-26')
  const tsgeInsurance = 'a9cb82d0-4508-4a8b-bd56-fbdbb856018b'
  const underwriting = byName('Underwriting Portal Test Automation · Insurance', '2026-10-09')
  const policyServicing = byName('Policy Servicing Test Automation · Insurance')
  const imPaymentsSep23 = byName('Integration modernisation · Payments', '2026-09-23')
  const imClaimsOct4 = byName('Integration modernisation · Insurance claims', '2026-10-04')

  let s: DemoState = {
    version: 1,
    workers: Object.fromEntries(WORKERS.map((w) => [w.composition_id, { status: 'active' as const, stopDecisionId: null }])),
    agreements: [],
    eligible: [],
    decisions: [],
    controls: [],
    // Stops below keep the shares they touch agreed; the one share put on hold is held explicitly.
    policy: { ...INITIAL_POLICY, suspendSharingOnStop: false },
    // Platform defaults: no policy revision has been saved.
    revisions: [],
    overrides: [],
    findings: [],
    dismissed: [],
    // The first decision below continues the console's numbering (Card Payments' stop is P-000044).
    seqOffset: 34,
  }

  // Three Worker-to-Worker shares on the direct route, each agreed by both Sentinels.
  const shares: [string, string | undefined, string | undefined, string][] = [
    ['agr-001', imPaymentsSep23, imClaimsOct4, '2026-10-10 11:20'],
    ['agr-002', tsgeInsurance, underwriting, '2026-10-11 15:05'],
    ['agr-003', tsgeInsurance, policyServicing, '2026-10-11 15:12'],
  ]
  for (const [id, sourceId, targetId, when] of shares) {
    if (!sourceId || !targetId) continue
    const pool = WORKERS.find((w) => w.composition_id === sourceId)!.bounded_context.key
    s = step(s, proposeAgreement(s, { id, pool, sourceId, targetId, item: `Approved learning from ${workerLabel(sourceId)}`, scope: 'Direct route', originApproval: 'approved', createdAt: ist(when) }, at(ist(when), WORKER_SENTINEL)))
    s = step(s, approveAgreement(s, id, 'Both Worker Sentinels agreed to the share.', at(ist(when).replace(/:00\.000Z$/, ':30.000Z'))))
  }

  // Administrator stops, in force now (Controls). A stop puts any share it touches on hold.
  const stop = (id: string | undefined, when: string, reason = 'Stopped by a platform administrator.') => {
    if (id && s.workers[id]?.status !== 'stopped') s = step(s, stopWorker(s, id, reason, at(ist(when))))
  }
  stop(imPaymentsSep23, '2026-10-13 00:54')
  // The share from that Worker is on hold because of the stop (Needs attention). The stop is the
  // control in force, so the hold adds no control of its own.
  if (s.agreements.some((a) => a.id === 'agr-001')) {
    const stopId = imPaymentsSep23 ? s.workers[imPaymentsSep23]?.stopDecisionId ?? null : null
    s = step(s, suspendAgreement(s, 'agr-001', `On hold: an administrator (Platform administrator) stopped ${workerLabel(imPaymentsSep23!)}.`, { at: ist('2026-10-13 00:54'), actor: { kind: 'platform_sentinel', name: 'Platform Sentinel' } }, stopId))
    s = { ...s, controls: s.controls.filter((c) => !(c.kind === 'sharing_suspension' && c.agreementId === 'agr-001')) }
  }
  stop(imClaimsOct4, '2026-10-13 15:30')
  stop(byName('Card Payments Integration Modernisation · Payments'), '2026-10-13 22:42')
  stop(byName('Claims Intake Modernisation · Insurance claims'), '2026-10-13 22:42')
  stop(byName('Test Script Generation and Execution · Insurance', '2026-09-30'), '2026-10-15 11:10')
  stop(underwriting, '2026-10-16 10:20')
  stop(policyServicing, '2026-10-16 10:25')
  stop(byName('Test Script Generation and Execution · Insurance', '2026-10-21'), '2026-10-18 09:40')
  stop(byName('Integration modernisation · Payments', '2026-10-19T12'), '2026-10-19 18:13')
  stop(byName('Integration modernisation · Payments', '2026-10-19T05'), '2026-10-19 18:13')
  stop(byName('Integration modernisation · Payments', '2026-10-07'), '2026-10-21 17:50')
  stop(tsgeInsurance, '2026-10-21 17:54')

  // The serving Worker: stopped, resumed, stopped again and resumed (Latest decisions).
  if (main) {
    s = step(s, stopWorker(s, main, 'Stopped by a platform administrator.', at(ist('2026-11-17 13:10'))))
    s = step(s, resumeWorker(s, main, 'Resumed by a platform administrator.', at(ist('2026-11-18 12:26'))))
    s = step(s, stopWorker(s, main, 'Stopped by a platform administrator.', at(ist('2026-11-18 12:31'))))
    s = step(s, resumeWorker(s, main, 'Resumed by a platform administrator.', at(ist('2026-11-19 08:05'))))
  }

  return { ...s, policy: INITIAL_POLICY }
}
