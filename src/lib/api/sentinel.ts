// Platform Sentinel figures the console reports (`platform-sentinel-figures-v1`): what reaches the
// platform and what leaves it, autonomy decisions, what Sentinel is watching and sharing totals.
// Live mode reads `/platform/sentinel/figures`; mock mode serves the 2026-11-22 snapshot.

import capture from '@/data/mock/sentinel-platform.json'
import { apiGet, USE_MOCK } from './client'
import { mockRead } from './mock/read'

export interface SentinelFigures {
  schema_version: 'platform-sentinel-figures-v1'
  generated_at: string
  flow: { window: string; senders: number; learning_received: number; logged_decisions: number; logged_window: string; items_received: number }
  chain: { checked: number; entries: number; verified: boolean }
  sent_up: { window: string; kept_out: number; redactions: number; approved_at_origin: number; eligible: number }
  autonomy: { window: string; promotions: number; demotions: number; next_stage_allowed: number }
  watching: { key: string; label: string; value: string | null; note: string | null; at: string | null }[]
  sharing: {
    eligible: number
    proposed_to_pool: number
    agreed: number
    agreed_open: number
    agreed_closed: number
    delivered: number
    used: number
    pool_route_proposed: number
    direct_route_proposed: number
    direct_route_agreed: number
    suspended: number
    suspended_by: string
    pools: { pool: string; eligible: number; proposed: number; agreed: number; suspended: number; delivered: number; used: number }[]
  }
}

export function getSentinelFigures({ signal }: { signal?: AbortSignal } = {}): Promise<SentinelFigures> {
  if (USE_MOCK) return mockRead(null, () => capture as unknown as SentinelFigures, signal, 150)
  return apiGet<SentinelFigures>('/platform/sentinel/figures', signal)
}
