import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate, useParams, useSearchParams } from 'react-router'
import { Activity, ArrowLeft, Brain, Ellipsis, Fingerprint, GitBranch, LayoutDashboard, MessageSquare, Monitor, PackageCheck, Pencil, SearchX, Send, Server, ShieldCheck, Sprout, type LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { DetailSheet } from '@/components/platform/detail-sheet'
import { PageContainer } from '@/components/platform/page-container'
import { TabBar } from '@/components/platform/tab-bar'
import { EmptyState, ErrorState, LoadingRegion } from '@/components/platform/states'
import { useResource } from '@/hooks/use-resource'
import { ApiError } from '@/lib/api/client'
import { getWorkerOperations, getWorkerWorkspace } from '@/lib/api/workers'
import type { WorkerOperations, WorkerWorkspace } from '@/lib/types/worker'
import { consoleState } from '../registry/worker-actions'
import { LearningTab } from './brain-tabs'
import { DeliveryTab } from './delivery-tab'
import { KnowledgeTab } from './knowledge-tab'
import { IdentityDetails, PackageTab } from './package-tab'
import { RunsTab } from './runs-tab'
import { RuntimesTab } from './runtimes-tab'
import { SentinelTab } from './sentinel-tab'
import { useComposition } from './use-composition'
import { SimilarWorkers } from './similar-workers'
import { VersionsTab } from './versions-tab'
import { WorkerKpis } from './worker-kpis'
import { MeetingsTab } from './operations'
import { BrainAttention, HowItLearnsButton, HowItLearnsSheet, LearningView, SkillsInProgressPage, useLearningDetail } from './brain-section'
import { BrainMap, type BrainTarget } from './brain-map'
import { SECTION_OF, useWorkerParams, WORKER_SECTIONS, type WorkerSection, type WorkerView } from './use-worker-params'

const SECTION_ICON: Record<WorkerSection, LucideIcon> = { package: LayoutDashboard, runs: Activity, brain: Brain, sentinel: ShieldCheck, runtimes: Server, versions: GitBranch }

const ORIGIN_LABEL: Record<string, string> = { '/dashboard': 'Outcomes', '/workers': 'Home', '/learning': 'Learning', '/sentinel': 'Sentinel' }

function BackLink() {
  const { state } = useLocation() as { state: { from?: string } | null }
  const from = state?.from ?? '/workers'
  const label = ORIGIN_LABEL[from.split('?')[0]] ?? 'Home'
  return (
    <nav aria-label="Breadcrumb">
      <Link to={from} className="inline-flex items-center gap-1.5 rounded-sm text-body font-medium text-primary outline-none hover:underline hover:underline-offset-4 focus-visible:ring-3 focus-visible:ring-ring/50">
        <ArrowLeft className="size-4" aria-hidden="true" />
        {label}
      </Link>
    </nav>
  )
}

function Header({ ws, ops, onIdentity, onView }: { ws: WorkerWorkspace; ops: WorkerOperations | null; onIdentity: () => void; onView: (v: WorkerView) => void }) {
  const navigate = useNavigate()
  const w = ws.worker
  const access = consoleState(w)
  const consoles = ws.runtimes.filter((r) => r.state !== 'TERMINATED').length
  const pkg = ws.composition?.package
  return (
    <header className="flex flex-col gap-3">
      <BackLink />
      <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
        <h1 className="min-w-0 truncate text-page" title={w.name}>{w.name}</h1>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {access.reachable ? (
            <Button><Monitor aria-hidden="true" />Open console</Button>
          ) : (
            <Tooltip>
              <TooltipTrigger asChild>
                <span tabIndex={0} className="rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
                  <Button disabled aria-describedby="console-reason"><Monitor aria-hidden="true" />Open console</Button>
                </span>
              </TooltipTrigger>
              <TooltipContent id="console-reason">{access.reason}</TooltipContent>
            </Tooltip>
          )}
          <Button asChild variant="outline">
            <Link to={`/compose/guided/${w.composition_id}?mode=review`}><Pencil aria-hidden="true" />Edit Worker</Link>
          </Button>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" aria-label={`More actions for ${w.name}`}>
                <Ellipsis aria-hidden="true" />
                More
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-60">
              {consoles > 0 && (
                <DropdownMenuItem onSelect={() => onView('runtimes')}>
                  <Server aria-hidden="true" />
                  All {consoles} {consoles === 1 ? 'console' : 'consoles'}
                </DropdownMenuItem>
              )}
              {ops?.pod && (
                <DropdownMenuItem onSelect={() => navigate(`/pod/${w.composition_id}`)}>
                  <MessageSquare aria-hidden="true" />
                  Open AI Pod{ops.pod.unread > 0 ? ` · ${ops.pod.unread} unread` : ''}
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onSelect={onIdentity}>
                <Fingerprint aria-hidden="true" />
                Identity details
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => navigate(`/learning/workers/${w.composition_id}`)}>
                <Sprout aria-hidden="true" />
                Open in Learning
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => navigate('/packaging')}>
                <PackageCheck aria-hidden="true" />
                Open in Packaging
              </DropdownMenuItem>
              {pkg && (
                <DropdownMenuItem onSelect={() => navigate(`/customer-delivery/prepare/${pkg.id}`)}>
                  <Send aria-hidden="true" />
                  Prepare customer package
                </DropdownMenuItem>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  )
}

function WorkerSkeleton() {
  return (
    <LoadingRegion label="Loading Worker…" className="flex flex-col gap-6">
      <Skeleton className="h-4 w-20 bg-track" />
      <Skeleton className="h-9 w-2/3 max-w-md bg-track" />
      <Skeleton className="h-10 w-full bg-track" />
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_26rem]">
        <Card className="h-80 p-5"><Skeleton className="h-full w-full bg-track" /></Card>
        <Card className="h-80 p-5"><Skeleton className="h-full w-full bg-track" /></Card>
      </div>
    </LoadingRegion>
  )
}

export function WorkerPage() {
  const { id = '' } = useParams()
  const { search, state } = useLocation()
  const { view, run, scenario, update } = useWorkerParams()
  const { data, error, pending, refresh } = useResource(`${id}:${scenario}`, (signal) => getWorkerWorkspace(id, { signal, scenario }))
  const comp = useComposition(id, scenario)
  const opsRead = useResource(`ops:${id}:${scenario}`, (signal) => getWorkerOperations(id, { signal, scenario }))
  const ops = opsRead.data ?? null
  const learning = useLearningDetail(id)
  const [identityOpen, setIdentityOpen] = useState(false)
  const [skillsOpen, setSkillsOpen] = useState(false)
  const [, setParams] = useSearchParams()

  useEffect(() => {
    if (data && !('redirect' in data)) document.title = `${data.worker.name} · AI Worker Platform`
    return () => {
      document.title = 'AI Worker Platform'
    }
  }, [data])

  // A runtime id in the URL lands on its Worker, keeping the query (and where we came from).
  if (data && 'redirect' in data) return <Navigate to={`/workers/${data.redirect}${search}`} state={state} replace />

  const ws = data && !('redirect' in data) ? data : null
  const notFound = error instanceof ApiError && error.status === 404

  if (!ws) {
    return (
      <PageContainer>
        {notFound ? (
          <EmptyState icon={SearchX} title="Worker not found" description={error.message} action={<Button asChild variant="outline"><Link to="/workers">Go to Home</Link></Button>} />
        ) : error ? (
          <ErrorState title="This Worker could not be read." message={error.message} onRetry={refresh} retrying={pending} />
        ) : (
          <WorkerSkeleton />
        )}
      </PageContainer>
    )
  }

  const sectionCounts: Partial<Record<WorkerSection, number>> = {
    versions: ws.versions.length,
    runs: ws.runs.length,
    runtimes: ws.runtimes.length,
  }
  const section = SECTION_OF[view]
  const setView = (v: string) => update({ view: v, run: null }, true)
  // A brain-map step jumps to its section; the two learning steps also focus that board column.
  const goBrain = (t: BrainTarget) => {
    if (t === 'gathering' || t === 'waiting') setParams((p) => { const n = new URLSearchParams(p); n.set('focus', t); return n }, { replace: true, preventScrollReset: true })
    const target = t === 'work' ? 'knows-work' : t === 'judged' ? 'knows-judged' : 'learning-so-far'
    requestAnimationFrame(() => document.getElementById(target)?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }

  return (
    <PageContainer aria-busy={pending}>
      <Header ws={ws} ops={ops} onIdentity={() => setIdentityOpen(true)} onView={setView} />
      <WorkerKpis ws={ws} ops={ops} />

      {/* Six tabs; Brain and Runs switch their own parts with a sub-tab bar inside the section. */}
      <div className="md:hidden">
        <Select value={section} onValueChange={(v) => setView(WORKER_SECTIONS.find((x) => x.value === v)!.view)}>
          <SelectTrigger className="w-full" aria-label="Section"><SelectValue /></SelectTrigger>
          <SelectContent>{WORKER_SECTIONS.map((v) => <SelectItem key={v.value} value={v.value}>{v.label}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      <TabBar
        label="Section"
        className="hidden md:flex"
        value={section}
        onChange={(v) => setView(WORKER_SECTIONS.find((x) => x.value === v)!.view)}
        items={WORKER_SECTIONS.map((v) => ({ value: v.value, label: v.label, icon: SECTION_ICON[v.value], count: sectionCounts[v.value] }))}
      />

      {section === 'runs' && ops && (
        <TabBar label="Runs" variant="sub" className="-mb-2 rounded-xl border" value={view} onChange={setView} items={[{ value: 'runs', label: 'Runs', icon: Activity, count: ws.runs.length }, { value: 'meetings', label: 'Meetings', icon: MessageSquare }]} />
      )}

      <div>
        {view === 'package' && <PackageTab ws={ws} comp={comp} />}
        {(view === 'versions' || view === 'delivery') && (
          <div className="flex flex-col gap-5">
            <VersionsTab ws={ws} />
            <DeliveryTab ws={ws} ops={ops} />
          </div>
        )}
        {view === 'runs' && <RunsTab ws={ws} ops={ops} selected={run} onSelect={(r) => update({ run: r }, r !== null)} />}
        {/* Brain reads as one loop: the map first, then what needs a person, what it knows and what
            it is learning. ?view=brain opens How it learns. */}
        {section === 'brain' && (
          <div className="flex flex-col gap-5">
            <BrainMap runs={ws.runs.length} detail={learning} comp={comp} onGo={goBrain} />
            <BrainAttention detail={learning} onReview={() => setSkillsOpen(true)} />
            <KnowledgeTab comp={comp} />
            {learning ? (
              <LearningView ws={ws} detail={learning} ops={ops} howOpen={view === 'brain'} onHow={(open) => setView(open ? 'brain' : 'knowledge')} />
            ) : (
              <section id="learning-so-far" aria-labelledby="learning-heading" className="flex scroll-mt-6 flex-col gap-3">
                <div className="flex items-center gap-2">
                  <Sprout className="size-5 text-muted-foreground" aria-hidden="true" />
                  <h2 id="learning-heading" className="flex-1 text-section">What it is learning</h2>
                  <HowItLearnsButton onClick={() => setView('brain')} />
                </div>
                <LearningTab ws={ws} ops={ops} />
                <HowItLearnsSheet open={view === 'brain'} onClose={() => setView('knowledge')} ws={ws} detail={null} ops={ops} />
              </section>
            )}
            <SkillsInProgressPage open={skillsOpen} onClose={() => setSkillsOpen(false)} pipeline={learning?.skill_pipeline ?? []} />
          </div>
        )}
        {view === 'sentinel' && <SentinelTab ws={ws} ops={ops} />}
        {view === 'runtimes' && <RuntimesTab ws={ws} ops={ops} />}
        {view === 'meetings' && <MeetingsTab ops={ops} />}
      </div>

      {view === 'versions' && <SimilarWorkers worker={ws.worker} scenario={scenario} />}

      <DetailSheet open={identityOpen} onClose={() => setIdentityOpen(false)} title="Identity details">
        <IdentityDetails ws={ws} onChanged={refresh} />
      </DetailSheet>
    </PageContainer>
  )
}
