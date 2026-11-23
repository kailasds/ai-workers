import { useMemo, useState } from 'react'
import { BarChart3, Cpu, RefreshCw, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Details, Panel } from '@/components/platform/panel'
import { InfoTip } from '@/components/platform/info-tip'
import { EmptyState } from '@/components/platform/states'
import { TabBar } from '@/components/platform/tab-bar'
import { Timestamp } from '@/components/platform/timestamp'
import { formatCount } from '@/lib/format'
import { ListPager, useListPage } from '@/components/platform/list-pager'
import { ROW_PAGE } from '@/lib/list-sizes'
import { cn } from '@/lib/utils'
import type { ModelCatalog } from '@/lib/types/catalog'

/** SLM Farm: fine-tuned small language models, each beside the base model it was tuned from. */
export function SlmFarmTab({ catalog }: { catalog: ModelCatalog }) {
  const s = catalog.slm
  const pg = useListPage(s.fine_tuned, ROW_PAGE)
  return (
    <div className="flex flex-col gap-5">
      <p className="text-meta text-muted-foreground tabular-nums">
        <span className="text-foreground">{formatCount(s.fine_tuned_count)}</span> fine-tuned model · <span className="text-foreground">{formatCount(s.business_domains)}</span> business domain listed · <span className="text-foreground">{formatCount(s.base_models)}</span> base models in the catalogue
      </p>
      <Panel id="slm-fine-tuned" title="Fine-tuned models" icon={Cpu} hue="cyan" count={s.fine_tuned.length} flush>
        {s.fine_tuned.length === 0 ? (
          <EmptyState className="m-5" icon={Cpu} title="No fine-tuned small language model is registered" />
        ) : (
          <ul className="divide-y">
            {pg.visible.map((m) => (
              <li key={m.key} className="flex flex-col gap-3 px-5 py-4">
                <div>
                  <p className="flex items-center gap-1.5 text-item">{m.name}<InfoTip label={`About ${m.name}`}>{m.summary}</InfoTip></p>
                </div>
                <Details rows={[
                  { label: 'Domain', value: m.domain },
                  { label: 'Size', value: m.size },
                  { label: 'Estimated memory', value: m.memory },
                  { label: 'Model source', value: m.source },
                  { label: 'Base model', value: m.base_model },
                ]} />
              </li>
            ))}
          </ul>
        )}
        <ListPager p={pg} label="fine-tuned models" />
      </Panel>
    </div>
  )
}

type CategoryKey = ModelCatalog['benchmarks']['categories'][number]['key']
const ALL = '__all'

/** Model benchmarks: public leaderboard scores per category, and which models the gateway serves. */
export function BenchmarksTab({ catalog }: { catalog: ModelCatalog }) {
  const b = catalog.benchmarks
  const [category, setCategory] = useState<CategoryKey>('coding')
  const [q, setQ] = useState('')
  const [provider, setProvider] = useState(ALL)
  const providers = useMemo(() => [...new Set(b.models.map((m) => m.provider))].sort(), [b.models])
  const rows = b.models.filter((m) => (provider === ALL || m.provider === provider) && (!q.trim() || m.name.toLowerCase().includes(q.trim().toLowerCase())))
  const ranked = [...rows].filter((m) => m[category] !== null).sort((x, y) => (y[category] ?? 0) - (x[category] ?? 0)).slice(0, 6)
  const cat = b.categories.find((c) => c.key === category)!
  const pg = useListPage(rows, ROW_PAGE)
  const score = (v: number | null, pct = false) => (v === null ? <span className="text-muted-foreground">–</span> : pct ? `${v}%` : v)
  return (
    <Panel
      id="benchmarks"
      title="TCS model benchmarks"
      icon={BarChart3}
      hue="cyan"
      count={b.total_models}
      flush
      aside={<Button variant="outline" size="sm"><RefreshCw aria-hidden="true" />Refresh benchmarks</Button>}
    >
      <p className="flex flex-wrap gap-x-3 border-b px-5 py-2.5 text-meta text-muted-foreground">
        Updated
        {Object.entries(b.updated).map(([k, v]) => <span key={k}>{k} <Timestamp iso={v} /></span>)}
      </p>
      <div className="flex flex-wrap items-center gap-3 border-b px-5 py-3">
        <InputGroup className="max-w-xs flex-1">
          <InputGroupAddon><Search aria-hidden="true" /></InputGroupAddon>
          <InputGroupInput placeholder="Model name" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search models" />
        </InputGroup>
        <Select value={provider} onValueChange={setProvider}>
          <SelectTrigger className="w-44" aria-label="Provider"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All providers</SelectItem>
            {providers.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}
          </SelectContent>
        </Select>
        <span className="ml-auto text-meta text-muted-foreground tabular-nums">{formatCount(b.total_models)} models</span>
      </div>
      <TabBar label="Benchmark category" value={category} onChange={(v) => setCategory(v as CategoryKey)} items={b.categories.map((c) => ({ value: c.key, label: c.label, icon: BarChart3 }))} />
      <div className="flex flex-col gap-2 border-b px-5 py-4">
        <p className="text-meta text-muted-foreground">{cat.label} · {cat.scale}</p>
        {ranked.length === 0 ? <p className="text-body text-muted-foreground">No scores in this category.</p> : ranked.map((m) => (
          <div key={m.name} className="grid items-center gap-3 sm:grid-cols-[12rem_minmax(0,1fr)_3rem]">
            <span className="truncate text-body">{m.name}</span>
            <span className="h-2.5 overflow-hidden rounded-full bg-track"><span className="block h-full rounded-full bg-primary" style={{ width: `${m[category]}%` }} /></span>
            <span className="text-right text-body tabular-nums">{m[category]}</span>
          </div>
        ))}
      </div>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="pl-5">Model</TableHead>
            <TableHead>Gateway</TableHead>
            {b.categories.map((c) => <TableHead key={c.key} className={cn('text-right', c.key === category && 'text-foreground')}>{c.label}</TableHead>)}
            <TableHead className="pr-5 text-right">TCS score · {cat.label}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {pg.visible.map((m) => (
            <TableRow key={m.name}>
              <TableCell className="pl-5">
                <span className="block text-body font-medium">{m.name}</span>
                <span className="block text-meta text-muted-foreground">{m.provider}</span>
              </TableCell>
              <TableCell className="text-muted-foreground">{m.gateway === 'available' ? 'Available' : m.gateway === 'unavailable' ? 'Not served' : 'Not checked'}</TableCell>
              <TableCell className="text-right tabular-nums">{score(m.coding)}</TableCell>
              <TableCell className="text-right tabular-nums">{score(m.analysis)}</TableCell>
              <TableCell className="text-right tabular-nums">{score(m.general)}</TableCell>
              <TableCell className="text-right tabular-nums">{score(m.software_engg, true)}</TableCell>
              <TableCell className="pr-5 text-right tabular-nums">{score(m.tcs_coding)}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <ListPager p={pg} label="models" />
    </Panel>
  )
}
