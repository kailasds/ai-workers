import { useState } from 'react'
import { BookText, Check, ChevronDown, CircleCheck, ClipboardCheck, Cog, FileText, Languages, ListChecks, ShieldCheck, Wrench } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { InfoTip } from '@/components/platform/info-tip'
import { ListPager, useListPage } from '@/components/platform/list-pager'
import { StatusBadge } from '@/components/platform/status-badge'
import { ROW_PAGE } from '@/lib/list-sizes'
import { cn } from '@/lib/utils'
import type { ComposeAssembly } from '@/lib/api/compose'
import type { CheckpointKey } from './compose-model'

// Each Compose checkpoint as the platform assembled it (compose-assembly-v1). Rows carry the
// main data; calculations and technical detail open in place.

function Rows({ rows }: { rows: [string, React.ReactNode, React.ReactNode?][] }) {
  return (
    <dl className="divide-y rounded-xl border">
      {rows.map(([l, v, note]) => (
        <div key={l} className="grid gap-1 px-4 py-2.5 sm:grid-cols-[13rem_minmax(0,1fr)] sm:gap-4">
          <dt className="text-meta text-muted-foreground sm:pt-0.5">{l}</dt>
          <dd className="flex min-w-0 items-center gap-1.5 text-body">
            <span className="min-w-0">{v}</span>
            {note && <InfoTip label={`About ${l}`}>{note}</InfoTip>}
          </dd>
        </div>
      ))}
    </dl>
  )
}

function Disclosure({ title, children, defaultOpen = false }: { title: string; children: React.ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <section className="rounded-xl border">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-center gap-2 px-4 py-3 text-left text-item outline-none hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring">
        <ChevronDown className={cn('size-4 text-muted-foreground transition-transform', open && 'rotate-180')} aria-hidden="true" />
        {title}
      </button>
      {open && <div className="border-t p-4">{children}</div>}
    </section>
  )
}

function Card({ icon: Icon, title, tip, aside, children }: { icon: typeof FileText; title: string; tip?: React.ReactNode; aside?: React.ReactNode; children: React.ReactNode }) {
  return (
    <li className="flex flex-col gap-3 rounded-xl border p-4">
      <div className="flex items-start gap-2">
        <Icon className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
        <span className="flex min-w-0 flex-1 items-center gap-1.5 text-item">{title}{tip && <InfoTip label={`About ${title}`}>{tip}</InfoTip>}</span>
        {aside}
      </div>
      {children}
    </li>
  )
}

function Fields({ items }: { items: [string, React.ReactNode][] }) {
  return (
    <dl className="grid gap-3 sm:grid-cols-3">
      {items.map(([l, v]) => (
        <div key={l} className="min-w-0">
          <dt className="text-meta text-muted-foreground">{l}</dt>
          <dd className="text-body font-medium">{v}</dd>
        </div>
      ))}
    </dl>
  )
}

function SkillsList({ skills }: { skills: ComposeAssembly['skills'] }) {
  const pg = useListPage(skills, ROW_PAGE)
  return (
    <div className="overflow-hidden rounded-xl border">
      <ul className="divide-y">
        {pg.visible.map((s) => (
          <li key={s.key} className="flex items-center gap-3 px-4 py-3">
            <Wrench className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <span className="flex min-w-0 flex-1 items-center gap-1.5 text-item"><span className="truncate">{s.title}</span><InfoTip label={`About ${s.title}`}>{s.description}</InfoTip></span>
            <span className="shrink-0 text-meta text-muted-foreground tabular-nums">{s.workers} Workers</span>
          </li>
        ))}
      </ul>
      <ListPager p={pg} label="Skills" className="px-4" />
    </div>
  )
}

