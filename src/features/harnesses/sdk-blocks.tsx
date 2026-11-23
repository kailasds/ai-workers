import { Fragment } from 'react'
import { Link } from 'react-router'
import { ArrowRight, BadgeCheck, Box, CircleDot, Code2, FileCode2, Info, ListChecks, type LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { CopyValue } from '@/components/platform/copy-value'
import { IconTile } from '@/components/platform/icon-tile'
import { ListPager, useListPage } from '@/components/platform/list-pager'
import { ROW_PAGE } from '@/lib/list-sizes'
import { cn } from '@/lib/utils'
import type { SdkBlock } from '@/lib/types/catalog'

// One renderer for every SDK reference page: the pages are data from the versioned contract
// (`harness-sdk-docs-v1`), so a new contract minor changes the content, not this file.

function Code({ lang, file, code, title }: { lang: string; file: string; code: string; title?: string }) {
  return (
    <figure className="overflow-hidden rounded-xl border">
      {title && <h3 className="border-b px-4 py-2.5 text-item">{title}</h3>}
      <div className="flex items-center gap-2 border-b bg-muted/50 px-4 py-2 text-meta text-muted-foreground">
        <Code2 className="size-4" aria-hidden="true" />
        <span className="font-medium text-foreground">{lang}</span>
        <span className="ml-auto"><CopyValue value={code} display="Copy code" label="code" /></span>
      </div>
      <pre className="overflow-x-auto bg-card p-4 font-mono text-meta leading-relaxed"><code>{code}</code></pre>
      <figcaption className="border-t px-4 py-2 text-meta text-muted-foreground">{file}</figcaption>
    </figure>
  )
}

function SectionTitle({ icon: Icon, children }: { icon: LucideIcon; children: React.ReactNode }) {
  return (
    <h3 className="flex items-center gap-2 text-item">
      <Icon className="size-4 text-primary" aria-hidden="true" />
      {children}
    </h3>
  )
}

const ARROW: Record<'request' | 'response' | 'decision' | 'self', string> = {
  request: 'border-solid border-primary',
  response: 'border-dashed border-muted-foreground',
  decision: 'border-dotted border-warning',
  self: 'border-solid border-primary',
}

function TableBlock({ block }: { block: Extract<SdkBlock, { type: 'table' }> }) {
  const pg = useListPage(block.rows, ROW_PAGE)
  return (
    <section className="flex flex-col gap-2">
      {block.title && <SectionTitle icon={ListChecks}>{block.title}</SectionTitle>}
      <div className="overflow-hidden rounded-xl border">
        <Table>
          <TableHeader>
            <TableRow>{block.columns.map((c) => <TableHead key={c} className="first:pl-4 last:pr-4">{c}</TableHead>)}</TableRow>
          </TableHeader>
          <TableBody>
            {pg.visible.map((r, i) => (
              <TableRow key={i}>
                {r.map((cell, j) => (
                  <TableCell key={j} className={cn('whitespace-normal first:pl-4 last:pr-4', block.mono?.includes(j) && 'font-mono text-meta')}>{cell}</TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
        <ListPager p={pg} label={block.title ?? 'rows'} className="px-4" />
      </div>
    </section>
  )
}

function DefsBlock({ block }: { block: Extract<SdkBlock, { type: 'defs' }> }) {
  const pg = useListPage(block.items, ROW_PAGE)
  return (
    <section className="flex flex-col gap-3">
      {block.title && <SectionTitle icon={FileCode2}>{block.title}</SectionTitle>}
      <p className="flex flex-wrap items-center gap-2 rounded-block bg-muted px-3 py-2 font-mono text-meta">
        {block.import}
        <span className="ml-auto text-muted-foreground">{block.module}</span>
      </p>
      <div className="overflow-hidden rounded-xl border">
        <dl className="divide-y">
          {pg.visible.map((d) => (
            <div key={d.name} className="grid gap-1 px-4 py-3 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-4">
              <dt className="font-mono text-meta font-medium text-primary-strong">{d.name}</dt>
              <dd className="min-w-0 text-body">
                {d.text}
                {d.signature && <code className="mt-1.5 block overflow-x-auto rounded-block bg-muted px-2 py-1.5 font-mono text-meta whitespace-pre">{d.signature}</code>}
              </dd>
            </div>
          ))}
        </dl>
        <ListPager p={pg} label="members" className="px-4" />
      </div>
    </section>
  )
}

export function SdkBlockView({ block }: { block: SdkBlock }) {
  switch (block.type) {
    case 'text':
      return <p className="text-body">{block.text}</p>
    case 'code':
      return <Code {...block} />
    case 'callout':
      return (
        <div className="flex flex-col gap-3 rounded-xl border bg-primary-soft/40 p-4 sm:flex-row sm:items-center">
          <IconTile icon={Info} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="text-item">{block.title}</p>
            <p className="text-meta text-muted-foreground">{block.text}</p>
          </div>
          {block.link && <Button asChild variant="outline" size="sm"><Link to={block.link.to}>{block.link.label}<ArrowRight aria-hidden="true" /></Link></Button>}
        </div>
      )
    case 'map':
      return (
        <section className="flex flex-col gap-3">
          <SectionTitle icon={Box}>{block.title}</SectionTitle>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[repeat(auto-fit,minmax(11rem,1fr))]">
            {block.columns.map((c) => {
              const body = (
                <>
                  <p className="text-overline text-muted-foreground">{c.title}</p>
                  <ul className="flex flex-col gap-1.5">
                    {c.items.map((i) => (
                      <li key={i.label} className={cn('rounded-block border bg-card px-3 py-2', i.later && 'border-dashed text-muted-foreground')}>
                        <span className="block text-body font-medium">{i.label}</span>
                        {i.sub && <span className="block text-meta text-muted-foreground">{i.sub}</span>}
                      </li>
                    ))}
                  </ul>
                  {c.note && <p className="text-meta text-muted-foreground">{c.note}</p>}
                </>
              )
              return c.to ? (
                <Link key={c.title} to={c.to} className="flex flex-col gap-2 rounded-xl bg-muted/50 p-3 outline-none hover:bg-primary-soft/50 focus-visible:ring-2 focus-visible:ring-ring">{body}</Link>
              ) : (
                <div key={c.title} className="flex flex-col gap-2 rounded-xl bg-muted/50 p-3">{body}</div>
              )
            })}
          </div>
          <p className="text-meta text-muted-foreground">{block.caption}</p>
        </section>
      )
    case 'steps':
      return (
        <section className="flex flex-col gap-3">
          <ol className={cn('grid gap-3', block.numbered && 'md:grid-cols-4')}>
            {block.items.map((s, i) => (
              <li key={s.title} className="flex flex-col gap-3 rounded-xl border p-4">
                <div className="flex items-center gap-3">
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-primary text-meta text-primary-foreground tabular-nums">{i + 1}</span>
                  <p className="text-item">{s.title}</p>
                </div>
                {s.text && <p className="text-meta text-muted-foreground">{s.text}</p>}
                {s.ref && <p className="font-mono text-meta text-primary-strong">{s.ref}</p>}
                {s.code && <Code {...s.code} />}
                {s.link && <Button asChild variant="outline" size="sm" className="self-start"><Link to={s.link.to}>{s.link.label}</Link></Button>}
              </li>
            ))}
          </ol>
          {block.footer && <p className="rounded-block bg-muted px-3 py-2 text-center text-meta text-muted-foreground">{block.footer}</p>}
        </section>
      )
    case 'cards': {
      const groups = [...new Set(block.items.map((i) => i.group))]
      return (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {groups.map((g) => (
            <section key={g} className="flex flex-col gap-2 rounded-xl bg-muted/50 p-3">
              <p className="text-overline text-muted-foreground">{g}</p>
              {block.items.filter((i) => i.group === g).map((i) => (
                <div key={i.title} className="rounded-block border bg-card px-3 py-2">
                  <p className="text-body font-medium">{i.title}</p>
                  <p className="font-mono text-meta text-primary-strong">{i.ref}</p>
                </div>
              ))}
            </section>
          ))}
        </div>
      )
    }
    case 'calls':
      return (
        <div className="flex flex-col gap-4">
          {block.items.map((c) => (
            <section key={c.name} className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-mono text-item">{c.name}</h3>
                <span className="rounded-full bg-primary-soft px-2 py-0.5 text-meta font-medium text-primary">→ {c.to}</span>
                <span className="font-mono text-meta text-muted-foreground">{c.endpoint}</span>
              </div>
              <Code lang="Python" file={c.file} code={c.code} />
            </section>
          ))}
        </div>
      )
    case 'table':
      return <TableBlock block={block} />
    case 'list':
      return (
        <section className="flex flex-col gap-2">
          <SectionTitle icon={ListChecks}>{block.title}</SectionTitle>
          <ul className="flex list-disc flex-col gap-1 pl-5 text-body">{block.items.map((i) => <li key={i}>{i}</li>)}</ul>
        </section>
      )
    case 'defs':
      return <DefsBlock block={block} />
    case 'sequence': {
      const phases = [...new Set(block.steps.map((s) => s.phase))]
      const lane = (k: string) => block.lanes.find((l) => l.key === k)?.title ?? k
      let n = 0
      return (
        <section className="flex flex-col gap-3">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
            {block.lanes.map((l) => (
              <div key={l.key} className="rounded-block border bg-card px-3 py-2">
                <p className="text-body font-medium">{l.title}</p>
                <p className="text-meta text-muted-foreground">{l.sub}</p>
              </div>
            ))}
          </div>
          <ol className="flex flex-col gap-1 rounded-xl border p-3">
            {phases.map((p) => (
              <Fragment key={p}>
                <li className="px-2 pt-2 text-overline text-muted-foreground">{p}</li>
                {block.steps.filter((s) => s.phase === p).map((s) => {
                  n += 1
                  return (
                    <li key={n} className="grid items-center gap-2 rounded-block px-2 py-1.5 hover:bg-muted/50 sm:grid-cols-[2rem_11rem_minmax(0,1fr)]">
                      <span className="grid size-6 place-items-center rounded-full bg-muted text-meta tabular-nums">{n}</span>
                      <span className="text-meta text-muted-foreground">{s.kind === 'self' ? lane(s.from) : `${lane(s.from)} → ${lane(s.to)}`}</span>
                      <span className={cn('border-l-2 pl-3 font-mono text-meta', ARROW[s.kind])}>{s.label}</span>
                    </li>
                  )
                })}
              </Fragment>
            ))}
          </ol>
          <p className="text-meta text-muted-foreground">{block.caption}</p>
        </section>
      )
    }
    case 'checks':
      return (
        <div className="grid gap-4 lg:grid-cols-2">
          {block.groups.map((g) => (
            <section key={g.title} className="flex flex-col gap-2 rounded-xl border p-4">
              <h3 className="flex items-center gap-2 text-item">
                <BadgeCheck className="size-4 text-primary" aria-hidden="true" />
                {g.title}
                <span className="rounded-full bg-chip-neutral px-2 py-0.5 text-meta tabular-nums">{g.items.length}</span>
              </h3>
              <ul className="flex flex-col gap-2">
                {g.items.map((c) => (
                  <li key={c.name} className="flex gap-2">
                    <CircleDot className="mt-1 size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
                    <span className="min-w-0"><span className="text-body font-medium">{c.name}</span> <span className="text-meta text-muted-foreground">{c.text}</span></span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )
    case 'links':
      return (
        <div className="flex flex-wrap gap-2">
          {block.items.map((l) => <Button key={l.to} asChild variant="outline" size="sm"><Link to={l.to}>{l.label}<ArrowRight aria-hidden="true" /></Link></Button>)}
        </div>
      )
    case 'facts':
      return (
        <dl className="flex flex-wrap gap-x-6 gap-y-1 rounded-block bg-muted px-3 py-2">
          {block.rows.map((r) => <div key={r.label} className="flex gap-2 text-meta"><dt className="text-muted-foreground">{r.label}</dt><dd className="font-mono">{r.value}</dd></div>)}
        </dl>
      )
  }
}
