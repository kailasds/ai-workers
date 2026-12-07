import { Fragment, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Building2,
  ChevronDown,
  ChevronRight,
  CircleCheck,
  CircleDashed,
  Columns3,
  FileText,
  Filter,
  GitFork,
  GitPullRequestArrow,
  GraduationCap,
  History,
  Layers,
  Hourglass,
  List,
  ListChecks,
  Network,
  Route,
  Scale,
  Wrench,
  type LucideIcon,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { CopyValue } from '@/components/platform/copy-value'
import { DetailSheet } from '@/components/platform/detail-sheet'
import { HUE, HueTile, type Hue } from '@/components/platform/hue'
import { InfoTip } from '@/components/platform/info-tip'
import { ListPager, useListPage } from '@/components/platform/list-pager'
import { ROW_PAGE } from '@/lib/list-sizes'
import { Panel } from '@/components/platform/panel'
import { EmptyState } from '@/components/platform/states'
import { StatusBadge } from '@/components/platform/status-badge'
import { TabBar } from '@/components/platform/tab-bar'
import { formatCount, formatDay } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { LearnedItem, LearnedKind, WorkerLearningDetail } from '@/lib/api/learning'
import { LessonsPanel } from './worker-detail'
import { countStates, LearningFlow } from './learning-flow'

// "Learning so far" for one Worker: every learned item on a board by state (or a list), with the
// detail panel the console opens for each; then lessons, Skills in use and context.

const KIND: Record<LearnedKind, { label: string; plural: string; icon: LucideIcon; hue: Hue; about: string }> = {
  fact: { label: 'Fact', plural: 'Facts', icon: FileText, hue: 'blue', about: 'Something true about the domain, used on every run' },
  technique: { label: 'Technique', plural: 'Techniques', icon: Layers, hue: 'violet', about: 'Domain knowledge the Worker draws on' },
  pattern: { label: 'Pattern', plural: 'Patterns', icon: Network, hue: 'teal', about: 'A way of working that kept succeeding' },
  enterprise_context: { label: 'Enterprise context', plural: 'Enterprise context', icon: Building2, hue: 'amber', about: 'What the company supplied about itself: its rules, terms and processes' },
  model_choice: { label: 'Model choice', plural: 'Model choices', icon: Route, hue: 'cyan', about: 'Which model handles which kind of step' },
  experience: { label: 'Experience', plural: 'Experiences', icon: History, hue: 'cyan', about: 'What happened on one run, saved so later runs can draw on it' },
  skill_change: { label: 'Skill change', plural: 'Skill changes', icon: GitPullRequestArrow, hue: 'amber', about: 'A change the Worker proposes to one of its Skills' },
  application_context: { label: 'Application context', plural: 'Application context', icon: BookOpen, hue: 'rose', about: 'What was supplied about one application, built on the Enterprise context' },
}
const KIND_ORDER: LearnedKind[] = ['fact', 'experience', 'model_choice', 'technique', 'application_context', 'enterprise_context', 'pattern', 'skill_change']

const STATE: Record<LearnedItem['state'], { label: string; tone: 'success' | 'neutral' | 'warning'; ring: string }> = {
  approved: { label: 'Approved', tone: 'success', ring: 'border-solid' },
  waiting: { label: 'Waiting for Sentinel', tone: 'warning', ring: 'border-dashed' },
  gathering: { label: 'Gathering evidence', tone: 'neutral', ring: 'border-dotted' },
}

const runs = (i: LearnedItem) => (i.source_runs === null ? 'Supplied' : `${i.source_runs} source ${i.source_runs === 1 ? 'run' : 'runs'}`)

/** The detail panel for one learned item. */
export function ItemSheet({ item, onClose }: { item: LearnedItem | null; onClose: () => void }) {
  return (
    <DetailSheet open={item !== null} onClose={onClose} title={item?.title ?? ''} description={item ? KIND[item.kind].label : undefined}>
      {item && (
        <div className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge tone={STATE[item.state].tone}>{STATE[item.state].label}</StatusBadge>
            <span className="text-meta text-muted-foreground">{item.evidence}</span>
          </div>
          {[
            ['What this is', item.what],
            ['Where it came from', item.where],
          ].map(([h, t]) => (
            <section key={h} className="flex flex-col gap-1 border-b pb-4">
              <h3 className="text-item">{h}</h3>
              <p className="text-body text-muted-foreground">{t}</p>
            </section>
          ))}
          {item.runs.length > 0 && (
            <section className="flex flex-col gap-1.5 border-b pb-4">
              <h3 className="text-item">Which runs</h3>
              <ul className="flex flex-col gap-1">
                {item.runs.map((r) => (
                  <li key={r.at} className="text-body"><span className="text-primary-strong underline underline-offset-4">Run · {formatDay(r.at)}</span> <span className="text-muted-foreground">{r.verdict} · {r.minutes} min</span></li>
                ))}
              </ul>
              {item.runs_total && <p className="text-meta text-muted-foreground">Runs {item.runs_total} · Listed {item.runs.length}</p>}
            </section>
          )}
          <section className="flex flex-col gap-1 border-b pb-4">
            <h3 className="text-item">What it changed</h3>
            <p className="text-body text-muted-foreground">{item.changed}</p>
          </section>
          <section className="flex flex-col gap-1">
            <h3 className="text-item">What it needs next</h3>
            <p className="text-body text-muted-foreground">{item.next}</p>
            <p className="text-meta text-muted-foreground">{item.applied}</p>
          </section>
          <p className="flex items-center gap-2 text-meta text-muted-foreground">Item ID <CopyValue value={item.id} label="item ID" /></p>
        </div>
      )}
    </DetailSheet>
  )
}



/**
 * The journey a learned item takes, left to right like the learning flow above it: gathering
 * evidence, waiting for Sentinel, approved. The columns are the states, so no state filter is needed.
 */
const COLUMNS: { state: LearnedItem['state']; label: string; icon: LucideIcon; about: string }[] = [
  { state: 'gathering', label: 'Gathering evidence', icon: CircleDashed, about: 'Seen in runs, but not yet confirmed by enough certified runs. It does not change how the Worker runs.' },
  { state: 'waiting', label: 'Waiting for Sentinel', icon: Hourglass, about: 'Confirmed by enough runs. Sentinel decides whether the Worker may use it.' },
  { state: 'approved', label: 'Approved', icon: CircleCheck, about: 'Sentinel approved it, and the Worker uses it in its runs.' },
]

/** Items with the same kind, state and title read as one card with a count, not N identical cards. */
interface Card { key: string; kind: LearnedKind; title: string; items: LearnedItem[]; runs: number | null; latest: string }

function groupCards(items: LearnedItem[]): Card[] {
  const by = new Map<string, LearnedItem[]>()
  for (const i of items) {
    const k = `${i.kind}|${i.state}|${i.title}`
    by.set(k, [...(by.get(k) ?? []), i])
  }
  return [...by.entries()]
    .map(([key, list]) => {
      const sorted = [...list].sort((a, b) => b.latest.localeCompare(a.latest))
      const counted = list.filter((i) => i.source_runs !== null)
      return { key, kind: list[0].kind, title: list[0].title, items: sorted, runs: counted.length ? counted.reduce((n, i) => n + (i.source_runs ?? 0), 0) : null, latest: sorted[0].latest }
    })
    .sort((a, b) => b.items.length - a.items.length || b.latest.localeCompare(a.latest))
}

const cardRuns = (c: Card) => (c.runs === null ? 'Supplied' : `${formatCount(c.runs)} source ${c.runs === 1 ? 'run' : 'runs'}`)

function Column({ col, items, focused, onOpen }: { col: (typeof COLUMNS)[number]; items: LearnedItem[]; focused: boolean; onOpen: (i: LearnedItem) => void }) {
  const cards = groupCards(items)
  const pg = useListPage(cards, ROW_PAGE)
  return (
    <section id={`column-${col.state}`} aria-label={col.label} className={cn('flex min-w-0 scroll-mt-24 flex-col overflow-hidden rounded-xl border bg-muted/30 transition-shadow', focused && 'border-primary ring-2 ring-primary/25')}>
      <h3 className="flex items-center gap-2 border-b bg-card px-4 py-3 text-item">
        <col.icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        {col.label}
        <span className="rounded-full bg-chip-neutral px-2 text-meta tabular-nums">{formatCount(items.length)}</span>
        <InfoTip label={`About ${col.label}`} className="ml-auto">{col.about}</InfoTip>
      </h3>
      {cards.length === 0 ? (
        <p className="flex items-center gap-2 px-4 py-4 text-meta text-muted-foreground"><col.icon className="size-4" aria-hidden="true" />Nothing here</p>
      ) : (
        <ul className="flex flex-1 flex-col gap-2 p-3">
          {pg.visible.map((c) => (
            <li key={c.key}>
              <button type="button" onClick={() => onOpen(c.items[0])} className="flex w-full items-center gap-3 rounded-block border bg-card px-3 py-2.5 text-left outline-none hover:border-primary/40 focus-visible:ring-2 focus-visible:ring-ring">
                <HueTile hue={KIND[c.kind].hue} icon={KIND[c.kind].icon} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-body" title={c.title}>{c.title}</span>
                  <span className="block truncate text-meta text-muted-foreground">{KIND[c.kind].label} · {cardRuns(c)}</span>
                </span>
                {c.items.length > 1 && <span title={`${c.items.length} items with this title`} className="shrink-0 rounded-full bg-chip-neutral px-2 text-meta tabular-nums">×{c.items.length}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
      <ListPager p={pg} label={col.label} className="border-t bg-card px-3" />
    </section>
  )
}

/** The same items as rows, seven a page, newest first. */
function ItemRows({ rows, onOpen }: { rows: LearnedItem[]; onOpen: (i: LearnedItem) => void }) {
  const sorted = [...rows].sort((a, b) => b.latest.localeCompare(a.latest))
  const pg = useListPage(sorted, ROW_PAGE)
  return (
    <>
      <ul className="divide-y">
        {pg.visible.map((i) => {
          const k = KIND[i.kind]
          return (
            <li key={i.id}>
              <button type="button" onClick={() => onOpen(i)} className="flex h-12 w-full items-center gap-3 px-5 text-left outline-none hover:bg-muted/50 focus-visible:bg-muted/50">
                <k.icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate text-body" title={i.title}>{i.title}</span>
                <span className="hidden w-28 shrink-0 text-meta text-muted-foreground sm:block">{k.label}</span>
                <span className="hidden w-24 shrink-0 text-right text-meta text-muted-foreground tabular-nums sm:block">{runs(i)}</span>
                <StatusBadge tone={STATE[i.state].tone} className="shrink-0 justify-center md:w-44">{STATE[i.state].label}</StatusBadge>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              </button>
            </li>
          )
        })}
      </ul>
      <ListPager p={pg} label="Learning items" order="time" />
    </>
  )
}

/**
 * Everything learned, as a board by state (or a list). One filter row: kind tags (pick any number;
 * none picked means all) and the layout switch. Kinds with nothing learned get no tag.
 */
function Overview({ detail, onOpen }: { detail: WorkerLearningDetail; onOpen: (i: LearnedItem) => void }) {
  const [layout, setLayout] = useState<'board' | 'list'>('board')
  const [params, setParams] = useSearchParams()
  const raw = params.get('focus')
  const focus = COLUMNS.some((c) => c.state === raw) ? (raw as LearnedItem['state']) : null
  const setFocus = (st: LearnedItem['state']) => {
    setLayout('board')
    setParams((p) => { const n = new URLSearchParams(p); if (focus === st) n.delete('focus'); else n.set('focus', st); return n }, { replace: true, preventScrollReset: true })
  }
  const [picked, setPicked] = useState<Set<LearnedKind>>(new Set())
  const [kindsOpen, setKindsOpen] = useState(false)
  const all = detail.items
  const rows = all.filter((i) => picked.size === 0 || picked.has(i.kind))
  const kinds = KIND_ORDER.filter((k) => all.some((i) => i.kind === k))
  const toggle = (k: LearnedKind) => setPicked((cur) => { const n = new Set(cur); if (n.has(k)) n.delete(k); else n.add(k); return n })
  const reset = [...picked].sort().join(',')
  const tag = (on: boolean) => cn('inline-flex h-8 items-center gap-1.5 rounded-full border px-2.5 text-meta font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring', on ? 'border-primary bg-primary-soft text-primary-strong' : 'bg-card text-foreground hover:bg-muted')

  return (
    <div className="flex flex-col">
      <div className="flex flex-col gap-3 border-b px-5 py-3">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" aria-expanded={kindsOpen} aria-controls="kind-tags" onClick={() => setKindsOpen((o) => !o)}>
            <Filter aria-hidden="true" />Kind{picked.size > 0 && <span className="rounded-full bg-primary-soft px-1.5 text-meta text-primary-strong tabular-nums">{picked.size}</span>}
            <ChevronDown className={cn('transition-transform', kindsOpen && 'rotate-180')} aria-hidden="true" />
          </Button>
          {picked.size > 0 && <Button variant="ghost" size="sm" onClick={() => setPicked(new Set())}>Clear</Button>}
          <span className="flex-1" />
        <ToggleGroup type="single" variant="outline" size="sm" value={layout} onValueChange={(v) => v && setLayout(v as typeof layout)} aria-label="Layout">
          <ToggleGroupItem value="board" aria-label="Board by state" title="Board by state"><Columns3 aria-hidden="true" /></ToggleGroupItem>
          <ToggleGroupItem value="list" aria-label="List" title="List"><List aria-hidden="true" /></ToggleGroupItem>
        </ToggleGroup>
        </div>
        {kindsOpen && (
        <div id="kind-tags" role="group" aria-label="Filter by kind" className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
          <button type="button" aria-pressed={picked.size === 0} onClick={() => setPicked(new Set())} className={tag(picked.size === 0)}>
            <ListChecks className="size-3.5" aria-hidden="true" />All<span className="rounded-full bg-chip-neutral px-1.5 text-foreground tabular-nums">{formatCount(all.length)}</span>
          </button>
          {kinds.map((k) => {
            const K = KIND[k]
            const on = picked.has(k)
            return (
              <button key={k} type="button" aria-pressed={on} title={K.about} onClick={() => toggle(k)} className={tag(on)}>
                <K.icon className={cn('size-3.5', on ? 'text-primary' : HUE[K.hue].text)} aria-hidden="true" />{K.plural}
                <span className="rounded-full bg-chip-neutral px-1.5 text-foreground tabular-nums">{formatCount(all.filter((i) => i.kind === k).length)}</span>
              </button>
            )
          })}
        </div>
        )}
      </div>
      {rows.length === 0 ? (
        <EmptyState className="m-5" icon={ListChecks} title="No item of these kinds" />
      ) : layout === 'board' ? (
        <>
          <div className="border-b">
            <LearningFlow counts={countStates(rows)} focus={focus} onSelect={setFocus} cardsOnPhoneOnly />
          </div>
          <div className="grid items-start gap-4 p-5 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto_minmax(0,1fr)] lg:gap-2">
            {COLUMNS.map((col, i) => (
              <Fragment key={col.state}>
                {i > 0 && <ArrowRight className="mt-4 hidden size-5 text-muted-foreground lg:block" aria-label="moves to" />}
                <Column key={`${col.state}|${reset}`} col={col} items={rows.filter((x) => x.state === col.state)} focused={focus === col.state} onOpen={onOpen} />
              </Fragment>
            ))}
          </div>
        </>
      ) : (
        <ItemRows key={reset} rows={rows} onOpen={onOpen} />
      )}
    </div>
  )
}

function Context({ detail }: { detail: WorkerLearningDetail }) {
  const [view, setView] = useState<'enterprise' | 'application' | 'rules'>('enterprise')
  const entry = detail.knows.find((k) => k.key === view)
  const [picked, setPicked] = useState<number | null>(null)
  const versions = entry?.versions.length ? entry.versions : entry ? [{ version: entry.version, in_use_since: entry.in_use_since, replaced_at: null }] : []
  const selected = picked ?? versions[0]?.version
  return (
    <div className="flex flex-col gap-4 p-5">
      <ToggleGroup type="single" variant="outline" size="sm" value={view} onValueChange={(v) => { if (v) { setView(v as typeof view); setPicked(null) } }} aria-label="Context" className="self-start">
        <ToggleGroupItem value="enterprise" className="px-3">Enterprise context</ToggleGroupItem>
        <ToggleGroupItem value="application" className="px-3">Application context</ToggleGroupItem>
        <ToggleGroupItem value="rules" className="px-3">Rules</ToggleGroupItem>
      </ToggleGroup>
      {view === 'rules' ? (
        <ul className="divide-y rounded-xl border">
          {detail.rules.map((r) => (
            <li key={r.title} className="flex items-center gap-3 px-4 py-3">
              <Scale className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate text-body">{r.title}</span>
              <span className="text-meta text-muted-foreground">{r.source}</span>
            </li>
          ))}
        </ul>
      ) : entry ? (
        <>
          <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
            {versions.map((v) => (
              <li key={v.version}>
                <button type="button" onClick={() => setPicked(v.version)} aria-pressed={selected === v.version} className={cn('w-full rounded-block border px-3 py-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring', selected === v.version ? 'border-primary bg-primary-soft' : 'hover:bg-muted/60')}>
                  <span className="block text-meta font-medium">{entry.label}, version {v.version}</span>
                  <span className="block text-meta text-muted-foreground">{v.replaced_at ? `Put in use ${formatDay(v.in_use_since)} · Replaced ${formatDay(v.replaced_at)}` : `In use since ${formatDay(v.in_use_since)}`}</span>
                </button>
              </li>
            ))}
          </ul>
          <p className="text-body">{entry.summary}</p>
        </>
      ) : (
        <EmptyState icon={BookOpen} title="None in use" />
      )}
    </div>
  )
}

/** What it has learned: four counts, read first. */
export function WhatItHasLearned({ detail, onAll }: { detail: WorkerLearningDetail; onAll: () => void }) {
  const l = detail.learned
  const cards: { icon: LucideIcon; hue: Hue; label: string; value: string; lines: string[] }[] = [
    { icon: FileText, hue: 'blue', label: 'Facts', value: `${formatCount(l.facts)} learned`, lines: [`${formatCount(l.facts_approved)} approved · ${formatCount(l.facts_gathering)} gathering evidence`, Object.entries(l.fact_kinds).map(([k, n]) => `${k} ${n}`).join(' · ')] },
    { icon: GraduationCap, hue: 'violet', label: 'Lessons', value: `${formatCount(l.lessons_open)} open`, lines: [`${formatCount(l.lessons_resolved)} resolved`] },
    { icon: Wrench, hue: 'teal', label: 'Skills in use', value: `${formatCount(l.skills_in_use)} in use`, lines: [] },
    { icon: Route, hue: 'cyan', label: 'Model choices', value: `${formatCount(l.model_choices)} learned`, lines: [`${formatCount(l.model_choices_approved)} approved · ${formatCount(l.model_choices_gathering)} gathering evidence`] },
  ]
  return (
    <Panel id="has-learned" title="What it has learned" icon={GraduationCap} hue="violet" aside={<Button variant="outline" size="sm" onClick={onAll}>View all learning items<ArrowUpRight aria-hidden="true" /></Button>}>
      <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="flex flex-col gap-1 rounded-xl border p-4">
            <dt className="flex items-center gap-2 text-meta text-muted-foreground"><c.icon className={cn('size-4', HUE[c.hue].text)} aria-hidden="true" />{c.label}</dt>
            <dd className="text-section tabular-nums">{c.value}</dd>
            {c.lines.map((t) => <dd key={t} className="text-meta text-muted-foreground">{t}</dd>)}
          </div>
        ))}
      </dl>
    </Panel>
  )
}

export type SoFarTab = 'overview' | 'lessons' | 'skills' | 'changes' | 'knowledge' | 'context'

/** The Worker's learning, one tab at a time; an item opens in the side panel from any tab. */
export function LearningSoFar({ title = 'Learning so far', detail, tab, onTab, aside }: { title?: string; detail: WorkerLearningDetail; tab: SoFarTab; onTab: (t: SoFarTab) => void; /** An action on the right of the heading. */ aside?: React.ReactNode }) {
  const [open, setOpen] = useState<LearnedItem | null>(null)
  const lessons = detail.lessons.length
  const skills = detail.skills_in_use.length
  // Copies of the same change to the same section read as one row.
  const changes = [...new Map(detail.skill_changes.rows.map((c) => [`${c.skill}|${c.section}|${c.change}`, { ...c, copies: detail.skill_changes.rows.filter((x) => x.skill === c.skill && x.section === c.section && x.change === c.change).length }])).values()]
  const items = useMemo(
    () => [
      { value: 'overview', label: 'Learned items', icon: Columns3, count: detail.items.length },
      ...(lessons > 0 || !detail.derived ? [{ value: 'lessons', label: 'Lessons', icon: GraduationCap, count: lessons }] : []),
      ...(skills > 0 ? [{ value: 'skills', label: 'Skills', icon: Wrench, count: skills }] : []),
      ...(changes.length > 0 ? [{ value: 'changes', label: 'Skill changes', icon: GitPullRequestArrow, count: changes.length }] : []),
      // A Worker without a learning record has no context versions to show.
      ...(detail.derived ? [] : [{ value: 'context', label: 'Context', icon: BookOpen }]),
    ],
    [lessons, skills, changes.length, detail.items.length, detail.derived],
  )
  // "knowledge" is kept for old callers: learned items now live in the overview.
  const current = tab === 'knowledge' || (tab === 'skills' && skills === 0) || (tab === 'changes' && changes.length === 0) || (detail.derived && (tab === 'context' || (tab === 'lessons' && lessons === 0))) ? 'overview' : tab
  return (
    <section id="learning-so-far" aria-labelledby="so-far-title" className="scroll-mt-24 overflow-hidden rounded-xl border bg-card">
      <h2 id="so-far-title" className="flex items-center gap-3 border-b px-5 py-3.5 text-item">
        <span aria-hidden="true" className={cn('grid size-8 place-items-center rounded-block [&>svg]:size-4', HUE.cyan.soft, HUE.cyan.text)}><GitFork /></span>
        <span className="flex-1">{title}</span>
        {aside}
      </h2>
      <TabBar label={title} value={current} onChange={(v) => onTab(v as SoFarTab)} items={items} />
      {current === 'overview' && <Overview detail={detail} onOpen={setOpen} />}
      {current === 'lessons' && <div className="p-5"><LessonsPanel detail={detail} /></div>}
      {current === 'skills' && (detail.skills_in_use.length === 0 ? <EmptyState className="m-5" icon={Wrench} title="No Skills yet" /> : (
        <ul className="divide-y">{detail.skills_in_use.map((s) => <li key={s.key} className="flex items-center gap-3 px-5 py-3"><Wrench className="size-4 text-muted-foreground" aria-hidden="true" /><Link to={`/knowledge/skills?skill=${s.key}`} className="text-body">{s.title}</Link></li>)}</ul>
      ))}
      {current === 'changes' && (
        <ul className="divide-y">
          {changes.map((c) => (
            <li key={c.id} className="flex h-12 items-center gap-3 px-5">
              <GitPullRequestArrow className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate text-body" title={`${c.skill} · ${c.section}`}>{c.skill} <span className="text-muted-foreground">· {c.section}</span></span>
              <span className="hidden shrink-0 text-meta text-muted-foreground tabular-nums sm:block">{formatCount(c.runs)} runs</span>
              <StatusBadge tone="warning" className="shrink-0">{c.change}{c.copies > 1 ? ` ×${c.copies}` : ''}</StatusBadge>
            </li>
          ))}
        </ul>
      )}
      {current === 'context' && <Context detail={detail} />}
      <ItemSheet item={open} onClose={() => setOpen(null)} />
    </section>
  )
}
