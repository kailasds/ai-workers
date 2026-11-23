import { Activity, ArrowUpFromLine, BadgeCheck, Coins, Eye, Gauge, GitMerge, Handshake, Network, ScanSearch, ShieldOff, Trash2, Users, type LucideIcon } from 'lucide-react'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { HUE, type Hue } from '@/components/platform/hue'
import { KpiCard } from '@/components/platform/kpi-card'
import { Panel } from '@/components/platform/panel'
import { StatusBadge } from '@/components/platform/status-badge'
import { Timestamp } from '@/components/platform/timestamp'
import { useResource } from '@/hooks/use-resource'
import { getSentinelFigures } from '@/lib/api/sentinel'
import { ListPager, useListPage } from '@/components/platform/list-pager'
import { ROW_PAGE } from '@/lib/list-sizes'
import { cn } from '@/lib/utils'

// Platform Sentinel figures from the console (platform-sentinel-figures-v1), beside the
// governance actions the demo store replays.

const useFigures = () => useResource('sentinel-figures', (signal) => getSentinelFigures({ signal })).data

/** A titled row of design-system KPI cards (the same Kpi the Home and Worker bands use). */
function KpiSection({ id, icon, hue, title, aside, columns, children }: { id: string; icon: LucideIcon; hue: Hue; title: string; aside?: React.ReactNode; columns: 3 | 4 | 5; children: React.ReactNode }) {
  const Icon = icon
  return (
    <section aria-labelledby={`${id}-title`} className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <span aria-hidden="true" className={cn('grid size-8 shrink-0 place-items-center rounded-block [&>svg]:size-4', HUE[hue].soft, HUE[hue].text)}><Icon /></span>
        <h2 id={`${id}-title`} className="min-w-0 flex-1 text-item">{title}</h2>
        {aside}
      </div>
      <div className={cn('grid gap-3 sm:grid-cols-2', columns === 3 ? 'lg:grid-cols-3' : columns === 4 ? 'xl:grid-cols-4' : 'lg:grid-cols-3 xl:grid-cols-5')}>{children}</div>
    </section>
  )
}

const Card = KpiCard

/** Decision log: what reaches the platform and leaves it, what was sent up, and autonomy decisions. */
export function PlatformFlow() {
  const f = useFigures()
  if (!f) return null
  return (
    <>
      <KpiSection id="flow" icon={Network} hue="rose" title="What reaches the platform and what leaves it" columns={4} aside={<StatusBadge tone={f.chain.verified ? 'success' : 'danger'}>Tamper check · {f.chain.verified ? 'Verified' : 'Broken'} {f.chain.checked} / {f.chain.entries}</StatusBadge>}>
        <Card icon={Users} hue="blue" label="Senders" value={f.flow.senders} caption={f.flow.window} />
        <Card icon={ArrowUpFromLine} hue="violet" label="Learning items received" value={f.flow.learning_received} />
        <Card icon={BadgeCheck} hue="teal" label="Logged decisions" value={f.flow.logged_decisions} caption={f.flow.logged_window} />
        <Card icon={Handshake} hue="amber" label="Items received" value={f.flow.items_received} caption="Sharing · All time" />
      </KpiSection>
      <KpiSection id="sent-up" icon={ArrowUpFromLine} hue="violet" title="Sent up to the platform" columns={4} aside={<span className="text-meta text-muted-foreground">{f.sent_up.window}</span>}>
        <Card icon={ShieldOff} hue="rose" label="Kept out by filters" value={f.sent_up.kept_out} />
        <Card icon={ScanSearch} hue="amber" label="Redactions" value={f.sent_up.redactions} />
        <Card icon={BadgeCheck} hue="teal" label="Approved at origin" value={f.sent_up.approved_at_origin} />
        <Card icon={Handshake} hue="blue" label="Eligible to share" value={f.sent_up.eligible} />
      </KpiSection>
      <KpiSection id="autonomy-decisions" icon={Gauge} hue="cyan" title="Autonomy decisions" columns={3} aside={<span className="text-meta text-muted-foreground">{f.autonomy.window}</span>}>
        <Card icon={GitMerge} hue="teal" label="Promotions" value={f.autonomy.promotions} />
        <Card icon={GitMerge} hue="rose" label="Demotions" value={f.autonomy.demotions} />
        <Card icon={Users} hue="blue" label="Next stage allowed" value={f.autonomy.next_stage_allowed} unit="Workers" />
      </KpiSection>
    </>
  )
}

