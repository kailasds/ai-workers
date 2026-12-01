import { useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router'
import { BadgeCheck, BookOpen, Boxes, Cable, ChevronDown, ChevronRight, CircleCheck, CircleMinus, CircleX, FileSearch, Hammer, ListChecks, Search, Send, ShieldCheck } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from '@/components/ui/skeleton'
import { CopyValue } from '@/components/platform/copy-value'
import { Fact, FactList } from '@/components/platform/fact-list'
import { IconTile } from '@/components/platform/icon-tile'
import { PageContainer } from '@/components/platform/page-container'
import { PageHeader } from '@/components/platform/page-header'
import { Pager } from '@/components/platform/pager'
import { SectionNav } from '@/components/platform/section-nav'
import { TabBar } from '@/components/platform/tab-bar'
import { EmptyState, ErrorState, LoadingRegion } from '@/components/platform/states'
import { StatusBadge } from '@/components/platform/status-badge'
import { formatDay } from '@/lib/format'
import { useResource } from '@/hooks/use-resource'
import { getConformanceReports, getHarnesses, getSdkDocs } from '@/lib/api/catalog'
import type { ConformanceReport, Harness } from '@/lib/types/catalog'
import { cn } from '@/lib/utils'
import { SdkBlockView } from './sdk-blocks'
import { InfoTip } from '@/components/platform/info-tip'
import { ListPager, useListPage } from '@/components/platform/list-pager'
import { ROW_PAGE } from '@/lib/list-sizes'

const VIEWS = [
  { value: 'catalogue', label: 'Catalogue', to: '/harnesses', icon: Boxes },
  { value: 'certify', label: 'Certification guide', to: '/harnesses/certify', icon: BadgeCheck },
  { value: 'conformance', label: 'Conformance', to: '/harnesses/conformance', icon: ListChecks },
  { value: 'sdk', label: 'SDK reference', to: '/harnesses/sdk/overview', icon: BookOpen },
]

// Harnesses is its own main menu: one header, its sections as pills; a detail page adds a breadcrumb.
function Layout({ view, children, title = 'Harnesses', crumbs }: { view: string; children: React.ReactNode; title?: string; crumbs?: { label: string; to?: string }[] }) {
  const navigate = useNavigate()
  return (
    <PageContainer>
      <PageHeader crumbs={crumbs} title={title} />
      {/* Page areas read as tabs (the shared TabBar), not a segmented pill control. */}
      {view && <TabBar label="Harnesses" value={view} onChange={(v) => navigate(VIEWS.find((x) => x.value === v)!.to)} items={VIEWS} />}
      {children}
    </PageContainer>
  )
}

function useCatalogue() {
  return useResource('harnesses', (signal) => getHarnesses({ signal }))
}

/** Certification is evidence: a passed report plus a recorded certification by a different person. */
function certification(h: Harness) {
  const c = h.conformance
  if (!c) return { tone: 'neutral' as const, label: 'Not checked' }
  if (c.state === 'admitted' && c.admitted_at) return { tone: 'success' as const, label: `Certified · ${formatDay(c.admitted_at)}${c.admitted_by ? ` · ${c.admitted_by.replace(/^user:/, '')}` : ''}` }
  if (c.state === 'admitted') return { tone: 'warning' as const, label: 'Certification record missing' }
  if (c.state === 'checked') return { tone: 'neutral' as const, label: 'Passed · certification pending' }
  return { tone: 'danger' as const, label: 'Failed conformance' }
}

function Loading() {
  return <LoadingRegion label="Reading the harness catalogue…" className="flex flex-col gap-3"><Skeleton className="h-24" /><Skeleton className="h-24" /></LoadingRegion>
}

export function HarnessCataloguePage() {
  const { data, error, refresh } = useCatalogue()
  const pg = useListPage(data?.harnesses ?? [], ROW_PAGE)
  return (
    <Layout view="catalogue">
      {error ? <ErrorState title="Could not load the harness catalogue." message={error.message} onRetry={refresh} /> : !data ? <Loading /> : data.harnesses.length === 0 ? (
        <EmptyState icon={Cable} title="No harnesses registered" action={<Button asChild variant="outline"><Link to="/harnesses/sdk/quick-start">Quick start</Link></Button>} />
      ) : (
        <Card className="gap-0 py-0">
          <ul className="divide-y">
            {pg.visible.map((h) => {
              const cert = certification(h)
              return (
                <li key={h.key}>
                  <Link to={`/harnesses/${h.key}`} className="flex items-start gap-4 px-5 py-5 outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset">
                    <IconTile icon={Cable} />
                    <span className="min-w-0 flex-1">
                      <span className="block text-item" title={h.summary}>{h.display_name}</span>
                      <span className="mt-0.5 block text-meta text-muted-foreground">{h.manifest ? `v${h.manifest.version} · ${h.manifest.stages.length} ${h.manifest.stages.length === 1 ? 'stage' : 'stages'} · ` : 'No manifest recorded · '}{h.vendor}</span>
                      <span className="mt-3 flex flex-wrap gap-2">
                        <StatusBadge tone={cert.tone}>{cert.label}</StatusBadge>
                        <StatusBadge tone="neutral" icon={null}>{h.availability === 'available' ? 'Ready to use' : h.availability === 'recipe_only' ? 'Recipe only' : 'Planned'}</StatusBadge>
                      </span>
                    </span>
                    <span className="hidden text-right sm:block">
                      <span className="block text-item tabular-nums">{h.used_by ?? '—'}</span>
                      <span className="block text-meta text-muted-foreground">{h.used_by === null ? 'Usage not reported' : 'Workers'}</span>
                    </span>
                    <ChevronRight className="mt-1 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  </Link>
                </li>
              )
            })}
          </ul>
          <ListPager p={pg} label="harnesses" />
        </Card>
      )}
      {data?.common_trade_offs.map((t) => <p key={t} className="text-meta text-muted-foreground">{t}</p>)}
    </Layout>
  )
}

export function HarnessPage() {
  const { key = '' } = useParams()
  const { data, error, refresh } = useCatalogue()
  const h = data?.harnesses.find((x) => x.key === key)
  const crumbs = [{ label: 'Harnesses', to: '/harnesses' }, { label: h?.display_name ?? key }]
  if (error) return <Layout view="" crumbs={crumbs}><ErrorState title="Could not load this harness." message={error.message} onRetry={refresh} /></Layout>
  if (!data) return <Layout view="" crumbs={crumbs}><Loading /></Layout>
  if (!h) return <Layout view="" crumbs={crumbs}><EmptyState icon={FileSearch} title="Harness not found" /></Layout>
  const m = h.manifest
  const cert = certification(h)
  return (
    <Layout view="" title={h.display_name} crumbs={crumbs}>
      <p className="-mt-2 text-body text-muted-foreground">{m ? `v${m.version} · ${m.vendor}` : h.vendor} · <StatusBadge tone={cert.tone}>{cert.label}</StatusBadge></p>
      {!m ? <EmptyState icon={FileSearch} title="No manifest recorded" /> : (
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_22rem]">
          <div className="flex min-w-0 flex-col gap-6">
            <Card className="gap-0 py-0">
              <CardHeader className="border-b py-5"><CardTitle>Stages</CardTitle></CardHeader>
              <ol className="divide-y">
                {m.stages.map((s, i) => (
                  <li key={s.key} className="flex gap-4 px-5 py-4">
                    <span className="grid size-6 shrink-0 place-items-center rounded-full bg-muted text-meta tabular-nums">{i + 1}</span>
                    <span className="min-w-0">
                      <span className="block text-item">{s.title} <span className="font-normal text-muted-foreground">· {s.pipeline}</span></span>
                      <span className="block text-meta text-muted-foreground">Adds {s.adds.charAt(0).toLowerCase() + s.adds.slice(1)}</span>
                      {s.produces.length > 0 && <span className="mt-1 block text-meta text-muted-foreground">Reports {s.produces.join(', ')}</span>}
                    </span>
                  </li>
                ))}
              </ol>
            </Card>
            <Card className="gap-0 py-0">
              <CardHeader className="border-b py-5"><CardTitle>Evidence metrics</CardTitle></CardHeader>
              <ul className="divide-y">
                {m.evidence_metrics.map((e) => (
                  <li key={e.id} className="px-5 py-3.5">
                    <span className="block text-item">{e.title} <span className="font-normal text-muted-foreground">· {e.type}{e.higher_is_better ? ', higher is better' : ''}</span></span>
                    <span className="block text-meta text-muted-foreground">{e.description}</span>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
          <div className="flex flex-col gap-6">
            <Card className="gap-0 p-5">
              <h2 className="text-item">Overview</h2>
              <FactList className="mt-3">
                <Fact label="Key" className="sm:grid-cols-[7rem_minmax(0,1fr)]"><span className="font-mono text-meta">{h.key}</span></Fact>
                <Fact label="Worker types" className="sm:grid-cols-[7rem_minmax(0,1fr)]">{m.worker_types.join(', ')}</Fact>
                <Fact label="Contract" className="sm:grid-cols-[7rem_minmax(0,1fr)]">v{m.contract.major} · minors {m.contract.minors.join(', ')}</Fact>
                <Fact label="Serves" className="sm:grid-cols-[7rem_minmax(0,1fr)]"><span className="font-mono text-meta">{m.serve.bind}:{m.serve.port}{m.serve.base_path}</span></Fact>
                <Fact label="Image" className="sm:grid-cols-[7rem_minmax(0,1fr)]">{h.image_pin.digest ? <CopyValue value={h.image_pin.digest} label="image digest" /> : 'No image pinned in this environment'}</Fact>
                <Fact label="Licence" className="sm:grid-cols-[7rem_minmax(0,1fr)]">{m.licence}</Fact>
              </FactList>
            </Card>
            <Card className="gap-0 p-5">
              <h2 className="text-item">Runtime needs</h2>
              <FactList className="mt-3">
                <Fact label="CPU" className="sm:grid-cols-[7rem_minmax(0,1fr)]">{m.resources.cpu / 1024} vCPU</Fact>
                <Fact label="Memory" className="sm:grid-cols-[7rem_minmax(0,1fr)]">{m.resources.memory_mib / 1024} GiB</Fact>
                <Fact label="Storage" className="sm:grid-cols-[7rem_minmax(0,1fr)]">{m.resources.ephemeral_storage_gib} GiB</Fact>
                <Fact label="Sidecars" className="sm:grid-cols-[7rem_minmax(0,1fr)]">{m.sidecars.join(', ') || 'None'}</Fact>
                <Fact label="Egress" className="sm:grid-cols-[7rem_minmax(0,1fr)]">{[m.egress.model_gateway && 'Model gateway', ...m.egress.package_mirrors.map((p) => `${p} mirror`), ...m.egress.other].filter(Boolean).join(', ') || 'None'}</Fact>
                <Fact label="Events" className="sm:grid-cols-[7rem_minmax(0,1fr)]">{m.events.core_count} core · {m.events.extensions.length} extensions</Fact>
              </FactList>
            </Card>
          </div>
        </div>
      )}
    </Layout>
  )
}

const CERTIFY_STEPS = [
  { title: 'Build', who: 'Harness team', what: 'write the run function and manifest, build the image', icon: Hammer, text: 'Write the run function and the manifest with the Python SDK, then build the image.', link: { label: 'Quick start', to: '/harnesses/sdk/quick-start' } },
  { title: 'Check', who: 'Harness team', what: 'run the conformance suite against the image', icon: ListChecks, text: 'Run the conformance suite against the built image. Every check is listed in the SDK reference.', link: { label: 'Conformance checks', to: '/harnesses/sdk/conformance' } },
  { title: 'Review', who: 'Harness team', what: 'read the report; fix and re-run anything that failed', icon: Search, text: 'Read the report. Fix anything that failed and run the suite again; only a passing report can be certified.', link: null },
  { title: 'Request certification', who: 'Harness team', what: 'send the report to a maintainer yourself', icon: Send, text: 'Send the passing report to a maintainer yourself. You cannot certify your own report.', link: null },
  { title: 'Certify', who: 'Maintainer', what: 're-checks the same image and records who certified it', icon: ShieldCheck, text: 'A maintainer re-checks the same image and confirms. The platform records who certified it and when.', link: null },
]

function nextStep(h: Harness) {
  const c = h.conformance
  if (!c) return { text: 'Run the conformance suite against its image.', action: { label: 'View instructions', to: '/harnesses/sdk/conformance' } }
  if (c.state === 'admitted') return { text: 'Nothing to do for this version.', action: { label: 'View report', to: `/harnesses/conformance/${c.report_id}` } }
  if (c.state === 'checked') return { text: 'Send the report to a maintainer to certify.', action: { label: 'View report', to: `/harnesses/conformance/${c.report_id}` } }
  return { text: 'Fix the failed checks and run the suite again.', action: { label: 'View report', to: `/harnesses/conformance/${c.report_id}` } }
}

export function CertifyPage() {
  const { data } = useCatalogue()
  const [open, setOpen] = useState<number | null>(0)
  return (
    <Layout view="certify">
      <Card className="gap-0 py-0">
        <CardHeader className="border-b py-5">
          <div className="flex items-center gap-3"><IconTile icon={ShieldCheck} size="sm" /><CardTitle>Certify a harness</CardTitle></div>
        </CardHeader>
        <ol className="divide-y">
          {CERTIFY_STEPS.map((s, i) => (
            <li key={s.title}>
              <button type="button" onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i} className="flex w-full items-center gap-4 px-5 py-4 text-left outline-none hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset">
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary text-meta text-primary-foreground tabular-nums">{i + 1}</span>
                <s.icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="block text-item">{s.title}</span>
                  <span className="block text-meta text-muted-foreground">{s.who} · {s.what}</span>
                </span>
                <ChevronDown className={cn('size-4 shrink-0 text-muted-foreground transition-transform', open === i && 'rotate-180')} aria-hidden="true" />
              </button>
              {open === i && (
                <div className="flex flex-wrap items-center gap-3 px-5 pb-4 pl-[4.75rem]">
                  <p className="min-w-0 flex-1 text-body">{s.text}</p>
                  {s.link && <Button asChild variant="outline" size="sm"><Link to={s.link.to}>{s.link.label}</Link></Button>}
                </div>
              )}
            </li>
          ))}
        </ol>
      </Card>
      <Card className="gap-0 py-0">
        <CardHeader className="border-b py-5">
          <div className="flex items-center gap-3"><IconTile icon={BadgeCheck} size="sm" /><CardTitle className="flex items-center gap-1.5">Harness status<InfoTip label="About certification">Compose shows each version’s state. It does not refuse an uncertified version yet. Conformance is evidence, not a security boundary: the Worker’s isolation holds whether or not a harness passed.</InfoTip></CardTitle></div>
        </CardHeader>
        <ul className="divide-y">
          {(data?.harnesses ?? []).map((h) => {
            const cert = certification(h)
            const next = nextStep(h)
            return (
              <li key={h.key} className="grid items-center gap-3 px-5 py-3.5 md:grid-cols-[minmax(0,1.4fr)_8rem_10rem_minmax(0,1.6fr)_auto]">
                <span className="flex min-w-0 items-center gap-3"><Cable className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" /><span className="truncate text-item">{h.display_name}</span></span>
                <span className="font-mono text-meta text-muted-foreground">{h.manifest?.version ?? '?'}</span>
                <span><StatusBadge tone={cert.tone}>{h.conformance?.state === 'admitted' ? 'Certified' : cert.label}</StatusBadge></span>
                <span className="text-meta text-muted-foreground">{next.text}</span>
                <Button asChild variant="outline" size="sm"><Link to={next.action.to}>{next.action.label}</Link></Button>
              </li>
            )
          })}
        </ul>
      </Card>
    </Layout>
  )
}

function reportBadge(r: ConformanceReport) {
  if (r.state === 'certified') return <StatusBadge tone="success">Certified · {formatDay(r.certified_at!)} · {r.certified_by}</StatusBadge>
  if (r.state === 'passed') return <span className="flex flex-wrap gap-2"><StatusBadge tone="success" icon={null}>Conformance passed</StatusBadge><StatusBadge tone="neutral">Certification pending</StatusBadge></span>
  return <StatusBadge tone="danger">Failed conformance</StatusBadge>
}

const REPORT_PAGE = ROW_PAGE

export function ConformancePage() {
  const { data, error, refresh } = useResource('conformance-reports', (signal) => getConformanceReports({ signal }))
  const [page, setPage] = useState(1)
  const rows = data?.reports ?? []
  return (
    <Layout view="conformance">
      {error ? <ErrorState title="Could not load conformance reports." message={error.message} onRetry={refresh} /> : !data ? <Loading /> : rows.length === 0 ? <EmptyState icon={FileSearch} title="No conformance reports yet" /> : (
        <Card className="gap-0 py-0">
          <ul className="divide-y">
            {rows.slice((page - 1) * REPORT_PAGE, page * REPORT_PAGE).map((r) => (
              <li key={r.report_id}>
                <Link to={`/harnesses/conformance/${r.report_id}`} className="flex flex-wrap items-center gap-4 px-5 py-4 outline-none hover:bg-muted/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset">
                  <BadgeCheck className="size-5 text-muted-foreground" aria-hidden="true" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-item">{r.harness} <span className="font-normal text-muted-foreground">· v{r.version}</span></span>
                    <span className="block text-meta text-muted-foreground tabular-nums">{r.passed}/{r.passed + r.failed} checks passed · {r.failed} failed · {r.not_applicable} not applicable · checked {formatDay(r.checked_at)}</span>
                  </span>
                  {reportBadge(r)}
                  <ChevronRight className="size-4 text-muted-foreground" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
          {rows.length > REPORT_PAGE && <div className="border-t px-5 py-3"><Pager page={page} pageSize={REPORT_PAGE} total={rows.length} onPage={setPage} order="time" label="reports" /></div>}
        </Card>
      )}
    </Layout>
  )
}

const RESULT = {
  passed: { icon: CircleCheck, className: 'text-success', label: 'Passed' },
  failed: { icon: CircleX, className: 'text-destructive', label: 'Failed' },
  not_applicable: { icon: CircleMinus, className: 'text-muted-foreground', label: 'Not applicable' },
} as const

export function ConformanceReportPage() {
  const { reportId = '' } = useParams()
  const { data } = useResource('conformance-reports', (signal) => getConformanceReports({ signal }))
  const r = data?.reports.find((x) => x.report_id === reportId)
  const groups = r ? [...new Set(r.checks.map((c) => c.group))] : []
  return (
    <Layout view="" title="Conformance report" crumbs={[{ label: 'Harnesses', to: '/harnesses' }, { label: 'Conformance', to: '/harnesses/conformance' }, { label: r ? `${r.harness} v${r.version}` : reportId }]}>
      {!data ? <Loading /> : !r ? <EmptyState icon={FileSearch} title="No report recorded for this id" /> : (
        <>
          <Card className="gap-0 p-6">
            <FactList>
              <Fact label="Harness">{r.harness} · v{r.version}</Fact>
              <Fact label="Verdict">{reportBadge(r)}</Fact>
              <Fact label="Checks"><span className="tabular-nums">{r.passed} passed · {r.failed} failed · {r.not_applicable} not applicable</span></Fact>
              <Fact label="Checked">{formatDay(r.checked_at)}</Fact>
              <Fact label="Report"><CopyValue value={r.report_id} label="report id" /></Fact>
            </FactList>
          </Card>
          <div className="grid gap-4 lg:grid-cols-2">
            {groups.map((g) => (
              <Card key={g} className="gap-0 py-0">
                <h2 className="flex items-center gap-2 border-b px-5 py-3.5 text-item"><BadgeCheck className="size-4 text-primary" aria-hidden="true" />{g}</h2>
                <ul className="divide-y">
                  {r.checks.filter((c) => c.group === g).map((c) => {
                    const res = RESULT[c.result]
                    return (
                      <li key={c.name} className="flex items-center gap-3 px-5 py-3" title={c.description}>
                        <res.icon className={cn('size-4 shrink-0', res.className)} aria-hidden="true" />
                        <span className="min-w-0 flex-1 text-body">{c.name}</span>
                        <span className="text-meta text-muted-foreground">{res.label}</span>
                      </li>
                    )
                  })}
                </ul>
              </Card>
            ))}
          </div>
        </>
      )}
    </Layout>
  )
}

export function SdkPage() {
  const { page = 'overview' } = useParams()
  const navigate = useNavigate()
  const { data, error, refresh } = useResource('sdk-docs', (signal) => getSdkDocs({ signal }))
  if (error) return <Layout view="sdk"><ErrorState title="Could not load the SDK reference." message={error.message} onRetry={refresh} /></Layout>
  if (!data) return <Layout view="sdk"><Loading /></Layout>
  const pages = data.pages
  const index = pages.findIndex((p) => p.key === page)
  if (index < 0) return <Navigate to="/harnesses/sdk/overview" replace />
  const current = pages[index]
  return (
    <Layout view="sdk">
      <div className="grid items-start gap-8 md:grid-cols-[13rem_minmax(0,1fr)]">
        <SectionNav className="md:hidden" value={page} onChange={(v) => navigate(`/harnesses/sdk/${v}`)} items={pages.map((p) => ({ value: p.key, label: p.title }))} />
        <nav aria-label="SDK reference" className="hidden flex-col gap-4 md:flex">
          {data.groups.map((g) => (
            <div key={g}>
              <p className="text-overline text-muted-foreground">{g}</p>
              <ul className="mt-1">
                {pages.filter((p) => p.group === g).map((p) => (
                  <li key={p.key}><Link to={`/harnesses/sdk/${p.key}`} aria-current={p.key === page ? 'page' : undefined} className={p.key === page ? 'block rounded-md bg-accent px-2 py-1.5 text-body font-medium' : 'block rounded-md px-2 py-1.5 text-body text-muted-foreground hover:bg-muted/60 hover:text-foreground'}>{p.title}</Link></li>
                ))}
              </ul>
            </div>
          ))}
          <p className="font-mono text-meta text-muted-foreground">{data.contract}</p>
        </nav>
        <Card className="gap-5 p-6">
          <div className="flex items-center gap-3">
            <IconTile icon={BookOpen} size="sm" />
            <h2 className="flex min-w-0 items-center gap-1.5 text-section">{current.title}<InfoTip label={`About ${current.title}`}>{current.lede}</InfoTip></h2>
          </div>
          {current.blocks.map((b, i) => <SdkBlockView key={i} block={b} />)}
          <div className="flex justify-between border-t pt-4">
            {index > 0 ? <Button asChild variant="ghost" size="sm"><Link to={`/harnesses/sdk/${pages[index - 1].key}`}>← {pages[index - 1].title}</Link></Button> : <span />}
            {index < pages.length - 1 && <Button asChild variant="ghost" size="sm"><Link to={`/harnesses/sdk/${pages[index + 1].key}`}>{pages[index + 1].title} →</Link></Button>}
          </div>
        </Card>
      </div>
    </Layout>
  )
}
