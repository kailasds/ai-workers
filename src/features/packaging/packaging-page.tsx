import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { Package, PackageCheck, PackageOpen, PencilRuler, Rocket, Search, SearchX, Send, TriangleAlert } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group'
import { Skeleton } from '@/components/ui/skeleton'
import { DetailSheet } from '@/components/platform/detail-sheet'
import { Fact, FactList } from '@/components/platform/fact-list'
import { ListPager, useListPage } from '@/components/platform/list-pager'
import { NotMeasured, ProductCard } from '@/components/platform/product-card'
import { EmptyState, ErrorState, LoadingRegion } from '@/components/platform/states'
import { StatusBadge } from '@/components/platform/status-badge'
import { TabBar } from '@/components/platform/tab-bar'
import { useResource } from '@/hooks/use-resource'
import { listDrafts, markPackaged, PACKAGE_PHASES, type Draft } from '@/lib/api/compose'
import { getRuntimeRecords } from '@/lib/api/workers'
import { formatRelative } from '@/lib/format'
import { CARD_PAGE } from '@/lib/list-sizes'
import { startOperation, useOperations, type Operation } from '@/lib/operations'
import { operatingModeLabel, READINESS_SECTIONS } from '@/lib/vocabulary'
import { queueOf } from '../registry/pipeline-model'

// Packaging is one card: four tabs (Ready, Blocked, Packaged, Deployed) with search on the same
// row, then a 3 × 3 grid of cards. "Ready" is what the Home stage tab counts, so the two numbers
// always agree. The state lives in the tab name, so cards carry no "Not sealed" pill.

type Tab = 'ready' | 'blocked' | 'packaged' | 'deployed'
const TABS: Tab[] = ['ready', 'blocked', 'packaged', 'deployed']

function Contents({ d }: { d: Draft }) {
  const c = d.contents
  if (!c) return <p className="text-body text-muted-foreground">Contents show once all checkpoints are confirmed.</p>
  return (
    <FactList>
      <Fact label="Kind of work">{c.context_label ?? d.identity.bounded_scope}</Fact>
      <Fact label="Skills">{c.skills}</Fact>
      <Fact label="Domain languages">{c.languages}</Fact>
      <Fact label="EVALs">{c.evaluations}</Fact>
      <Fact label="Definition of Done">{c.dod_criteria} criteria</Fact>
      <Fact label="Autonomy">{operatingModeLabel(c.operating_mode) ?? 'Operating mode not set'}</Fact>
      <Fact label="Harness">{c.harness || 'Generic runtime'}</Fact>
    </FactList>
  )
}

/** Only states the tab does not already say: a build in progress, or a newer revision not sealed. */
function Status({ d, op }: { d: Draft; op?: Operation }) {
  if (op && (op.state === 'RUNNING' || op.state === 'QUEUED')) return <StatusBadge tone="info" icon={null}>Building · {op.progress}%</StatusBadge>
  if (d.package && d.package.composition_revision < d.revision) return <StatusBadge tone="warning">r{d.revision} not sealed</StatusBadge>
  return null
}

function boxKpis(d: Draft) {
  const c = d.contents
  const v = (n: number | undefined) => (c ? n : <NotMeasured reason="Known once every checkpoint is confirmed" />)
  return [
    { label: 'Skills', value: v(c?.skills) },
    { label: 'DSLs', value: v(c?.languages) },
    { label: 'EVALs', value: v(c?.evaluations) },
    { label: 'DoD', value: v(c?.dod_criteria) },
  ]
}

/** Revision · short id · age: what tells two cards with the same Worker name apart. */
function identifier(d: Draft) {
  const rev = d.package ? d.package.composition_revision : d.revision
  const id = (d.package?.id ?? d.composition_id).slice(0, 8)
  const when = d.package ? `sealed ${formatRelative(d.package.created_at)}` : `composed ${formatRelative(d.updated_at)}`
  return <>r{rev} · <span className="font-mono text-[0.75rem]">{id}</span> · {when}</>
}

const GRID = 'grid gap-4 sm:grid-cols-2 xl:grid-cols-3'

