import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { GitBranch, Package, PackageOpen, Search, Send } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import { CopyValue } from '@/components/platform/copy-value'
import { DetailSheet } from '@/components/platform/detail-sheet'
import { Fact, FactList } from '@/components/platform/fact-list'
import { InfoTip } from '@/components/platform/info-tip'
import { ListPager, useListPage } from '@/components/platform/list-pager'
import { NotMeasured, ProductCard } from '@/components/platform/product-card'
import { TabBar } from '@/components/platform/tab-bar'
import { EmptyState, ErrorState, LoadingRegion } from '@/components/platform/states'
import { StatusBadge } from '@/components/platform/status-badge'
import { Timestamp } from '@/components/platform/timestamp'
import { useResource } from '@/hooks/use-resource'
import { getSourcePublication } from '@/lib/api/catalog'
import { USE_MOCK } from '@/lib/api/client'
import { listDrafts, type Draft } from '@/lib/api/compose'
import { acknowledgeDelivery, getCustomerPackages } from '@/lib/api/workers'
import { formatCount, formatRelative } from '@/lib/format'
import { CARD_PAGE } from '@/lib/list-sizes'
import type { CustomerPackage } from '@/lib/types/worker'
import { CustomerPackageStateBadge } from '../registry/customer-packages'

// Ranking by what a Worker has learned: an ordering, not a Learning score.
const rank = (d: Draft) => (d.maturity ? d.maturity.skill_changes * 1000 + d.maturity.claims * 100 + d.maturity.memories : 0)
const GRID = 'grid gap-4 sm:grid-cols-2 xl:grid-cols-3'
const kb = (bytes: number | null) => (bytes === null ? 'Not reported' : `${(bytes / 1024).toFixed(0)} KB`)

function PreparedDetail({ pkg, onChanged }: { pkg: CustomerPackage; onChanged: (p: CustomerPackage) => void }) {
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [shareNote, setShareNote] = useState(false)
  const canShare = pkg.state !== 'PREPARING' && pkg.state !== 'FAILED'
  const canAck = pkg.state === 'SHARED' || pkg.state === 'DOWNLOADED'
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" disabled={!canShare} onClick={() => setShareNote(true)}>Create share link</Button>
        {canAck && !confirming && <Button size="sm" variant="outline" onClick={() => setConfirming(true)}>Record acknowledgement</Button>}
      </div>
      {!canShare && <p className="-mt-4 text-meta text-muted-foreground">{pkg.state === 'FAILED' ? 'Preparation failed. A failed Package cannot be shared.' : 'Available once preparation finishes.'}</p>}
      {shareNote && (
        <Alert><AlertTitle className="text-item">No link was created</AlertTitle><AlertDescription>{USE_MOCK ? 'Share links aren’t available in this demo.' : 'Coming soon.'}</AlertDescription></Alert>
      )}
      {confirming && (
        <div role="group" aria-labelledby="ack-title" className="rounded-xl border p-4">
          <p id="ack-title" className="text-item">Record that {pkg.destination_label ?? 'the customer'} acknowledged Package {pkg.version}?</p>
          <p className="mt-1 text-meta text-muted-foreground">This only records that the customer confirmed receipt. It doesn’t confirm deployment.</p>
          {error && <p className="mt-2 text-meta text-destructive">{error}</p>}
          <div className="mt-3 flex gap-2">
            <Button size="sm" disabled={busy} onClick={async () => { setBusy(true); try { onChanged(await acknowledgeDelivery(pkg.delivery_id)); setConfirming(false) } catch (c) { setError(c instanceof Error ? c.message : 'Acknowledgement could not be recorded.') } finally { setBusy(false) } }}>
              {busy && <Spinner />}Record acknowledgement
            </Button>
            <Button size="sm" variant="outline" disabled={busy} onClick={() => setConfirming(false)}>Cancel</Button>
          </div>
        </div>
      )}
      <FactList>
        <Fact label="State"><CustomerPackageStateBadge state={pkg.state} /></Fact>
        <Fact label="Last evidence">{pkg.last_evidence_at ? <Timestamp iso={pkg.last_evidence_at} /> : 'Not observed'}</Fact>
        <Fact label="Expires">{pkg.expires_at ? <Timestamp iso={pkg.expires_at} /> : 'Not set'}</Fact>
        <Fact label="Size">{kb(pkg.size_bytes)}</Fact>
        <Fact label="Digest"><CopyValue value={pkg.digest} label="digest" /></Fact>
      </FactList>
      {pkg.requirements && (
        <section>
          <h3 className="text-item">Customer requirements</h3>
          <FactList className="mt-2">{Object.entries(pkg.requirements).map(([k, v]) => <Fact key={k} label={k.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase())}>{v}</Fact>)}</FactList>
        </section>
      )}
      <section>
        <h3 className="text-item">Contents</h3>
        <ul className="mt-2 divide-y rounded-xl border">
          {pkg.contents.map((c) => (
            <li key={c.key} className="flex items-center justify-between gap-3 px-4 py-2.5">
              <span className="text-body">{c.label}</span>
              <StatusBadge tone={c.integrity === 'VERIFIED' ? 'success' : 'danger'}>{c.integrity === 'VERIFIED' ? 'Verified' : 'Failed verification'}</StatusBadge>
            </li>
          ))}
        </ul>
      </section>
      <FactList>
        <Fact label="Learning callback">{pkg.callback.configured === 'DISABLED' ? 'Disabled' : 'Enabled'} · {pkg.callback.observed === 'NOT_OBSERVED' ? 'Not observed' : pkg.callback.observed}</Fact>
        <Fact label="Source">{pkg.source.state === 'PUBLISHED' ? <>Published{pkg.source.tag ? <span className="block font-mono text-meta break-all text-muted-foreground">{pkg.source.tag}</span> : null}</> : pkg.source.state.replace(/_/g, ' ').toLowerCase()}</Fact>
      </FactList>
    </div>
  )
}

