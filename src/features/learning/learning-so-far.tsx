import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import {
  ArrowUpRight,
  BookOpen,
  Building2,
  ChevronRight,
  CircleDashed,
  FileText,
  GitFork,
  GraduationCap,
  Layers,
  LayoutGrid,
  ListChecks,
  Network,
  Route,
  Scale,
  Search,
  Wrench,
  type LucideIcon,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { CopyValue } from '@/components/platform/copy-value'
import { DetailSheet } from '@/components/platform/detail-sheet'
import { HUE, type Hue } from '@/components/platform/hue'
import { InfoTip } from '@/components/platform/info-tip'
import { ListPager, useListPage } from '@/components/platform/list-pager'
import { Pager } from '@/components/platform/pager'
import { ROW_PAGE } from '@/lib/list-sizes'
import { Panel } from '@/components/platform/panel'
import { EmptyState } from '@/components/platform/states'
import { StatusBadge } from '@/components/platform/status-badge'
import { TabBar } from '@/components/platform/tab-bar'
import { formatCount, formatDay } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { LearnedItem, LearnedKind, WorkerLearningDetail } from '@/lib/api/learning'
import { LessonsPanel } from './worker-detail'
import { LearningCanvas } from './learning-canvas'

// "Learning so far" for one Worker: every learned item on a graph (or side by side), with the
// detail panel the console opens for each; then lessons, Skills, knowledge and context.

const KIND: Record<LearnedKind, { label: string; plural: string; icon: LucideIcon; hue: Hue; about: string }> = {
  fact: { label: 'Fact', plural: 'Facts', icon: FileText, hue: 'blue', about: 'Something true about the domain, used on every run' },
  technique: { label: 'Technique', plural: 'Techniques', icon: Layers, hue: 'violet', about: 'Domain knowledge the Worker draws on' },
  pattern: { label: 'Pattern', plural: 'Patterns', icon: Network, hue: 'teal', about: 'A way of working that kept succeeding' },
  enterprise_context: { label: 'Enterprise context', plural: 'Enterprise context', icon: Building2, hue: 'amber', about: 'What the company supplied about itself: its rules, terms and processes' },
  model_choice: { label: 'Model choice', plural: 'Model choices', icon: Route, hue: 'cyan', about: 'Which model handles which kind of step' },
  application_context: { label: 'Application context', plural: 'Application context', icon: BookOpen, hue: 'rose', about: 'What was supplied about one application, built on the Enterprise context' },
}
const KIND_ORDER: LearnedKind[] = ['fact', 'model_choice', 'technique', 'application_context', 'enterprise_context', 'pattern']

const STATE: Record<LearnedItem['state'], { label: string; tone: 'success' | 'neutral' | 'warning'; ring: string }> = {
  approved: { label: 'Approved', tone: 'success', ring: 'border-solid' },
  waiting: { label: 'Waiting for Sentinel', tone: 'warning', ring: 'border-dashed' },
  gathering: { label: 'Gathering evidence', tone: 'neutral', ring: 'border-dotted' },
}

const runs = (i: LearnedItem) => (i.source_runs === null ? 'Supplied' : `${i.source_runs} source ${i.source_runs === 1 ? 'run' : 'runs'}`)

/** The detail panel for one learned item. */
function ItemSheet({ item, onClose }: { item: LearnedItem | null; onClose: () => void }) {
  return (
    <DetailSheet mode="panel" open={item !== null} onClose={onClose} title={item?.title ?? ''} description={item ? KIND[item.kind].label : undefined}>
      {item && (
        <div className="flex flex-col gap-5 p-5">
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



/** One kind in the side-by-side view, seven items a page. */
function KindColumn({ kind, items, onOpen }: { kind: LearnedKind; items: LearnedItem[]; onOpen: (i: LearnedItem) => void }) {
  const pg = useListPage(items, ROW_PAGE)
  return (
    <section className="flex flex-col gap-1 overflow-hidden rounded-xl bg-muted/40 p-3">
      <h3 className="flex items-center gap-2 px-1 text-item">{KIND[kind].plural}<span className="rounded-full bg-chip-neutral px-2 text-meta tabular-nums">{items.length}</span></h3>
      {pg.visible.map((i) => (
        <button key={i.id} type="button" onClick={() => onOpen(i)} className="flex items-center gap-2 rounded-block bg-card px-3 py-2 text-left text-meta outline-none hover:bg-primary-soft/50 focus-visible:ring-2 focus-visible:ring-ring">
          <span className={cn('size-2.5 shrink-0 rounded-full border-2 border-foreground/60', STATE[i.state].ring)} />
          <span className="min-w-0 flex-1 truncate" title={i.title}>{i.title}</span>
          <span className="shrink-0 text-muted-foreground">{runs(i)}</span>
        </button>
      ))}
      <ListPager p={pg} label={KIND[kind].plural} className="-mx-3 -mb-3 mt-1 bg-card px-3" />
    </section>
  )
}

function Overview({ detail, onOpen }: { detail: WorkerLearningDetail; onOpen: (i: LearnedItem) => void }) {
  const [layout, setLayout] = useState<'graph' | 'side'>('graph')
  const [state, setState] = useState<'all' | LearnedItem['state']>('all')
  const [kinds, setKinds] = useState<Set<LearnedKind>>(new Set())
  const [q, setQ] = useState('')
  const all = detail.items
  const term = q.trim().toLowerCase()
  const matches = (i: LearnedItem) => (state === 'all' || i.state === state) && (kinds.size === 0 || kinds.has(i.kind)) && (!term || i.title.toLowerCase().includes(term))
  const rows = all.filter(matches)
  const byState = all.filter((i) => state === 'all' || i.state === state)
  const count = (s: LearnedItem['state']) => all.filter((i) => i.state === s).length
  const toggle = (k: LearnedKind) => setKinds((ks) => { const n = new Set(ks); if (n.has(k)) n.delete(k); else n.add(k); return n })

  return (
    <div className="flex flex-col">
      <div className="flex items-center gap-2 border-b bg-muted/60 pr-4">
        <TabBar
          variant="sub"
          className="min-w-0 flex-1 border-b-0 bg-transparent"
          label="State"
          value={state}
          onChange={(v) => setState(v as typeof state)}
          items={[
            { value: 'all', label: 'All', icon: ListChecks, count: all.length },
            { value: 'approved', label: 'Approved', icon: Scale, count: count('approved') },
            { value: 'gathering', label: 'Gathering evidence', icon: CircleDashed, count: count('gathering') },
            { value: 'waiting', label: 'Waiting for Sentinel', icon: GraduationCap, count: count('waiting') },
          ]}
        />
        <InputGroup className="h-8 w-44 shrink-0">
          <InputGroupAddon><Search aria-hidden="true" /></InputGroupAddon>
          <InputGroupInput placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search learning items" />
        </InputGroup>
        <ToggleGroup type="single" variant="outline" size="sm" value={layout} onValueChange={(v) => v && setLayout(v as 'graph' | 'side')} aria-label="Layout" className="shrink-0">
          <ToggleGroupItem value="graph" aria-label="Graph" title="Graph"><GitFork aria-hidden="true" /></ToggleGroupItem>
          <ToggleGroupItem value="side" aria-label="Side by side" title="Side by side"><LayoutGrid aria-hidden="true" /></ToggleGroupItem>
        </ToggleGroup>
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b px-5 py-3">
        {KIND_ORDER.map((k) => {
          const n = byState.filter((i) => i.kind === k).length
          const on = kinds.has(k)
          const Icon = KIND[k].icon
          return (
            <span key={k} className="inline-flex items-center">
              <button type="button" aria-pressed={on} onClick={() => toggle(k)} className={cn('inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-meta outline-none focus-visible:ring-2 focus-visible:ring-ring', on ? 'border-primary bg-primary-soft text-primary' : 'hover:bg-muted')}>
                <Icon className="size-3.5" aria-hidden="true" />{KIND[k].plural}<span className="rounded-full bg-chip-neutral px-1.5 tabular-nums text-foreground">{n}</span>
              </button>
              <InfoTip label={`About ${KIND[k].plural}`}>{KIND[k].about}</InfoTip>
            </span>
          )
        })}
      </div>
      {layout === 'graph' ? (
        <LearningCanvas items={all} matches={matches} kinds={KIND} order={KIND_ORDER} onOpen={onOpen} />
      ) : rows.length === 0 ? (
        <EmptyState className="m-5" icon={Search} title="No item matches" />
      ) : (
        <div className="grid gap-4 p-5 md:grid-cols-2 xl:grid-cols-3">
          {KIND_ORDER.filter((k) => rows.some((i) => i.kind === k)).map((k) => (
            <KindColumn key={k} kind={k} items={rows.filter((i) => i.kind === k)} onOpen={onOpen} />
          ))}
        </div>
      )}
    </div>
  )
}

const LIST_PAGE = ROW_PAGE
const KNOWLEDGE_VIEWS = [
  { value: 'facts', label: 'Facts', kinds: ['fact', 'technique', 'pattern'] as LearnedKind[] },
  { value: 'models', label: 'Model choices', kinds: ['model_choice'] as LearnedKind[] },
  { value: 'files', label: 'Knowledge files', kinds: ['enterprise_context', 'application_context'] as LearnedKind[] },
]

function Knowledge({ detail, onOpen }: { detail: WorkerLearningDetail; onOpen: (i: LearnedItem) => void }) {
  const [view, setView] = useState('facts')
  const [state, setState] = useState('all')
  const [q, setQ] = useState('')
  const [replaced, setReplaced] = useState(false)
  const [removed, setRemoved] = useState(false)
  const [page, setPage] = useState(1)
  const kinds = KNOWLEDGE_VIEWS.find((v) => v.value === view)!.kinds
  const rows = detail.items.filter((i) => kinds.includes(i.kind) && (state === 'all' || i.state === state) && (!q.trim() || i.title.toLowerCase().includes(q.trim().toLowerCase())))
  const reset = () => setPage(1)
  return (
    <div className="flex flex-col">
      <div className="flex flex-wrap items-center gap-3 border-b px-5 py-3">
        <ToggleGroup type="single" variant="outline" size="sm" value={view} onValueChange={(v) => { if (v) { setView(v); reset() } }} aria-label="Knowledge">
          {KNOWLEDGE_VIEWS.map((v) => <ToggleGroupItem key={v.value} value={v.value} className="px-3">{v.label}</ToggleGroupItem>)}
        </ToggleGroup>
        <InputGroup className="h-8 w-full sm:w-60">
          <InputGroupAddon><Search aria-hidden="true" /></InputGroupAddon>
          <InputGroupInput placeholder="Search learning items" value={q} onChange={(e) => { setQ(e.target.value); reset() }} aria-label="Search learning items" />
        </InputGroup>
        <Select value={state} onValueChange={(v) => { setState(v); reset() }}>
          <SelectTrigger size="sm" className="w-44" aria-label="Status"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="approved">Approved</SelectItem>
            <SelectItem value="gathering">Gathering evidence</SelectItem>
            <SelectItem value="waiting">Waiting for Sentinel</SelectItem>
          </SelectContent>
        </Select>
        <div className="flex items-center gap-2"><Checkbox id="k-replaced" checked={replaced} onCheckedChange={(c) => setReplaced(c === true)} /><Label htmlFor="k-replaced" className="font-normal">Include replaced</Label></div>
        <div className="flex items-center gap-2"><Checkbox id="k-removed" checked={removed} onCheckedChange={(c) => setRemoved(c === true)} /><Label htmlFor="k-removed" className="font-normal">Show removed</Label></div>
      </div>
      {rows.length === 0 ? (
        <EmptyState className="m-5" icon={FileText} title="No learning items here" />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-5">Item</TableHead>
              <TableHead className="w-44">Status</TableHead>
              <TableHead className="w-56">Source / evidence</TableHead>
              <TableHead className="w-12 pr-5"><span className="sr-only">More</span></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.slice((page - 1) * LIST_PAGE, page * LIST_PAGE).map((i) => {
              const k = KIND[i.kind]
              return (
                <TableRow key={i.id} className="cursor-pointer" onClick={() => onOpen(i)}>
                  <TableCell className="max-w-0 pl-5">
                    <span className="flex items-center gap-2">
                      <k.icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                      <span className="truncate" title={i.title}>{i.title}</span>
                    </span>
                  </TableCell>
                  <TableCell><StatusBadge tone={STATE[i.state].tone} icon={null}>{STATE[i.state].label}</StatusBadge></TableCell>
                  <TableCell className="text-meta text-muted-foreground">{i.source_label}</TableCell>
                  <TableCell className="pr-5"><ChevronRight className="size-4 text-muted-foreground" aria-label="More" /></TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      )}
      {rows.length > LIST_PAGE && <div className="border-t px-5 py-3"><Pager page={page} pageSize={LIST_PAGE} total={rows.length} onPage={setPage} order="time" label="learning items" /></div>}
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

export type SoFarTab = 'overview' | 'lessons' | 'skills' | 'knowledge' | 'context'

/** The Worker's learning, one tab at a time; an item opens in the side panel from any tab. */
export function LearningSoFar({ detail, tab, onTab }: { detail: WorkerLearningDetail; tab: SoFarTab; onTab: (t: SoFarTab) => void }) {
  const [open, setOpen] = useState<LearnedItem | null>(null)
  const lessons = detail.lessons.length
  const items = useMemo(
    () => [
      { value: 'overview', label: 'Overview', icon: GitFork },
      { value: 'lessons', label: 'Lessons', icon: GraduationCap, count: lessons },
      { value: 'skills', label: 'Skills', icon: Wrench },
      { value: 'knowledge', label: 'Knowledge', icon: FileText },
      { value: 'context', label: 'Context', icon: BookOpen },
    ],
    [lessons],
  )
  return (
    <section id="learning-so-far" aria-labelledby="so-far-title" className="scroll-mt-24 overflow-hidden rounded-xl border bg-card">
      <h2 id="so-far-title" className="flex items-center gap-3 border-b px-5 py-3.5 text-item">
        <span aria-hidden="true" className={cn('grid size-8 place-items-center rounded-block [&>svg]:size-4', HUE.cyan.soft, HUE.cyan.text)}><GitFork /></span>
        Learning so far
      </h2>
      <TabBar label="Learning so far" value={tab} onChange={(v) => onTab(v as SoFarTab)} items={items} />
      {tab === 'overview' && <Overview detail={detail} onOpen={setOpen} />}
      {tab === 'lessons' && <div className="p-5"><LessonsPanel detail={detail} /></div>}
      {tab === 'skills' && (detail.skills_in_use.length === 0 ? <EmptyState className="m-5" icon={Wrench} title="No Skills yet" /> : (
        <ul className="divide-y">{detail.skills_in_use.map((s) => <li key={s.key} className="flex items-center gap-3 px-5 py-3"><Wrench className="size-4 text-muted-foreground" aria-hidden="true" /><Link to={`/knowledge/skills?skill=${s.key}`} className="text-body">{s.title}</Link></li>)}</ul>
      ))}
      {tab === 'knowledge' && <Knowledge detail={detail} onOpen={setOpen} />}
      {tab === 'context' && <Context detail={detail} />}
      <ItemSheet item={open} onClose={() => setOpen(null)} />
    </section>
  )
}
