import { useMemo, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import {
  Bot,
  CircleCheck,
  CircleDot,
  CircleX,
  ClipboardList,
  Coins,
  Play,
  Gavel,
  LayoutGrid,
  List,
  MessageSquare,
  MessagesSquare,
  Plus,
  Radio,
  Search,
  SearchX,
  Send,
  Settings,
  TriangleAlert,
  UserRound,
  Users,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group'
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { HUE } from '@/components/platform/hue'
import { PageContainer } from '@/components/platform/page-container'
import { PageHeader } from '@/components/platform/page-header'
import { Panel } from '@/components/platform/panel'
import { EmptyState, ErrorState, LoadingRegion } from '@/components/platform/states'
import { StatusBadge } from '@/components/platform/status-badge'
import { TabBar } from '@/components/platform/tab-bar'
import { Timestamp } from '@/components/platform/timestamp'
import { useResource } from '@/hooks/use-resource'
import { ListPager, useListPage } from '@/components/platform/list-pager'
import { CARD_PAGE, ROW_PAGE } from '@/lib/list-sizes'
import { ApiError } from '@/lib/api/client'
import { getPod, listPods, sendPodMessage, type Pod, type PodMessage, type PodSummary } from '@/lib/api/pod'
import { formatCount, formatUsd } from '@/lib/format'
import { IconTile } from '@/components/platform/icon-tile'
import { USE_MOCK } from '@/lib/api/client'
import { initials } from '@/lib/session'
import { cn } from '@/lib/utils'

const STATE_LABEL: Record<PodSummary['worker_state'], { label: string; tone: 'success' | 'neutral' }> = {
  RUNNING: { label: 'Running', tone: 'success' },
  STOPPED: { label: 'Stopped', tone: 'neutral' },
  NOT_DEPLOYED: { label: 'Not deployed', tone: 'neutral' },
  TERMINATED: { label: 'Terminated', tone: 'neutral' },
}

function WorkerAvatar({ name, size = 'md' }: { name: string; size?: 'sm' | 'md' }) {
  return (
    <span aria-hidden="true" className={cn('grid shrink-0 place-items-center rounded-full font-medium', HUE.blue.solid, size === 'md' ? 'size-11 text-item' : 'size-8 text-meta')}>
      {initials(name.replace('·', ''))}
    </span>
  )
}

function PodCard({ pod }: { pod: PodSummary }) {
  const state = STATE_LABEL[pod.worker_state]
  return (
    <Link
      to={`/pod/${pod.id}`}
      className="group flex h-full flex-col gap-4 rounded-xl border bg-card p-5 text-card-foreground outline-none hover:border-primary/50 hover:bg-primary-soft/40 focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <div className="flex items-center justify-between gap-3">
        <span className="inline-flex h-6 items-center gap-1 rounded-tag bg-muted px-2 text-meta font-medium text-muted-foreground"><Users className="size-3.5" aria-hidden="true" />My Workers</span>
        <StatusBadge tone={state.tone} icon={null}>{state.label}</StatusBadge>
      </div>
      <div className="flex items-center gap-3">
        <WorkerAvatar name={pod.worker_name} />
        <div className="min-w-0">
          <h3 className="truncate text-section" title={pod.worker_name}>{pod.worker_name}</h3>
          <p className="truncate text-meta text-muted-foreground">{pod.owner}</p>
        </div>
      </div>
      <dl className="mt-auto grid grid-cols-2 gap-2">
        <div className="flex flex-col items-center rounded-block bg-muted/60 py-2.5">
          <dt className="order-last text-meta text-muted-foreground">Unread</dt>
          <dd className="text-section tabular-nums">{formatCount(pod.unread)}</dd>
        </div>
        <div className="flex flex-col items-center rounded-block bg-muted/60 py-2.5">
          <dt className="order-last text-meta text-muted-foreground">Decisions</dt>
          <dd className="text-section tabular-nums">{pod.decisions_open === 0 ? 'None' : formatCount(pod.decisions_open)}</dd>
        </div>
      </dl>
    </Link>
  )
}

/** AI Pod: every conversation with a Worker the person supervises, unread first. */
export function PodListPage() {
  const scenario = new URLSearchParams(useLocation().search).get('mock')
  const { data, error, pending, refresh } = useResource(`pods:${scenario}`, (signal) => listPods({ signal, scenario }))
  const [scope, setScope] = useState<'pods' | 'workers'>('workers')
  const [layout, setLayout] = useState<'grid' | 'list'>('grid')
  const [q, setQ] = useState('')
  const rows = useMemo(() => {
    const term = q.trim().toLowerCase()
    return (data ?? [])
      .filter((p) => (scope === 'workers' ? p.kind === 'my_workers' : p.kind === 'pod'))
      .filter((p) => !term || [p.worker_name, p.owner].some((f) => f.toLowerCase().includes(term)))
      .sort((a, b) => b.unread - a.unread || b.decisions_open - a.decisions_open)
  }, [data, scope, q])
  const pg = useListPage(rows, layout === 'grid' ? CARD_PAGE : ROW_PAGE)

  return (
    <PageContainer>
      <PageHeader title="AI Pod" actions={<Button><Plus aria-hidden="true" />Create pod</Button>} />
      <section className="overflow-hidden rounded-xl border bg-card">
        <TabBar
          label="Pods"
          value={scope}
          onChange={(v) => setScope(v as 'pods' | 'workers')}
          items={[
            { value: 'pods', label: 'My pods', icon: MessagesSquare, count: data?.filter((p) => p.kind === 'pod').length },
            { value: 'workers', label: 'My Workers', icon: Bot, count: data?.filter((p) => p.kind === 'my_workers').length },
          ]}
        />
        <div className="flex flex-wrap items-center gap-3 border-b px-5 py-3">
          <InputGroup className="max-w-sm flex-1">
            <InputGroupAddon><Search aria-hidden="true" /></InputGroupAddon>
            <InputGroupInput placeholder="Find a pod or Worker" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Find a pod or Worker" />
          </InputGroup>
          <ToggleGroup type="single" variant="outline" size="sm" value={layout} onValueChange={(v) => v && setLayout(v as 'grid' | 'list')} className="ml-auto" aria-label="Layout">
            <ToggleGroupItem value="grid" aria-label="Grid"><LayoutGrid aria-hidden="true" /></ToggleGroupItem>
            <ToggleGroupItem value="list" aria-label="List"><List aria-hidden="true" /></ToggleGroupItem>
          </ToggleGroup>
        </div>
        <div className="p-5">
          {error && !data ? (
            <ErrorState title="Pods could not be read." message={error.message} onRetry={refresh} retrying={pending} />
          ) : !data ? (
            <LoadingRegion label="Loading pods…" className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-48 rounded-xl bg-track" />)}
            </LoadingRegion>
          ) : rows.length === 0 ? (
            <EmptyState icon={q ? SearchX : MessagesSquare} title={q ? 'No pod matches' : scope === 'pods' ? 'No pods yet' : 'No Workers to talk to yet'} />
          ) : layout === 'grid' ? (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{pg.visible.map((p) => <PodCard key={p.id} pod={p} />)}</div>
          ) : (
            <ul className="-mx-5 -my-5 divide-y">
              {pg.visible.map((p) => (
                <li key={p.id}>
                  <Link to={`/pod/${p.id}`} className="flex items-center gap-3 px-5 py-3 outline-none hover:bg-muted/50 focus-visible:bg-muted/50">
                    <WorkerAvatar name={p.worker_name} size="sm" />
                    <span className="min-w-0 flex-1 truncate text-item">{p.worker_name}</span>
                    {p.unread > 0 && <span className="grid size-6 place-items-center rounded-full bg-primary text-meta text-primary-foreground tabular-nums">{p.unread}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
        <ListPager p={pg} label="pods" />
      </section>
    </PageContainer>
  )
}

/** A run starting or finishing: one centred system line with its status, linked to the run. */
function EventLine({ m, workerId }: { m: PodMessage; workerId: string }) {
  const tone = m.event?.tone ?? 'info'
  const Icon = tone === 'danger' ? CircleX : tone === 'success' ? CircleCheck : Play
  return (
    <li className="flex items-center gap-3 text-meta text-muted-foreground">
      <span className="h-px flex-1 bg-border" />
      <span className="flex items-center gap-2">
        <span className={cn('grid size-6 place-items-center rounded-full', tone === 'danger' ? 'bg-destructive/10 text-destructive' : tone === 'success' ? 'bg-success/10 text-success' : 'bg-info/10 text-info')}>
          <Icon className="size-3.5" aria-hidden="true" />
        </span>
        <span className="text-foreground">{m.text}</span>
        <Timestamp iso={m.at} />
        {m.event && <Link to={`/workers/${workerId}?view=runs&run=${m.event.run_ref}`} className="text-primary-strong underline-offset-4 hover:underline">Open run</Link>}
      </span>
      <span className="h-px flex-1 bg-border" />
    </li>
  )
}

const PROPOSAL_STATE: Record<NonNullable<PodMessage['proposal']>['state'], { tone: 'info' | 'success' | 'neutral'; label: string }> = {
  proposed: { tone: 'info', label: 'Waiting for you' },
  approved: { tone: 'success', label: 'Started' },
  declined: { tone: 'neutral', label: 'Declined' },
  expired: { tone: 'neutral', label: 'Expired' },
}

/** Work the Worker offers to start: a title, its state, the cost limit, and Start / Decline. */
function ProposalCard({ proposal, canAct, reason }: { proposal: NonNullable<PodMessage['proposal']>; canAct: boolean; reason: string | null }) {
  const [note, setNote] = useState<string | null>(null)
  const state = PROPOSAL_STATE[proposal.state]
  const open = proposal.state === 'proposed'
  return (
    <div className="mt-2 flex flex-col gap-3 rounded-block border bg-muted/40 p-4 text-foreground">
      <div className="flex items-center gap-3">
        <IconTile icon={ClipboardList} size="sm" />
        <p className="min-w-0 flex-1 text-item">{proposal.title}</p>
        <StatusBadge tone={state.tone}>{state.label}</StatusBadge>
      </div>
      <p className="flex items-center gap-2 text-meta text-muted-foreground">
        <Coins className="size-3.5" aria-hidden="true" />
        {proposal.cost_limit_usd === null ? 'No per-run cost limit set' : `Cost limit ${formatUsd(proposal.cost_limit_usd)}`}
      </p>
      {open && (
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" disabled={!canAct} title={reason ?? undefined} onClick={() => setNote(USE_MOCK ? 'Starting work isn’t available in this demo. Nothing was sent.' : 'Coming soon.')}><Play aria-hidden="true" />Start</Button>
          <Button size="sm" variant="outline" disabled={!canAct} title={reason ?? undefined} onClick={() => setNote(USE_MOCK ? 'Declining isn’t available in this demo. Nothing was sent.' : 'Coming soon.')}>Decline</Button>
          {!canAct && reason && <span className="text-meta text-muted-foreground">{reason}</span>}
          {note && <span role="status" className="text-meta text-muted-foreground">{note}</span>}
        </div>
      )}
    </div>
  )
}

function Bubble({ m, pod }: { m: PodMessage; pod: Pod }) {
  if (m.kind === 'event') return <EventLine m={m} workerId={pod.worker_id} />
  const mine = m.author_kind === 'person'
  const canAct = pod.worker_state === 'RUNNING'
  const reason = canAct ? null : `${pod.worker_name.split(' · ')[0]} is ${STATE_LABEL[pod.worker_state].label.toLowerCase()}, so it can’t start work.`
  return (
    <li className={cn('flex gap-3', mine && 'flex-row-reverse')}>
      {mine ? (
        <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground"><UserRound className="size-4" /></span>
      ) : (
        <WorkerAvatar name={m.author} size="sm" />
      )}
      <div className={cn('flex max-w-[44rem] min-w-0 flex-col gap-1', mine && 'items-end')}>
        <p className="flex flex-wrap items-center gap-x-2 text-meta text-muted-foreground">
          <span className="font-medium text-foreground">{mine ? 'You' : m.author}</span>
          <Timestamp iso={m.at} />
          <span className="rounded-tag bg-muted px-1.5">{m.channel}</span>
        </p>
        <div className={cn('rounded-xl px-4 py-3 text-body whitespace-pre-line', mine ? 'bg-primary text-primary-foreground' : 'border bg-card')}>
          {m.text}
          {m.proposal && <ProposalCard proposal={m.proposal} canAct={canAct} reason={reason} />}
        </div>
      </div>
    </li>
  )
}

function Conversation({ pod }: { pod: Pod }) {
  const [text, setText] = useState('')
  const [messages, setMessages] = useState(pod.messages)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const firstUnread = messages.findIndex((m) => m.unread)
  const off = pod.chat_channel === 'off'

  async function send() {
    setSending(true)
    setError(null)
    try {
      const m = await sendPodMessage(pod.id, text.trim())
      setMessages((xs) => [...xs, m])
      setText('')
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'The message was not sent.')
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="flex flex-col">
      {pod.worker_state !== 'RUNNING' && (
        // Say up front why nothing here can be started, instead of buttons that silently do nothing.
        <div role="status" className="mx-5 mt-5 flex items-center gap-3 rounded-block bg-warning/10 px-4 py-3 text-body text-warning">
          <TriangleAlert className="size-4 shrink-0" aria-hidden="true" />
          <span className="flex-1">This Worker is {STATE_LABEL[pod.worker_state].label.toLowerCase()}. You can read its history, but it can’t start new work.</span>
          <Button asChild variant="outline" size="sm"><Link to={`/workers/${pod.worker_id}?view=runtimes`}>Open runtimes</Link></Button>
        </div>
      )}
      <ol className="flex flex-col gap-5 p-5">
        <li className="text-center text-meta text-muted-foreground">Worker conversation starts here</li>
        {messages.map((m, i) => (
          <div key={m.id} className="contents">
            {i === firstUnread && (
              <li role="separator" className="flex items-center gap-3 text-meta font-medium text-primary">
                <span className="h-px flex-1 bg-primary/30" />New since you were away<span className="h-px flex-1 bg-primary/30" />
              </li>
            )}
            <Bubble m={m} pod={pod} />
          </div>
        ))}
      </ol>
      {off && (
        <div className="mx-5 flex items-center gap-3 rounded-block bg-muted px-4 py-2.5 text-meta">
          <Radio className="size-4 text-muted-foreground" aria-hidden="true" />
          <span className="flex-1">Chat channel off</span>
          <Button asChild variant="outline" size="sm"><Link to={`/workers/${pod.worker_id}`}>Open Worker</Link></Button>
        </div>
      )}
      <form
        className="flex flex-col gap-2 p-5"
        onSubmit={(e) => {
          e.preventDefault()
          if (text.trim() && !off) void send()
        }}
      >
        <Textarea
          value={text}
          onChange={(e) => setText(e.target.value.slice(0, pod.message_limit))}
          placeholder={`To ${pod.worker_name}`}
          aria-label={`Message to ${pod.worker_name}`}
          rows={3}
          disabled={off}
        />
        <div className="flex items-center gap-3">
          <span className="text-meta text-muted-foreground tabular-nums">{formatCount(text.length)} / {formatCount(pod.message_limit)}</span>
          {error && <span role="alert" className="text-meta text-destructive">{error}</span>}
          <Button type="submit" className="ml-auto" disabled={off || sending || !text.trim()} title={off ? 'Chat channel off' : undefined}>
            <Send aria-hidden="true" />
            Send
          </Button>
        </div>
      </form>
    </div>
  )
}

function SettingsList({ pod }: { pod: Pod }) {
  const rows: { label: string; value: React.ReactNode }[] = [
    { label: 'Kind', value: 'My Workers' },
    { label: 'Worker', value: <span className="flex flex-wrap items-center gap-2">{pod.worker_name}<StatusBadge tone={STATE_LABEL[pod.worker_state].tone} icon={null}>{STATE_LABEL[pod.worker_state].label}</StatusBadge><Link to={`/workers/${pod.worker_id}`} className="text-primary-strong underline-offset-4 hover:underline">Open Worker</Link></span> },
    { label: 'Owner', value: pod.owner },
    { label: 'Channels', value: pod.channels.map((c) => `${c.name}${c.state === 'not_reported' ? ' · Not reported' : c.state === 'off' ? ' · Off' : ''}`).join(' / ') },
    { label: 'Message limit', value: `${formatCount(pod.message_limit)} characters` },
    { label: 'Input limit', value: pod.input_limit === null ? <span className="text-muted-foreground">Not reported</span> : formatCount(pod.input_limit) },
    { label: 'Worker conversation', value: pod.conversation },
    { label: 'Started at', value: pod.started_at ? <Timestamp iso={pod.started_at} /> : <span className="text-muted-foreground">Not reported</span> },
    { label: 'Posting', value: pod.posting },
    { label: 'Decisions', value: pod.decisions_mode },
  ]
  return (
    <dl className="divide-y">
      {rows.map((r) => (
        <div key={r.label} className="grid gap-1 px-5 py-3 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-4">
          <dt className="text-meta text-muted-foreground sm:pt-0.5">{r.label}</dt>
          <dd className="min-w-0 text-body">{r.value}</dd>
        </div>
      ))}
    </dl>
  )
}

/** One pod: the conversation with its Worker, the decisions it asked for, and how the pod is set up. */
export function PodPage() {
  const { id = '' } = useParams()
  const scenario = new URLSearchParams(useLocation().search).get('mock')
  const { data, error, pending, refresh } = useResource(`pod:${id}:${scenario}`, (signal) => getPod(id, { signal, scenario }))
  const [tab, setTab] = useState('conversation')

  if (!data) {
    return (
      <PageContainer>
        {error instanceof ApiError && error.status === 404 ? (
          <EmptyState icon={SearchX} title="Pod not found" description={error.message} action={<Button asChild variant="outline"><Link to="/pod">Go to AI Pod</Link></Button>} />
        ) : error ? (
          <ErrorState title="This pod could not be read." message={error.message} onRetry={refresh} retrying={pending} />
        ) : (
          <LoadingRegion label="Loading pod…" className="flex flex-col gap-4"><Skeleton className="h-10 w-1/2 bg-track" /><Skeleton className="h-96 rounded-xl bg-track" /></LoadingRegion>
        )}
      </PageContainer>
    )
  }

  const state = STATE_LABEL[data.worker_state]
  return (
    <PageContainer>
      <PageHeader
        title={data.worker_name}
        crumbs={[{ label: 'AI Pod', to: '/pod' }, { label: data.worker_name }]}
        meta={<span className="flex flex-wrap items-center gap-2">My Workers · {data.owner}<StatusBadge tone={state.tone} icon={null}>Worker · {state.label}</StatusBadge><span className="rounded-tag border px-1.5">Your role · {data.my_role}</span></span>}
      />
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <section className="overflow-hidden rounded-xl border bg-card">
          <TabBar
            label="Pod"
            value={tab}
            onChange={setTab}
            items={[
              { value: 'conversation', label: 'Conversation', icon: MessageSquare, count: data.unread, alert: false },
              { value: 'decisions', label: 'Decisions', icon: Gavel, count: data.decisions_open },
              { value: 'settings', label: 'Settings', icon: Settings },
            ]}
          />
          {tab === 'conversation' && <Conversation pod={data} />}
          {tab === 'decisions' && (data.decisions.length === 0 ? <EmptyState className="m-5" icon={Gavel} title="No decisions waiting" /> : (
            <ul className="divide-y">
              {data.decisions.map((d) => (
                <li key={d.id} className="flex items-center gap-3 px-5 py-3">
                  <Gavel className="size-4 text-muted-foreground" aria-hidden="true" />
                  <span className="min-w-0 flex-1 truncate text-body">{d.title}</span>
                  {d.state === 'open' ? <Button size="sm">Answer</Button> : <StatusBadge tone="neutral" icon={null}>Answered</StatusBadge>}
                </li>
              ))}
            </ul>
          ))}
          {tab === 'settings' && <SettingsList pod={data} />}
        </section>
        <div className="flex flex-col gap-5">
          <Panel id="pod-members" title="Members" icon={Users} count={data.members.length} flush>
            <ul className="divide-y">
              {data.members.map((m) => (
                <li key={m.name} className="flex items-center gap-3 px-5 py-3">
                  {m.kind === 'worker' ? <WorkerAvatar name={m.name} size="sm" /> : <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground"><UserRound className="size-4" /></span>}
                  <div className="min-w-0">
                    <p className="truncate text-body">{m.name}</p>
                    <p className="text-meta text-muted-foreground">{m.role}</p>
                  </div>
                </li>
              ))}
            </ul>
          </Panel>
          <Panel id="pod-channels" title="Channels" icon={Radio} count={data.channels.length} flush>
            <ul className="divide-y">
              {data.channels.map((c) => (
                <li key={c.name} className="flex items-center gap-3 px-5 py-3">
                  <CircleDot className={cn('size-4', c.state === 'on' ? 'text-success' : 'text-muted-foreground')} aria-hidden="true" />
                  <span className="flex-1 text-body">{c.name}</span>
                  <span className="text-meta text-muted-foreground">{c.state === 'on' ? 'On' : c.state === 'off' ? 'Off' : 'Not reported'}</span>
                </li>
              ))}
            </ul>
          </Panel>
        </div>
      </div>
    </PageContainer>
  )
}
