import { BookOpen, ClipboardCheck, Cog, Languages, ListChecks, Scale, ShieldCheck, type LucideIcon } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { type Hue } from '@/components/platform/hue'
import { InfoTip } from '@/components/platform/info-tip'
import { ListPager, useListPage } from '@/components/platform/list-pager'
import { Panel } from '@/components/platform/panel'
import { ErrorState, LoadingRegion } from '@/components/platform/states'
import { StatusBadge } from '@/components/platform/status-badge'
import { ROW_PAGE } from '@/lib/list-sizes'
import type { Composition } from './use-composition'

interface Item {
  key: string
  title: string
  icon: LucideIcon
  /** What kind of thing the row is, in one word: Skill, Language, EVAL, Done when. */
  kind: string
  /** A version worth showing (not the default 1.0.0). */
  version?: string | null
  /** A gate: a run that misses it cannot pass. */
  gate?: boolean
}

/**
 * One purpose: the rows a person reads as one list, whatever library they came from. Gates lead,
 * versions show only when they differ from 1.0.0, and every row says what kind of thing it is.
 */
function Group({ id, title, icon, hue, about, items }: { id: string; title: string; icon: LucideIcon; hue: Hue; about: string; items: Item[] }) {
  const pg = useListPage(items, ROW_PAGE)
  return (
    <Panel id={id} title={title} icon={icon} hue={hue} count={items.length} flush fill className="h-full" aside={<InfoTip label={`About ${title.toLowerCase()}`}>{about}</InfoTip>}>
      {items.length === 0 ? (
        <p className="px-5 py-4 text-body text-muted-foreground">None</p>
      ) : (
        <ul className="flex-1 divide-y">
          {pg.visible.map((i) => (
            <li key={i.key} className="flex h-12 items-center gap-3 px-5">
              <i.icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate text-body" title={i.title}>{i.title}</span>
              {i.version && <span className="shrink-0 rounded-full bg-muted px-2 text-meta text-muted-foreground tabular-nums">v{i.version}</span>}
              {i.gate ? <StatusBadge tone="info" icon={ShieldCheck}>Gate</StatusBadge> : <span className="shrink-0 text-meta text-muted-foreground">{i.kind}</span>}
            </li>
          ))}
        </ul>
      )}
      <ListPager p={pg} label={title} />
    </Panel>
  )
}

const notDefault = (v: string) => (v === '1.0.0' ? null : v)
const gatesFirst = (a: Item, b: Item) => Number(!!b.gate) - Number(!!a.gate)

/**
 * What this Worker was given, read by purpose rather than by library: how it does the work (Skills
 * and domain languages) and how that work is judged (EVALs and the Definition of Done).
 */
export function KnowledgeTab({ comp }: { comp: Composition }) {
  const { draft, catalogs, proposal } = comp
  if (draft.error) return <ErrorState title="The composition record could not be read." message={draft.error.message} onRetry={draft.refresh} retrying={draft.pending} />
  if (catalogs.error) return <ErrorState title="The catalogues could not be read." message={catalogs.error.message} onRetry={catalogs.refresh} retrying={catalogs.pending} />
  if (!proposal)
    return (
      <LoadingRegion label="Reading what this Worker knows…" className="grid gap-5 xl:grid-cols-2">
        {Array.from({ length: 2 }, (_, i) => <Skeleton key={i} className="h-96 rounded-xl bg-track" />)}
      </LoadingRegion>
    )
  const works: Item[] = [
    ...proposal.skills.map((s) => ({ key: `s:${s.name}`, title: s.title, icon: BookOpen, kind: 'Skill', version: notDefault(s.version) })),
    ...proposal.languages.map((l) => ({ key: `l:${l.domain_id}`, title: l.name, icon: Languages, kind: 'Language', version: notDefault(l.version) })),
  ]
  const judged: Item[] = [
    ...proposal.rubrics.map((r) => ({ key: `d:${r.criterion_key}`, title: r.display_name, icon: ListChecks, kind: 'Done when', gate: r.gating_by_default })),
    ...proposal.evals.map((e) => ({ key: `e:${e.id}`, title: e.name, icon: ClipboardCheck, kind: 'EVAL', gate: e.hard_gate })),
  ].sort(gatesFirst)
  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <Group id="knows-works" title="How it works" icon={Cog} hue="blue" items={works} about="The Skills it follows and the domain languages it speaks. Both come from the Knowledge library and are fixed for this version of the Worker." />
      <Group id="knows-judged" title="How it is judged" icon={Scale} hue="violet" items={judged} about="The Definition of Done criteria and EVAL Playbooks every run is checked against. A gate is a check the run must pass; the others are reported but do not block it." />
    </div>
  )
}