export function DeliveryPage() {
  const [params, setParams] = useSearchParams()
  const view = params.get('view') === 'delivered' ? 'delivered' : 'prepare'
  const drafts = useResource('drafts', (signal) => listDrafts({ signal }))
  const packages = useResource('customer-packages', (signal) => getCustomerPackages({ signal }))
  const source = useResource('source-publication', (signal) => getSourcePublication({ signal }))
  const [q, setQ] = useState('')
  const [open, setOpen] = useState<CustomerPackage | null>(null)

  const delivered = new Set((packages.data ?? []).map((p) => p.composition_id))
  // A newer revision that is not sealed needs a decision first, so it sorts to the top.
  const stale = (d: Draft) => d.package!.composition_revision < d.revision
  const toPrepare = useMemo(
    () =>
      (drafts.data ?? [])
        .filter((d) => d.status === 'ACTIVE' && d.package?.status === 'DRAFT_READY' && !delivered.has(d.composition_id))
        .filter((d) => !q.trim() || `${d.name} ${d.composition_id}`.toLowerCase().includes(q.trim().toLowerCase()))
        .sort((a, b) => Number(stale(b)) - Number(stale(a)) || rank(b) - rank(a) || (b.maturity?.runs ?? 0) - (a.maturity?.runs ?? 0)),
    [drafts.data, packages.data, q], // eslint-disable-line react-hooks/exhaustive-deps
  )
  const prepared = (packages.data ?? []).filter((p) => !q.trim() || `${p.worker_name} ${p.destination_label ?? ''}`.toLowerCase().includes(q.trim().toLowerCase()))
  const eligibilityKnown = Boolean(packages.data)
  const prepPage = useListPage(toPrepare, CARD_PAGE)
  const donePage = useListPage(prepared, CARD_PAGE)
  // Zero runs means "never ran", which is not a measured zero.
  const fig = (n: number | undefined | null, ran: boolean) => (!ran || n === null || n === undefined ? <NotMeasured reason={ran ? 'Not reported' : 'No runs yet'} /> : formatCount(n))

  return (
    <section aria-label="Customer delivery" className="overflow-hidden rounded-xl border bg-card">
      <div className="flex flex-col gap-3 border-b pr-4 lg:flex-row lg:items-center lg:justify-between">
        <TabBar
          label="Customer delivery"
          className="border-b-0"
          value={view}
          onChange={(v) => setParams(v === 'delivered' ? { view: 'delivered' } : {}, { replace: true, preventScrollReset: true })}
          items={[
            { value: 'prepare', label: 'To prepare', icon: PackageOpen, count: drafts.data && packages.data ? toPrepare.length : undefined },
            { value: 'delivered', label: 'Prepared packages', icon: Send, count: packages.data?.length },
          ]}
        />
        <InputGroup className="mx-4 mb-3 w-auto lg:mx-0 lg:mb-0 lg:w-72">
          <InputGroupAddon><Search aria-hidden="true" /></InputGroupAddon>
          <InputGroupInput type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={view === 'prepare' ? 'Search Worker or id' : 'Search Worker or customer'} aria-label="Search" />
        </InputGroup>
      </div>

      <div className="bg-muted/50 p-5">
        {view === 'prepare' ? (
          drafts.error ? (
            <ErrorState title="Workers with a Package could not be read." message={drafts.error.message} onRetry={drafts.refresh} />
          ) : !drafts.data ? (
            <LoadingRegion label="Reading packaged Workers…" className={GRID}>{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-56 rounded-xl bg-track" />)}</LoadingRegion>
          ) : toPrepare.length === 0 ? (
            <EmptyState icon={PackageOpen} title="Nothing waiting to be prepared" action={<Button asChild variant="outline"><Link to="/packaging">Go to Packaging</Link></Button>} />
          ) : (
            <ul className={GRID}>
              {prepPage.visible.map((d) => {
                const m = d.maturity
                const ran = Boolean(m && m.runs > 0)
                return (
                  <li key={d.composition_id}>
                    <ProductCard
                      hue="teal"
                      icon={Package}
                      status={stale(d) ? <StatusBadge tone="warning">r{d.revision} not sealed</StatusBadge> : undefined}
                      title={d.name}
                      meta={<>r{d.package!.composition_revision} · <span className="font-mono text-[0.75rem]">{d.package!.id.slice(0, 8)}</span> · sealed {formatRelative(d.package!.created_at)}</>}
                      about={d.contents?.context_label ?? d.identity.bounded_scope}
                      href={`/workers/${d.composition_id}?view=delivery`}
                      kpis={[
                        { label: 'Runs', value: ran ? formatCount(m!.runs) : <NotMeasured reason="No runs yet" /> },
                        { label: 'Met DoD', value: fig(m?.runs_met, ran) },
                        { label: 'Memory', value: fig(m?.memories, ran) },
                      ]}
                      footer={
                        <div className="flex w-full items-center justify-end gap-2">
                          {eligibilityKnown ? (
                            <Button asChild size="sm"><Link to={`/customer-delivery/prepare/${d.package!.id}`}><Send aria-hidden="true" />Prepare delivery</Link></Button>
                          ) : (
                            <Button size="sm" disabled title="Reading delivery records…"><Send aria-hidden="true" />Prepare delivery</Button>
                          )}
                        </div>
                      }
                    />
                  </li>
                )
              })}
            </ul>
          )
        ) : packages.error ? (
          <ErrorState title="Delivery records could not be read." message={packages.error.message} onRetry={packages.refresh} />
        ) : !packages.data ? (
          <LoadingRegion label="Reading delivery records…" className={GRID}>{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-56 rounded-xl bg-track" />)}</LoadingRegion>
        ) : prepared.length === 0 ? (
          <EmptyState icon={PackageOpen} title="No customer Packages prepared" />
        ) : (
          <ul className={GRID}>
            {donePage.visible.map((p) => (
              <li key={p.delivery_id}>
                <ProductCard
                  hue="teal"
                  icon={Send}
                  status={<CustomerPackageStateBadge state={p.state} />}
                  title={p.worker_name}
                  meta={<>For {p.destination_label ?? 'a customer not named'} · {p.version}</>}
                  onOpen={() => setOpen(p)}
                  kpis={[
                    { label: 'Size', value: p.size_bytes === null ? <NotMeasured reason="Not reported" /> : kb(p.size_bytes) },
                    { label: 'Verified', value: `${p.contents.filter((c) => c.integrity === 'VERIFIED').length} of ${p.contents.length}` },
                    { label: 'Last evidence', value: p.last_evidence_at ? formatRelative(p.last_evidence_at) : <NotMeasured reason="Not observed" /> },
                  ]}
                  footer={<div className="flex w-full items-center justify-end"><Button size="sm" variant="secondary" onClick={() => setOpen(p)}>Details</Button></div>}
                />
              </li>
            ))}
          </ul>
        )}
      </div>
      <ListPager p={view === 'prepare' ? prepPage : donePage} label="Packages" />
      {source.data && (
        <p className="flex items-center gap-1.5 border-t px-5 py-3 text-meta text-muted-foreground">
          <GitBranch className="size-3.5" aria-hidden="true" />
          Source publication: {source.data.available ? 'available' : 'unavailable'}
          <InfoTip>{source.data.detail}</InfoTip>
        </p>
      )}

      <DetailSheet open={open !== null} onClose={() => setOpen(null)} title={open?.worker_name} description={open ? `For ${open.destination_label ?? 'a customer not named'} · Package ${open.version}` : undefined} width="lg">
        {open && <PreparedDetail pkg={open} onChanged={(p) => { setOpen(p); packages.refresh() }} />}
      </DetailSheet>
    </section>
  )
}
