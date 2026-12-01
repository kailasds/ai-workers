// AI Pod: the conversation a person has with their Workers, and the decisions Workers ask them
// for. Live mode reads `/pods` and `/pods/{id}` and posts to `/pods/{id}/messages`; mock mode
// serves the 2026-11-22 snapshot and keeps sent messages in memory until a reload.

import podCapture from '@/data/mock/ai-pod.json'
import { apiGet, ApiError, USE_MOCK } from './client'
import { mockRead } from './mock/read'

export interface PodMessage {
  id: string
  /**
   * What the line is. `event` is a run starting or finishing, shown as a compact system line;
   * `proposal` carries work the Worker offers to start. Missing means an ordinary message.
   */
  kind?: 'message' | 'event' | 'proposal'
  author: string
  author_kind: 'worker' | 'person'
  channel: string
  at: string
  text: string
  unread?: boolean
  event?: { run_ref: string; tone: 'info' | 'success' | 'danger' }
  /** `cost_limit_usd` null means the Worker sets no per-run limit (not "not reported"). */
  proposal?: { title: string; cost_limit_usd: number | null; state: 'proposed' | 'approved' | 'declined' | 'expired' }
}

export interface PodDecision {
  id: string
  title: string
  asked_at: string
  state: 'open' | 'answered'
  answer: string | null
}

export interface Pod {
  id: string
  kind: 'my_workers' | 'pod'
  worker_id: string
  worker_name: string
  worker_state: 'RUNNING' | 'STOPPED' | 'NOT_DEPLOYED' | 'TERMINATED'
  owner: string
  unread: number
  decisions_open: number
  my_role: string
  members: { name: string; role: string; kind: 'person' | 'worker' }[]
  channels: { name: string; state: 'on' | 'off' | 'not_reported' }[]
  chat_channel: 'on' | 'off'
  message_limit: number
  input_limit: number | null
  conversation: string
  started_at: string | null
  posting: string
  decisions_mode: string
  messages: PodMessage[]
  decisions: PodDecision[]
}

export type PodSummary = Omit<Pod, 'messages' | 'decisions' | 'members' | 'channels'>

const capture = podCapture as unknown as { notifications: number; pods: Pod[] }
const pods = structuredClone(capture.pods)

interface Options {
  signal?: AbortSignal
  scenario?: string | null
}

export function listPods({ signal, scenario }: Options = {}): Promise<PodSummary[]> {
  if (USE_MOCK) return mockRead(scenario, () => (scenario === 'empty' ? [] : pods.map(({ messages: _m, decisions: _d, members: _p, channels: _c, ...rest }) => rest)), signal)
  return apiGet<{ pods: PodSummary[] }>('/pods', signal).then((b) => b.pods)
}

export function getPod(id: string, { signal, scenario }: Options = {}): Promise<Pod> {
  if (USE_MOCK)
    return mockRead(
      scenario,
      () => {
        const pod = pods.find((p) => p.id === id)
        if (!pod) throw new ApiError(404, 'This pod was not found. It may have been closed.', 'NOT_FOUND')
        return pod
      },
      signal,
    )
  return apiGet<Pod>(`/pods/${id}`, signal)
}

/** Posts a message to the pod's Worker. Refused while the Worker's chat channel is off. */
export async function sendPodMessage(id: string, text: string): Promise<PodMessage> {
  if (!USE_MOCK) {
    const response = await fetch(`/api/pods/${id}/messages`, { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text }) })
    if (!response.ok) throw new ApiError(response.status, 'The message was not sent.')
    return (await response.json()) as PodMessage
  }
  await new Promise((r) => setTimeout(r, 400))
  const pod = pods.find((p) => p.id === id)
  if (!pod) throw new ApiError(404, 'The message was not sent.')
  if (pod.chat_channel === 'off') throw new ApiError(409, 'This Worker’s chat channel is off, so it cannot read messages yet.', 'CHANNEL_OFF')
  const message: PodMessage = { id: crypto.randomUUID(), author: 'You', author_kind: 'person', channel: 'Console', at: new Date().toISOString(), text }
  pod.messages.push(message)
  return message
}

/** Unread notifications across every pod, for the bell. */
export const podNotifications = () => capture.notifications
