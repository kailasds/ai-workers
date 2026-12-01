import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { ArrowRightLeft, Bot, Brain, ClipboardCheck, Code2, FileCheck2, FileText, FolderTree, GitBranch, Info, KeyRound, Layers, SearchX, ShieldCheck, Tags, TriangleAlert, UserRound, Wrench, type LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Paged } from '@/components/platform/section-pager'
import { IconTile, Panel } from '@/components/platform/panel'
import { CopyValue } from '@/components/platform/copy-value'
import { Markdown } from '@/components/platform/markdown'
import { EmptyState } from '@/components/platform/states'
import { ROW_PAGE } from '@/lib/list-sizes'
import { StatusBadge } from '@/components/platform/status-badge'
import { TabBar } from '@/components/platform/tab-bar'
import type { KnowledgeSkill, SkillLibrary } from '@/lib/types/catalog'
import { ALL, FiltersButton, human, LIBRARY_PAGE, LibraryRow, Mono, SearchBox } from './list-parts'

const GROUP_ICON: Record<string, typeof Brain> = { engineering: Code2, security: ShieldCheck, compliance: ClipboardCheck, domain: FolderTree }
const isDod = (s: KnowledgeSkill) => s.skill_type === 'definition_of_done'
const workers = (n: number) => (n === 0 ? 'No Workers' : `${n} ${n === 1 ? 'Worker' : 'Workers'}`)

/**
 * A Skill on its own page, in two columns. The main column is what the Skill says: its
 * description, then its files (SKILL.md first) rendered as text, full height, no inner scroll box.
 * The side panel holds the facts as one list, then tags, the key and the EVALs that check it.
 * Replaces six bordered one-fact tiles and stacked sections with large gaps.
 */
export function SkillDetail({ skill }: { skill: KnowledgeSkill }) {
  const loadable = skill.assigned_agent_keys.length > 0
  const agents = skill.assigned_agent_keys.length
  const files = [...(skill.package ?? [])].sort((a, b) => Number(b.path.endsWith('SKILL.md')) - Number(a.path.endsWith('SKILL.md')))
  const converts = skill.source_technology || skill.target_technology ? `${skill.source_technology ?? 'Any source'} → ${skill.target_technology ?? 'Any target'}` : null
  const facts: { icon: LucideIcon; label: string; value: React.ReactNode }[] = [
    { icon: Layers, label: 'Kind', value: isDod(skill) ? 'Definition of Done' : 'Capability' },
    { icon: FolderTree, label: 'Category', value: human(skill.category) },
    { icon: UserRound, label: 'Carried by', value: skill.worker_count > 0 ? <Link to={`/workers?q=${encodeURIComponent(skill.title)}`} className="text-primary-strong underline-offset-4 hover:underline">{workers(skill.worker_count)}</Link> : 'No Workers' },
    { icon: Bot, label: 'Loadable by', value: loadable ? `${agents} ${agents === 1 ? 'Agent' : 'Agents'}` : 'Not loadable yet' },
    { icon: GitBranch, label: 'Provenance', value: skill.license && skill.license.toLowerCase().startsWith(skill.provenance.toLowerCase()) ? skill.license : [skill.provenance === 'internal' ? 'Internal' : 'External', skill.license].filter(Boolean).join(' · ') },
    ...(converts ? [{ icon: ArrowRightLeft, label: 'Converts', value: converts }] : []),
  ]
  return (
    <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="flex min-w-0 flex-col gap-5">
        <section aria-label="About this Skill" className="flex items-start gap-4 rounded-xl border bg-card p-5">
          <IconTile icon={isDod(skill) ? ClipboardCheck : Brain} hue={isDod(skill) ? 'amber' : 'violet'} />
          <p className="min-w-0 flex-1 self-center text-body text-pretty">{skill.description}</p>
        </section>
        {files.length > 0 ? (
          files.map((f) => (
            <Panel key={f.path} id={`file-${f.path}`} title={f.path} icon={FileText} hue="blue" aside={<span className="text-meta text-muted-foreground">{human(f.role)} · {f.format}</span>}>
              {f.format.toLowerCase().includes('markdown') || f.path.endsWith('.md') ? <Markdown source={f.content} /> : <pre className="overflow-x-auto font-mono text-meta whitespace-pre-wrap">{f.content}</pre>}
            </Panel>
          ))
        ) : (
          <EmptyState icon={FileText} title="No files sent for this Skill" description="The library did not include its files." />
        )}
      </div>

      <aside className="flex flex-col gap-5 xl:sticky xl:top-6">
        <Panel id="skill-facts" title="Details" icon={Info} hue="blue">
          <dl className="flex flex-col gap-3.5">
            {facts.map((f) => (
              <div key={f.label} className="flex items-center gap-3">
                <f.icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                <dt className="w-24 shrink-0 text-meta text-muted-foreground">{f.label}</dt>
                <dd className="min-w-0 flex-1 text-body break-words">{f.value}</dd>
              </div>
            ))}
            <div className="flex items-center gap-3 border-t pt-3.5">
              <KeyRound className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <dt className="w-24 shrink-0 text-meta text-muted-foreground">Key</dt>
              <dd className="min-w-0 flex-1"><CopyValue value={skill.name} label="Skill key" /></dd>
            </div>
          </dl>
          {skill.tags.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-1.5 border-t pt-4">
              <Tags className="mr-1 size-4 self-center text-muted-foreground" aria-label="Tags" />
              {skill.tags.map((t) => <span key={t} className="rounded-full bg-chip-neutral px-2.5 py-0.5 text-meta">{t}</span>)}
            </div>
          )}
        </Panel>
        {skill.recommended_evaluation_ids.length > 0 && (
          <Panel id="skill-evals" title="Checked by EVALs" icon={FileCheck2} hue="amber" count={skill.recommended_evaluation_ids.length} flush>
            <ul className="divide-y">
              {skill.recommended_evaluation_ids.slice(0, ROW_PAGE).map((id) => (
                <li key={id} className="flex items-center gap-3 px-5 py-3"><FileCheck2 className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" /><Mono>{id}</Mono></li>
              ))}
            </ul>
          </Panel>
        )}
      </aside>
    </div>
  )
}

