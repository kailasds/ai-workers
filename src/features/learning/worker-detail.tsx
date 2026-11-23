import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { BookOpen, Building2, CircleCheck, CircleDot, Eye, FileStack, GitPullRequestArrow, Hourglass, Layers, ListChecks, ShieldCheck, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { InfoTip } from '@/components/platform/info-tip'
import { PageContainer } from '@/components/platform/page-container'
import { ROW_PAGE } from '@/lib/list-sizes'
import { PageHeader } from '@/components/platform/page-header'
import { Pager } from '@/components/platform/pager'
import { Panel } from '@/components/platform/panel'
import { EmptyState, LoadingRegion } from '@/components/platform/states'
import { StatusBadge } from '@/components/platform/status-badge'
import { TabBar } from '@/components/platform/tab-bar'
import { Timestamp } from '@/components/platform/timestamp'
import { useResource } from '@/hooks/use-resource'
import { getLearningSummary, type Lesson, type WorkerLearningDetail } from '@/lib/api/learning'
import { formatCount, formatDay } from '@/lib/format'
import { cn } from '@/lib/utils'
import { workerLabel } from './model'
import { CategoryPage } from './category-page'

// What the console reports about one Worker's learning (learning-summary-v1 details): what it
// knows, its Sentinel settings, its lessons and its Skill changes. Shown only for Workers the
// summary holds details for; every other Worker keeps the lifecycle view alone.

const PAGE = ROW_PAGE

/** What it knows: the Enterprise and Application context in use, and what it learned so far. */
export function WhatItKnows({ id, detail, onOpen }: { id: string; detail: WorkerLearningDetail; onOpen?: (tab: 'overview' | 'context') => void }) {
  const l = detail.learned
  return (
    <Panel id="knows" title="What it knows" icon={BookOpen} hue="violet" flush>
      <ul className="divide-y">
        {detail.knows.map((k) => (
          <li key={k.key} className="grid items-center gap-1 px-5 py-3 sm:grid-cols-[12rem_minmax(0,1fr)_auto] sm:gap-4">
            <span className="flex items-center gap-2 text-item">
              {k.key === 'enterprise' ? <Building2 className="size-4 text-muted-foreground" aria-hidden="true" /> : <Layers className="size-4 text-muted-foreground" aria-hidden="true" />}
              {k.label}
            </span>
            <span className="min-w-0 text-body">
              {k.summary} <span className="text-muted-foreground">Version {k.version}, in use since {formatDay(k.in_use_since)}.</span>
              {k.leads_with.length > 0 && <span className="mt-1 block truncate text-meta text-muted-foreground" title={k.leads_with.join(' · ')}>Leads with: {k.leads_with.join(' · ')}</span>}
            </span>
            {onOpen ? <button type="button" onClick={() => onOpen('context')} className="justify-self-end text-meta font-medium text-primary-strong underline-offset-4 hover:underline">Open</button> : <span />}
          </li>
        ))}
        <li className="grid items-center gap-1 px-5 py-3 sm:grid-cols-[12rem_minmax(0,1fr)_auto] sm:gap-4">
          <span className="flex items-center gap-2 text-item"><FileStack className="size-4 text-muted-foreground" aria-hidden="true" />Learned</span>
          <span className="flex flex-wrap items-center gap-x-3 text-body tabular-nums">
            <span>Facts {formatCount(l.facts)}</span>
            <span>Lessons {formatCount(l.lessons_open)} open</span>
            <span>Skills in use {formatCount(l.skills_in_use)}</span>
            <span>Model choices {formatCount(l.model_choices)}</span>
          </span>
          <span className="flex gap-3 justify-self-end">
            <Link to={`/learning/workers/${id}/skill-changes`} className="text-meta text-primary-strong underline-offset-4 hover:underline">Skill changes</Link>
            {onOpen && <button type="button" onClick={() => onOpen('overview')} className="text-meta font-medium text-primary-strong underline-offset-4 hover:underline">Open</button>}
          </span>
        </li>
      </ul>
    </Panel>
  )
}

/** The Worker Sentinel's settings, as its runtime last reported them. */
export function SentinelSettings({ detail }: { detail: WorkerLearningDetail }) {
  return (
    <Panel id="sentinel-settings" title="Sentinel" icon={ShieldCheck} hue="rose">
      <dl className="grid gap-4 sm:grid-cols-3">
        {detail.sentinel.map((s) => (
          <div key={s.label} className="min-w-0">
            <dt className="text-meta text-muted-foreground">{s.label}</dt>
            <dd className="flex items-center gap-1.5 text-item">{s.value ?? 'Not reported'}<InfoTip label={`About ${s.label}`}>{s.note}</InfoTip></dd>
          </div>
        ))}
      </dl>
    </Panel>
  )
}

const LESSON_STATE: Record<Lesson['state'], string> = { open: 'Open', resolved: 'Resolved', dismissed: 'Dismissed' }

/** Lessons: runs that missed their checks, and what the Worker will do about each. */
export function LessonsPanel({ detail }: { detail: WorkerLearningDetail }) {
  const [state, setState] = useState<'all' | Lesson['state']>('all')
  const [page, setPage] = useState(1)
  const [dismissed, setDismissed] = useState<Set<string>>(new Set())
  const lessons = detail.lessons.map((l) => (dismissed.has(l.id) ? { ...l, state: 'dismissed' as const } : l))
  const rows = lessons.filter((l) => state === 'all' || l.state === state)
  const count = (s: Lesson['state']) => lessons.filter((l) => l.state === s).length
  return (
    <section className="overflow-hidden rounded-xl border bg-card">
      <TabBar
        variant="sub"
        label="Lessons"
        value={state}
        onChange={(v) => { setState(v as typeof state); setPage(1) }}
        items={[
          { value: 'all', label: 'All', icon: ListChecks, count: lessons.length },
          { value: 'open', label: 'Open', icon: CircleDot, count: count('open') },
          { value: 'resolved', label: 'Resolved', icon: CircleCheck, count: count('resolved') },
          { value: 'dismissed', label: 'Dismissed', icon: X, count: count('dismissed') },
        ]}
      />
      {rows.length === 0 ? (
        <EmptyState className="m-5" icon={ListChecks} title="No lessons here" />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-5">Lesson</TableHead>
              <TableHead className="w-44">Learned</TableHead>
              <TableHead className="w-28 text-right">Criteria met</TableHead>
              <TableHead className="w-28 pr-5 text-right"><span className="sr-only">Action</span></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.slice((page - 1) * PAGE, page * PAGE).map((l) => (
              <TableRow key={l.id}>
                <TableCell className="max-w-0 pl-5">
                  <span className="flex items-center gap-2" title={`${l.step} · ${l.will_do}`}>
                    <ListChecks className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                    <span className="truncate">{l.title}</span>
                    {state === 'all' && l.state !== 'open' && <StatusBadge tone="neutral" icon={null}>{LESSON_STATE[l.state]}</StatusBadge>}
                  </span>
                </TableCell>
                <TableCell className="whitespace-nowrap"><Timestamp iso={l.learned_at} /></TableCell>
                <TableCell className={cn('text-right tabular-nums', l.criteria_met === 0 && 'text-destructive')}>{l.criteria_met} of {l.criteria_total}</TableCell>
                <TableCell className="pr-5 text-right">
                  {l.state === 'open' && <Button variant="ghost" size="sm" onClick={() => setDismissed((d) => new Set(d).add(l.id))}>Dismiss</Button>}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      {rows.length > PAGE && <div className="border-t px-5 py-3"><Pager page={page} pageSize={PAGE} total={rows.length} onPage={setPage} order="time" label="lessons" /></div>}
    </section>
  )
}

/**
 * One Worker's proposed Skill changes, each with the section it touches and how many runs back it.
 * Falls back to the learning category page for Workers the summary holds no details for.
 */
export function SkillChangesPage() {
  const { id = '' } = useParams()
  const { data, pending } = useResource('learning-summary', (signal) => getLearningSummary({ signal }))
  const [page, setPage] = useState(1)
  const detail = data?.details[id]
  if (!data && pending) {
    return <PageContainer><LoadingRegion label="Loading Skill changes…" className="flex flex-col gap-3"><Skeleton className="h-10 w-1/2 bg-track" /><Skeleton className="h-64 rounded-xl bg-track" /></LoadingRegion></PageContainer>
  }
  if (!detail) return <CategoryPage />
  const sc = detail.skill_changes
  return (
    <PageContainer>
      <PageHeader
        title="Skill changes"
        crumbs={[{ label: 'Learning', to: '/learning' }, { label: workerLabel(id), to: `/learning/workers/${id}` }, { label: 'Skill changes' }]}
        meta={<span className="flex flex-wrap gap-x-4">Source <span className="font-medium text-foreground">{sc.source}</span> · Received <Timestamp iso={sc.received_at} /> · Observations needed <span className="font-medium text-foreground">{sc.observations_needed}</span></span>}
      />
      <Panel id="skill-change-rows" title="Proposed changes" icon={GitPullRequestArrow} hue="rose" count={sc.rows.length} flush>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-5">Skill</TableHead>
              <TableHead>Section</TableHead>
              <TableHead>Change</TableHead>
              <TableHead className="text-right">Runs</TableHead>
              <TableHead>Recorded</TableHead>
              <TableHead className="pr-5 text-right"><span className="sr-only">View</span></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sc.rows.slice((page - 1) * PAGE, page * PAGE).map((r) => (
              <TableRow key={r.id}>
                <TableCell className="pl-5"><span className="flex items-center gap-2"><Hourglass className="size-4 text-destructive" aria-hidden="true" />{r.skill}</span></TableCell>
                <TableCell>{r.section}</TableCell>
                <TableCell>{r.change}</TableCell>
                <TableCell className="text-right tabular-nums">{r.runs}</TableCell>
                <TableCell className="whitespace-nowrap"><Timestamp iso={r.recorded_at} /></TableCell>
                <TableCell className="pr-5 text-right"><Button variant="ghost" size="sm"><Eye aria-hidden="true" />View change</Button></TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {sc.rows.length > PAGE && <div className="border-t px-5 py-3"><Pager page={page} pageSize={PAGE} total={sc.rows.length} onPage={setPage} order="time" label="Skill changes" /></div>}
      </Panel>
    </PageContainer>
  )
}
