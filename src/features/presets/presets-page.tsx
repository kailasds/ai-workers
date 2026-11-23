import { useLocation } from 'react-router'
import { Bot, Building2, Clock, Mail, MessagesSquare, Pencil, Wrench, type LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { PageContainer } from '@/components/platform/page-container'
import { PageHeader } from '@/components/platform/page-header'
import { Panel } from '@/components/platform/panel'
import { ErrorState, LoadingRegion } from '@/components/platform/states'
import { useResource } from '@/hooks/use-resource'
import { getPresets, type PresetSection } from '@/lib/api/presets'
import { cn } from '@/lib/utils'

const ICON: Record<string, LucideIcon> = {
  models: Bot,
  email: Mail,
  'ai-pod': MessagesSquare,
  persistence: Clock,
  tools: Wrench,
  'enterprise-context': Building2,
}

function Section({ section }: { section: PresetSection }) {
  return (
    <Panel
      id={`preset-${section.key}`}
      title={section.title}
      icon={ICON[section.key] ?? Wrench}
      flush
      aside={section.editable ? <Button variant="outline" size="sm"><Pencil aria-hidden="true" />Change</Button> : undefined}
    >
      <dl className="divide-y">
        {section.rows.map((r) => (
          <div key={r.label} className="grid gap-1 px-5 py-3 sm:grid-cols-[12rem_minmax(0,1fr)] sm:gap-4">
            <dt className="text-meta text-muted-foreground sm:pt-0.5">{r.label}</dt>
            <dd className={cn('min-w-0 text-body', r.mono && 'font-mono text-meta', r.value === null && 'text-muted-foreground')}>{r.value ?? 'Not set'}</dd>
          </div>
        ))}
      </dl>
    </Panel>
  )
}

/** Presets: what every new Worker starts with. Composing a Worker copies these into its Package. */
export function PresetsPage() {
  const scenario = new URLSearchParams(useLocation().search).get('mock')
  const { data, error, pending, refresh } = useResource(`presets:${scenario}`, (signal) => getPresets({ signal, scenario }))
  return (
    <PageContainer>
      <PageHeader title="Worker setup presets" />
      {error && !data ? (
        <ErrorState title="Presets could not be read." message={error.message} onRetry={refresh} retrying={pending} />
      ) : !data ? (
        <LoadingRegion label="Loading presets…" className="grid gap-5 lg:grid-cols-2">
          {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-56 rounded-xl bg-track" />)}
        </LoadingRegion>
      ) : (
        // Cards differ in height, so they flow down balanced columns instead of a row grid: no gaps.
        <div className="gap-5 lg:columns-2">
          {data.sections.map((s) => <div key={s.key} className="mb-5 break-inside-avoid"><Section section={s} /></div>)}
        </div>
      )}
    </PageContainer>
  )
}