const WATCH_ICON: Record<string, LucideIcon> = { run_health: Activity, cost: Coins, contradictions: Eye, removals: Trash2 }

/** Policies: what Sentinel watches while recording only. */
export function WatchingPanel() {
  const f = useFigures()
  const pg = useListPage(f?.watching ?? [], ROW_PAGE)
  if (!f) return null
  return (
    <Panel id="watching" title="Watching" icon={Eye} hue="blue" aside={<StatusBadge tone="neutral" icon={null}>Recording only</StatusBadge>} flush>
      <ul className="divide-y">
        {pg.visible.map((w) => {
          const Icon = WATCH_ICON[w.key] ?? Eye
          return (
            <li key={w.key} className="flex items-center gap-3 px-5 py-3.5">
              <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <span className="w-48 shrink-0 text-item">{w.label}</span>
              <span className="min-w-0 flex-1 text-body">{w.value ?? <span className="text-muted-foreground">{w.note}</span>}{w.value && w.note && <span className="text-meta text-muted-foreground"> · {w.note}</span>}</span>
              {w.at && <span className="text-meta text-muted-foreground"><Timestamp iso={w.at} /></span>}
            </li>
          )
        })}
      </ul>
      <ListPager p={pg} label="watched signals" />
    </Panel>
  )
}

/** Sharing: totals across routes, then each Worker pool. */
export function SharingTotals() {
  const f = useFigures()
  const pg = useListPage(f?.sharing.pools ?? [], ROW_PAGE)
  if (!f) return null
  const s = f.sharing
  return (
    <>
      <KpiSection id="sharing-totals" icon={Handshake} hue="teal" title="Sharing between Workers" columns={5} aside={<span className="text-meta text-muted-foreground">All time</span>}>
        <Card icon={BadgeCheck} hue="blue" label="Eligible items" value={s.eligible} />
        <Card icon={ArrowUpFromLine} hue="violet" label="Proposed to pool" value={s.proposed_to_pool} />
        <Card icon={Handshake} hue="teal" label="Agreed by both" value={s.agreed} caption={`${s.agreed_open} open · ${s.agreed_closed} closed`} />
        <Card icon={Network} hue="amber" label="Delivered" value={s.delivered} />
        <Card icon={Activity} hue="cyan" label="Used in runs" value={s.used} />
      </KpiSection>
      <Panel
        id="sharing-pools"
        title="Sharing by Worker pool"
        icon={Users}
        hue="teal"
        count={s.pools.length}
        flush
        aside={
          <>
            <span className="text-meta text-muted-foreground">Pool route · {s.pool_route_proposed} proposed</span>
            <span className="text-meta text-muted-foreground">Direct route · {s.direct_route_proposed} proposed / {s.direct_route_agreed} agreed</span>
            <StatusBadge tone="warning" icon={null}>Suspended {s.suspended} · {s.suspended_by}</StatusBadge>
          </>
        }
      >
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="h-11 pl-5">Worker pool</TableHead>
              {['Eligible', 'Proposed to pool', 'Agreed', 'Suspended', 'Delivered', 'Used in runs'].map((h) => <TableHead key={h} className="h-11 px-4 text-right last:pr-5">{h}</TableHead>)}
            </TableRow>
          </TableHeader>
          <TableBody>
            {pg.visible.map((p) => (
              <TableRow key={p.pool}>
                <TableCell className="py-3.5 pl-5"><span className="flex items-center gap-2.5"><Users className="size-4 text-muted-foreground" aria-hidden="true" />{p.pool}</span></TableCell>
                {[p.eligible, p.proposed, p.agreed, p.suspended, p.delivered, p.used].map((n, i) => <TableCell key={i} className={cn('px-4 py-3.5 text-right tabular-nums last:pr-5', n === 0 && 'text-muted-foreground')}>{n}</TableCell>)}
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <ListPager p={pg} label="Worker pools" />
      </Panel>
    </>
  )
}
