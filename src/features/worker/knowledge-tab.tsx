import { useState } from 'react'
import { BookOpen, ClipboardCheck, Languages, ListChecks, Scale, ShieldCheck, type LucideIcon } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { InfoTip } from '@/components/platform/info-tip'
import { ListPager, useListPage } from '@/components/platform/list-pager'
import { Panel } from '@/components/platform/panel'
import { ErrorState, LoadingRegion } from '@/components/platform/states'
import { StatusBadge } from '@/components/platform/status-badge'
import { TabBar } from '@/components/platform/tab-bar'
import { ROW_PAGE } from '@/lib/list-sizes'
import type { Composition } from './use-composition'

interface Item {
  key: string
  title: string
  icon: LucideIcon
  version?: string | null
  /** A gate: a run that misses it cannot pass. */
  gate?: boolean
}

type Group = 'skills' | 'languages' | 'evals' | 'dod'

const GROUP_ABOUT: Record<Group, string> = {
  skills: 'The Skills it follows, from the Knowledge library, fixed for this version of the Worker.',
  languages: 'The domain languages it speaks: the terms and rules of the business it works in.',
  evals: 'The EVAL Playbooks every run is checked against. A gate is a check the run must pass.',
  dod: 'The Definition of Done: when a run counts as finished. A gate is a criterion the run must meet.',
}

/** The rows of one group, seven a page: icon, name, then its version or its gate. */
function Rows({ label, items }: { label: string; items: Item[] }) {
  const pg = useListPage(items, ROW_PAGE)
  if (items.length === 0) return <p className="px-5 py-4 text-body text-muted-foreground">None</p>
  return (
    <>
      <ul className="divide-y">
        {pg.visible.map((i) => (
          <li key={i.key} className="flex h-12 items-center gap-3 px-5">
            <i.icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <span className="min-w-0 flex-1 truncate text-body" title={i.title}>{i.title}</span>
            {i.version && <span className="shrink-0 rounded-full bg-muted px-2 text-meta text-muted-foreground tabular-nums">v{i.version}</span>}
            {i.gate && <StatusBadge tone="info" icon={ShieldCheck}>Gate</StatusBadge>}
          </li>
        ))}
      </ul>
      <ListPager p={pg} label={label} />
    </>
  )
}


type Groups = Record<Group, { label: string; icon: LucideIcon; items: Item[] }>

/** One card of two groups: a tab per group, seven rows a page. */
function GroupCard({ id, title, icon, hue, groups, keys }: { id: string; title: string; icon: LucideIcon; hue: 'violet' | 'teal'; groups: Groups; keys: [Group, Group] }) {
  const [group, setGroup] = useState<Group>(keys[0])
  const g = groups[group]
  return (
    <Panel id={id} title={title} icon={icon} hue={hue} flush className="h-full" aside={<InfoTip label={`About ${g.label}`}>{GROUP_ABOUT[group]}</InfoTip>}>
      <TabBar
        label={title}
        variant="sub"
        value={group}
        onChange={(v) => setGroup(v as Group)}
        items={keys.map((k) => ({ value: k, label: groups[k].label, icon: groups[k].icon, count: groups[k].items.length }))}
      />
      <Rows key={group} label={g.label} items={g.items} />
    </Panel>
  )
}

/**
 * What this Worker was given, in two plain questions: how it does the work (Skills and domain
 * languages) and how its work is judged (EVAL Playbooks and the Definition of Done). The manager's
 * four groups stay as the tabs; each card pages at seven.
 */
export function KnowledgeTab({ comp }: { comp: Composition }) {
  const { draft, catalogs, proposal } = comp
  if (draft.error) return <ErrorState title="The composition record could not be read." message={draft.error.message} onRetry={draft.refresh} retrying={draft.pending} />
  if (catalogs.error) return <ErrorState title="The catalogues could not be read." message={catalogs.error.message} onRetry={catalogs.refresh} retrying={catalogs.pending} />
  if (!proposal)
    return (
      <LoadingRegion label="Reading what this Worker knows…">
        <Skeleton className="h-[30rem] rounded-xl bg-track" />
      </LoadingRegion>
    )
  const groups: Groups = {
    skills: { label: 'Skills', icon: BookOpen, items: proposal.skills.map((s) => ({ key: s.name, title: s.title, icon: BookOpen, version: s.version })) },
    languages: { label: 'Domain languages', icon: Languages, items: proposal.languages.map((l) => ({ key: l.domain_id, title: l.name, icon: Languages, version: l.version })) },
    evals: { label: 'EVAL Playbooks', icon: ClipboardCheck, items: proposal.evals.map((e) => ({ key: e.id, title: e.name, icon: ClipboardCheck, gate: e.hard_gate })) },
    dod: { label: 'Definition of Done', icon: ListChecks, items: proposal.rubrics.map((r) => ({ key: r.criterion_key, title: r.display_name, icon: ListChecks, gate: r.gating_by_default })) },
  }
  return (
    <div id="knows" className="grid scroll-mt-6 items-stretch gap-5 lg:grid-cols-2">
      <GroupCard id="knows-work" title="How to do the work" icon={BookOpen} hue="violet" groups={groups} keys={['skills', 'languages']} />
      <GroupCard id="knows-judged" title="How work is judged" icon={Scale} hue="teal" groups={groups} keys={['evals', 'dod']} />
    </div>
  )
}
