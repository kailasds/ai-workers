import { useState } from 'react'
import { BookOpen, Brain, ClipboardCheck, Languages, ListChecks, ShieldCheck, type LucideIcon } from 'lucide-react'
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


/**
 * What this Worker was given, in the four groups the composition holds: Skills, domain languages,
 * EVAL Playbooks and the Definition of Done. One panel with a tab per group, so a group of one never
 * leaves a half-empty box beside a long one, and every group pages at seven.
 */
export function KnowledgeTab({ comp }: { comp: Composition }) {
  const [group, setGroup] = useState<Group>('skills')
  const { draft, catalogs, proposal } = comp
  if (draft.error) return <ErrorState title="The composition record could not be read." message={draft.error.message} onRetry={draft.refresh} retrying={draft.pending} />
  if (catalogs.error) return <ErrorState title="The catalogues could not be read." message={catalogs.error.message} onRetry={catalogs.refresh} retrying={catalogs.pending} />
  if (!proposal)
    return (
      <LoadingRegion label="Reading what this Worker knows…">
        <Skeleton className="h-[30rem] rounded-xl bg-track" />
      </LoadingRegion>
    )
  const groups: Record<Group, { label: string; icon: LucideIcon; items: Item[] }> = {
    skills: { label: 'Skills', icon: BookOpen, items: proposal.skills.map((s) => ({ key: s.name, title: s.title, icon: BookOpen, version: s.version })) },
    languages: { label: 'Domain languages', icon: Languages, items: proposal.languages.map((l) => ({ key: l.domain_id, title: l.name, icon: Languages, version: l.version })) },
    evals: { label: 'EVAL Playbooks', icon: ClipboardCheck, items: proposal.evals.map((e) => ({ key: e.id, title: e.name, icon: ClipboardCheck, gate: e.hard_gate })) },
    dod: { label: 'Definition of Done', icon: ListChecks, items: proposal.rubrics.map((r) => ({ key: r.criterion_key, title: r.display_name, icon: ListChecks, gate: r.gating_by_default })) },
  }
  const g = groups[group]
  return (
    <Panel id="knows" title="What it knows" icon={Brain} hue="violet" flush aside={<InfoTip label={`About ${g.label}`}>{GROUP_ABOUT[group]}</InfoTip>}>
      <TabBar
        label="What it knows"
        variant="sub"
        value={group}
        onChange={(v) => setGroup(v as Group)}
        items={(Object.keys(groups) as Group[]).map((k) => ({ value: k, label: groups[k].label, icon: groups[k].icon, count: groups[k].items.length }))}
      />
      <Rows key={group} label={g.label} items={g.items} />
    </Panel>
  )
}