export function SkillsTab({ library }: { library: SkillLibrary }) {
  const [group, setGroup] = useState<string>(ALL)
  const [category, setCategory] = useState<string>(ALL)
  const [loadable, setLoadable] = useState<string>(ALL)
  const [q, setQ] = useState('')
  const navigate = useNavigate()
  const clear = () => { setQ(''); setCategory(ALL); setLoadable(ALL) }

  const matching = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return library.skills
      .filter((s) => (group === ALL ? true : group === 'ungrouped' ? !s.grouped : s.group === group && s.grouped))
      .filter((s) => category === ALL || s.category === category)
      .filter((s) => loadable === ALL || (loadable === 'yes') === s.assigned_agent_keys.length > 0)
      .filter((s) => !needle || [s.title, s.name, s.description, ...s.tags].some((f) => f.toLowerCase().includes(needle)))
      .sort((a, b) => b.worker_count - a.worker_count || a.title.localeCompare(b.title))
  }, [library, group, category, loadable, q])
  const ungrouped = library.skills.filter((s) => !s.grouped).length

  return (
    <>
      {library.partial && <StatusBadge tone="warning">Some sources couldn’t be loaded, so this list is incomplete</StatusBadge>}
      <Panel
        id="skills"
        title="Skills"
        icon={Brain}
        hue="violet"
        count={matching.length}
        flush
        aside={
          <>
            <SearchBox value={q} onChange={setQ} label="Search Skills" />
            <FiltersButton
              onClear={clear}
              fields={[
                { id: 'k-category', label: 'Category', value: category, onChange: setCategory, options: [{ value: ALL, label: 'Every category' }, ...library.categories.map((c) => ({ value: c, label: human(c) }))] },
                { id: 'k-loadable', label: 'Loadable by Agents', value: loadable, onChange: setLoadable, options: [{ value: ALL, label: 'Any' }, { value: 'yes', label: 'Loadable' }, { value: 'no', label: 'Not yet loadable' }] },
              ]}
            />
          </>
        }
      >
        <TabBar
          label="Skill group"
          value={group}
          onChange={setGroup}
          items={[
            { value: ALL, label: 'All', icon: Layers, count: library.skills.length },
            ...library.groups.map((g) => ({ value: g.key, label: g.label, icon: GROUP_ICON[g.key] ?? Wrench, count: g.total - g.ungrouped })),
            ...(ungrouped > 0 ? [{ value: 'ungrouped', label: 'Unmapped', icon: TriangleAlert, count: ungrouped }] : []),
          ]}
        />
        {matching.length === 0 ? (
          <EmptyState className="m-5" icon={SearchX} title="Nothing matches that" action={<Button variant="outline" onClick={() => { clear(); setGroup(ALL) }}>Clear filters</Button>} />
        ) : (
          <Paged key={[group, category, loadable, q].join('|')} rows={matching} label="Skills" size={LIBRARY_PAGE}>{(page) => (
            <ul className="divide-y">
              {page.map((s) => (
                <LibraryRow
                  key={s.name}
                  label={`Open ${s.title}`}
                  onOpen={() => navigate(`/knowledge/skills/${encodeURIComponent(s.name)}`)}
                  icon={<IconTile icon={isDod(s) ? ClipboardCheck : Brain} hue={isDod(s) ? 'amber' : 'violet'} size="sm" />}
                  title={s.title}
                  aside={<><UserRound className="size-3.5" aria-hidden="true" />{workers(s.worker_count)}</>}
                />
              ))}
            </ul>
          )}</Paged>
        )}
      </Panel>

    </>
  )
}