function EvalsTable({ evals }: { evals: ComposeAssembly['evals'] }) {
  const pg = useListPage(evals, ROW_PAGE)
  const required = evals.filter((e) => e.required).length
  return (
    <div className="flex flex-col gap-3">
      <p className="text-meta text-muted-foreground tabular-nums">{evals.length} EVALs · {required} required</p>
      <div className="overflow-hidden rounded-xl border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-4">EVAL</TableHead>
              <TableHead>Passes at</TableHead>
              <TableHead>Required</TableHead>
              <TableHead className="pr-4 text-right">Version</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {pg.visible.map((e) => (
              <TableRow key={e.name}>
                <TableCell className="max-w-0 pl-4">
                  <span className="flex items-center gap-2"><ListChecks className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" /><span className="truncate">{e.name}</span>{e.description && <InfoTip label={`About ${e.name}`}>{e.description}</InfoTip>}</span>
                </TableCell>
                <TableCell className="tabular-nums">{e.passes_at}</TableCell>
                <TableCell>{e.required ? 'Yes' : 'No'}</TableCell>
                <TableCell className="pr-4 text-right tabular-nums">{e.version}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <ListPager p={pg} label="EVALs" className="px-4" />
      </div>
    </div>
  )
}

export function AssemblyBody({ k, a }: { k: CheckpointKey; a: ComposeAssembly }) {
  switch (k) {
    case 'worker_intent':
      return (
        <div className="flex flex-col gap-5">
          <section className="flex flex-col gap-1.5">
            <h3 className="text-overline text-muted-foreground uppercase">Outcome</h3>
            <p className="text-[0.9375rem] leading-relaxed">{a.intent.outcome}</p>
          </section>
          <Rows rows={[['Instructions', <span key="instructions" className="flex flex-wrap items-center gap-2"><FileText className="size-4 text-muted-foreground" aria-hidden="true" />{a.intent.instructions}</span>], ['Harness', a.intent.harness], ['Procedure', a.intent.procedure], ['Model choices', a.intent.model_choices]]} />
          <section className="flex flex-col gap-2">
            <h3 className="text-overline text-muted-foreground uppercase">Deterministic steps</h3>
            <ol className="flex flex-col gap-2">
              {a.intent.steps.map((s, i) => (
                <li key={s.title} className="flex items-center gap-3 rounded-xl border px-4 py-3">
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-muted text-meta tabular-nums">{i + 1}</span>
                  <span className="flex min-w-0 flex-1 items-center gap-1.5 text-item">{s.title}<InfoTip label={`About ${s.title}`}>{s.text}</InfoTip></span>
                  <span className="text-meta text-muted-foreground">{s.kind}</span>
                </li>
              ))}
            </ol>
          </section>
        </div>
      )
    case 'skills':
      return <SkillsList skills={a.skills} />
    case 'domain_language':
      return (
        <ul className="flex flex-col gap-3">
          {a.languages.map((l) => (
            <Card key={l.key} icon={Languages} title={l.name} tip={<><span className="font-medium">Why selected: </span>{l.why}</>}>
              <Fields items={[['Version', l.version], ['Bound', l.bound ? 'Yes' : 'No'], ['Holds', l.holds]]} />
            </Card>
          ))}
        </ul>
      )
    case 'evals':
      return <EvalsTable evals={a.evals} />
    case 'gbrain':
      return (
        <div className="flex flex-col gap-3">
          <Rows rows={a.memory.rows} />
          {a.memory.groups.map((g, i) => (
            <Disclosure key={g.title} title={g.title} defaultOpen={i === 0}>
              <Rows rows={g.rows.map(([l, v, n]) => [l, v, n ?? undefined])} />
            </Disclosure>
          ))}
        </div>
      )
    case 'definition_of_done': {
      const required = a.dod.filter((d) => d.required).length
      return (
        <div className="flex flex-col gap-3">
          <p className="text-meta text-muted-foreground tabular-nums">{a.dod.length} criteria · {required === a.dod.length ? 'all required' : `${required} required`}</p>
          <ul className="flex flex-col gap-3">
            {a.dod.map((d) => (
              <Card key={d.title} icon={ClipboardCheck} title={d.title} tip={<><span className="font-medium">Calculation: </span>{d.calculation}</>} aside={!d.available && <StatusBadge tone="warning" icon={null}>Unavailable</StatusBadge>}>
                <Fields items={[['Required threshold', d.threshold], ['Required', d.required ? 'Yes' : 'No'], ['Measured by', d.measured_by]]} />
              </Card>
            ))}
          </ul>
        </div>
      )
    }
    case 'autonomy': {
      const au = a.autonomy
      return (
        <div className="flex flex-col gap-5">
          <Disclosure title="Governance assembly · Settled">
            <div className="flex flex-col gap-3">
              {au.governance.map((g) => (
                <section key={g.group} className="flex flex-col gap-1.5">
                  <h4 className="flex items-center gap-2 text-item">{g.group}<span className="inline-flex items-center gap-1 text-meta text-success"><Check className="size-3.5" aria-hidden="true" />Settled</span></h4>
                  <Rows rows={g.rows.map(([l, v, src]) => [l, <span key={l} className="flex justify-between gap-3">{v}<span className="text-meta text-muted-foreground">{src}</span></span>])} />
                </section>
              ))}
            </div>
          </Disclosure>
          <section className="flex flex-col gap-2">
            <h3 className="text-overline text-muted-foreground uppercase">Autonomy level</h3>
            <ul className="flex flex-col gap-2">
              {au.levels.map((l) => (
                <li key={l.level} className={cn('flex items-start gap-3 rounded-xl border px-4 py-3', l.level === au.composed_level && 'border-primary bg-primary-soft')}>
                  {l.level === au.composed_level ? <CircleCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" /> : <span className="mt-0.5 size-4 shrink-0 rounded-full border" aria-hidden="true" />}
                  <span className="flex min-w-0 flex-1 items-center gap-1.5 text-item">{l.title}<InfoTip label={`About ${l.title}`}>{l.text}</InfoTip></span>
                  {l.level === au.composed_level && <span className="text-meta font-medium text-primary-strong">Composed level</span>}
                </li>
              ))}
            </ul>
          </section>
          <section className="flex flex-col gap-3">
            <h3 className="flex items-center gap-1.5 text-overline text-muted-foreground uppercase">Growth<InfoTip label="About growth">The Sentinel promotes when the criteria are met. {au.person_approves_promotion ? 'A person approves each promotion.' : 'No person approval is required for a promotion.'}</InfoTip></h3>
            <ol className="grid grid-cols-4 gap-2" aria-label="Growth track">
              {au.levels.map((l) => (
                <li key={l.level} className="flex flex-col gap-1.5">
                  <span className={cn('h-1.5 rounded-full', l.level <= au.composed_level ? 'bg-primary' : l.level <= au.ceiling ? 'bg-primary/30' : 'bg-track')} />
                  <span className="text-meta">{l.title}</span>
                  {l.level === au.composed_level && <span className="self-start rounded-full bg-primary-soft px-2 text-meta text-primary-strong">Configured start</span>}
                  {l.level === au.ceiling && <span className="self-start rounded-full border px-2 text-meta">Ceiling</span>}
                </li>
              ))}
            </ol>
            <Disclosure title={au.promotion.title}>
              <Rows rows={au.promotion.rows.map(([l, v, n]) => [l, v, n || undefined])} />
            </Disclosure>
          </section>
          <Rows rows={au.release} />
          <section className="flex flex-col gap-2">
            <h3 className="flex items-center gap-2 text-overline text-muted-foreground uppercase"><ShieldCheck className="size-3.5" aria-hidden="true" />Sentinel</h3>
            <Rows rows={au.sentinel.map(([l, v, opts]) => [l, v, opts || undefined])} />
            <Disclosure title="Advanced">
              <div className="flex flex-col gap-4">
                <Rows rows={au.advanced} />
                <div className="flex flex-wrap gap-2">
                  {au.policy_tabs.map(([t, n]) => <span key={t} className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-meta">{t}{n !== null && <span className="rounded-full bg-chip-neutral px-1.5 tabular-nums">{n}</span>}</span>)}
                </div>
                <section className="flex flex-col gap-1.5">
                  <h4 className="flex items-center gap-2 text-item"><Cog className="size-4 text-muted-foreground" aria-hidden="true" />Learning rules<InfoTip label="About learning rules">Set at Compose; read-only to the Sentinel.</InfoTip></h4>
                  <Rows rows={au.learning_rules} />
                </section>
              </div>
            </Disclosure>
          </section>
        </div>
      )
    }
    default:
      return null
  }
}

/** Review before packaging: every section in one place, each with its own Edit. */
export function AssemblyReview({ a, revision, onEdit }: { a: ComposeAssembly; revision: number; onEdit: (step: CheckpointKey) => void }) {
  return (
    <section className="flex flex-col gap-3">
      <div>
        <p className="text-meta text-muted-foreground">All checkpoints confirmed · Revision {revision}</p>
        <h3 className="flex items-center gap-2 text-section"><BookText className="size-5 text-primary" aria-hidden="true" />Review before packaging</h3>
      </div>
      {a.review.map((r) => (
        <div key={r.title} className="rounded-xl border">
          <div className="flex items-center justify-between gap-3 border-b px-4 py-2.5">
            <h4 className="text-item">{r.title}</h4>
            <Button variant="outline" size="sm" onClick={() => onEdit(r.step as CheckpointKey)}>Edit</Button>
          </div>
          <dl className="divide-y">
            {r.rows.map(([l, v]) => (
              <div key={l} className="grid gap-1 px-4 py-2 sm:grid-cols-[16rem_minmax(0,1fr)] sm:gap-4">
                <dt className="text-meta text-muted-foreground">{l}</dt>
                <dd className="text-body">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      ))}
    </section>
  )
}