export function PackagingPage() {
  const [params, setParams] = useSearchParams()
  const raw = params.get('queue')
  // Old links: ?queue=work opened the combined "to package" list.
  const tab: Tab = raw === 'work' || !raw ? 'ready' : TABS.includes(raw as Tab) ? (raw as Tab) : 'ready'
  const drafts = useResource('drafts', (signal) => listDrafts({ signal }))
  const records = useResource('runtime-records', (signal) => getRuntimeRecords({ signal }))
  const ops = useOperations()
  const [q, setQ] = useState('')
  const [open, setOpen] = useState<Draft | null>(null)

  const all = useMemo(() => (drafts.data ?? []).filter((d) => d.status === 'ACTIVE'), [drafts.data])
  const recs = records.data ?? []
  const needle = q.trim().toLowerCase()
  const match = (d: Draft) => !needle || `${d.name} ${d.contents?.context_label ?? ''} ${d.identity.bounded_scope} ${d.composition_id}`.toLowerCase().includes(needle)
  const tabOf = (d: Draft): Tab => {
    const queue = queueOf(d, recs)
    if (queue === 'work') return d.issues.length > 0 ? 'blocked' : 'ready'
    return queue
  }
  const inTab = (k: Tab) => all.filter((d) => tabOf(d) === k)
  const rows = inTab(tab).filter(match).sort((a, b) => (b.package?.created_at ?? b.updated_at).localeCompare(a.package?.created_at ?? a.updated_at))
  const page = useListPage(rows, CARD_PAGE)
  const known = Boolean(drafts.data)

  const build = (d: Draft) =>
    startOperation({ key: `build:${d.composition_id}`, label: 'Building Package', subject: d.name, phases: PACKAGE_PHASES, href: '/packaging?queue=packaged', onSucceed: () => { markPackaged(d.composition_id); drafts.refresh() } })

  const action = (d: Draft) => {
    const op = ops.find((o) => o.id === `build:${d.composition_id}`)
    const running = Boolean(op && (op.state === 'RUNNING' || op.state === 'QUEUED'))
    if (tab === 'ready') return <Button size="sm" disabled={running} onClick={() => build(d)}><PackageCheck aria-hidden="true" />Build Package</Button>
    if (tab === 'blocked') return <Button asChild size="sm" variant="outline"><Link to={`/compose/guided/${d.composition_id}`}><PencilRuler aria-hidden="true" />Continue composing</Link></Button>
    const stale = d.package && d.package.composition_revision < d.revision
    return (
      <>
        {stale && <Button size="sm" variant="outline" disabled={running} onClick={() => build(d)}>Build r{d.revision}</Button>}
        <Button asChild size="sm" variant="secondary"><Link to={`/customer-delivery/prepare/${d.package!.id}`}><Send aria-hidden="true" />Prepare delivery</Link></Button>
      </>
    )
  }

  return (
    <section aria-label="Packaging" className="overflow-hidden rounded-xl border bg-card">
      <div className="flex flex-col gap-3 border-b pr-4 lg:flex-row lg:items-center lg:justify-between">
        <TabBar
          label="Packaging queues"
          className="border-b-0"
          value={tab}
          onChange={(v) => setParams(v === 'ready' ? {} : { queue: v }, { replace: true, preventScrollReset: true })}
          items={[
            { value: 'ready', label: 'Ready to package', icon: Package, count: known ? inTab('ready').length : undefined },
            { value: 'blocked', label: 'Blocked', icon: TriangleAlert, count: known ? inTab('blocked').length : undefined },
            { value: 'packaged', label: 'Packaged', icon: PackageCheck, count: known ? inTab('packaged').length : undefined },
            { value: 'deployed', label: 'Deployed', icon: Rocket, count: known ? inTab('deployed').length : undefined },
          ]}
        />
        <InputGroup className="mx-4 mb-3 w-auto lg:mx-0 lg:mb-0 lg:w-72">
          <InputGroupAddon><Search aria-hidden="true" /></InputGroupAddon>
          <InputGroupInput type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, context or id" aria-label="Search Worker, bounded context or id" />
        </InputGroup>
      </div>

      <div className="bg-muted/50 p-5">
        {drafts.error ? (
          <ErrorState title="Could not load Packaging." message="Couldn’t load packages. Try again." onRetry={drafts.refresh} />
        ) : !drafts.data ? (
          <LoadingRegion label="Loading…" className={GRID}>{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-56 rounded-xl bg-track" />)}</LoadingRegion>
        ) : rows.length === 0 ? (
          needle ? (
            <EmptyState icon={SearchX} title="No matches" action={<Button variant="outline" onClick={() => setQ('')}>Clear search</Button>} />
          ) : (
            <EmptyState icon={PackageOpen} title={{ ready: 'Nothing ready to package', blocked: 'Nothing is blocked', packaged: 'No Packages waiting to deploy', deployed: 'No packaged Worker is deployed' }[tab]} />
          )
        ) : (
          <ul className={GRID}>
            {page.visible.map((d) => {
              const op = ops.find((o) => o.id === `build:${d.composition_id}`)
              return (
                <li key={d.composition_id}>
                  <ProductCard
                    hue={tab === 'blocked' ? 'rose' : tab === 'ready' ? 'amber' : tab === 'packaged' ? 'blue' : 'teal'}
                    icon={tab === 'blocked' ? TriangleAlert : tab === 'deployed' ? Rocket : Package}
                    status={tab === 'blocked' ? <StatusBadge tone="warning">{d.issues.length === 1 ? '1 part open' : `${d.issues.length} parts open`}</StatusBadge> : <Status d={d} op={op} />}
                    title={d.name}
                    meta={identifier(d)}
                    about={d.contents?.context_label ?? d.identity.bounded_scope}
                    onOpen={() => setOpen(d)}
                    tags={
                      tab === 'blocked' ? (
                        <ul className="flex w-full flex-col gap-1">
                          {d.issues.slice(0, 2).map((i) => (
                            <li key={i.code} className="flex items-center gap-1.5 text-meta text-muted-foreground">
                              <TriangleAlert className="size-3.5 shrink-0 text-warning" aria-hidden="true" />
                              <span className="truncate"><span className="text-foreground">{READINESS_SECTIONS[i.section] ?? i.section}:</span> {i.message}</span>
                            </li>
                          ))}
                        </ul>
                      ) : undefined
                    }
                    kpis={boxKpis(d)}
                    footer={<div className="flex w-full items-center justify-end gap-2">{action(d)}</div>}
                  />
                </li>
              )
            })}
          </ul>
        )}
      </div>
      <ListPager p={page} label="Packages" />

      <DetailSheet open={open !== null} onClose={() => setOpen(null)} title={open?.name} description={open?.package ? `Sealed Package · r${open.package.composition_revision}` : 'Package contents'}>
        {open && <Contents d={open} />}
      </DetailSheet>
    </section>
  )
}
