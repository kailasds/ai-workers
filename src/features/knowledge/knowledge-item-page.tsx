import { Link, useParams } from 'react-router'
import { FileSearch, PencilLine } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { PageContainer } from '@/components/platform/page-container'
import { PageHeader } from '@/components/platform/page-header'
import { EmptyState, ErrorState, LoadingRegion } from '@/components/platform/states'
import { StatusBadge } from '@/components/platform/status-badge'
import { useResource } from '@/hooks/use-resource'
import { getDodRubrics, getDslDomains, getEvaluations, getSkillLibrary } from '@/lib/api/catalog'
import { DodItem } from './dod-tab'
import { EvalItem } from './evals-tab'
import { LanguageItem } from './languages-tab'
import { human } from './list-parts'
import { SkillDetail } from './skills-tab'

// One Knowledge library item on its own page, with a back button to the library tab it came from.
// Each library tab links here as /knowledge/<tab>/<id>.

const TAB_LABEL: Record<string, string> = { skills: 'Skills', languages: 'DSL', evals: 'EVALs', dod: 'DoD' }

interface Resolved {
  title: string
  meta?: React.ReactNode
  /** The item lays out its own columns at the page width (no centred card). */
  wide?: boolean
  body: React.ReactNode
  actions?: React.ReactNode
}

async function resolve(view: string, id: string, signal: AbortSignal): Promise<Resolved | null> {
  if (view === 'skills') {
    const s = (await getSkillLibrary({ signal })).skills.find((x) => x.name === id)
    return s
      ? {
          title: s.title,
          // The category is in the Details panel; under the title goes the one state worth seeing.
          meta: (
            <span className="flex flex-wrap items-center gap-2">
              <StatusBadge tone={['live', 'active', 'published'].includes(s.status.toLowerCase()) ? 'success' : 'neutral'}>v{s.version} · {human(s.status)}</StatusBadge>
              {s.assigned_agent_keys.length === 0 && <StatusBadge tone="warning">Not yet loadable</StatusBadge>}
            </span>
          ),
          wide: true,
          body: <SkillDetail skill={s} />,
          actions: <Button asChild variant="outline"><Link to={`/knowledge/capture?revise=${s.name}`}><PencilLine aria-hidden="true" />Revise this Skill</Link></Button>,
        }
      : null
  }
  if (view === 'languages') {
    const d = (await getDslDomains({ signal })).domains.find((x) => x.domain_id === id)
    return d ? { title: d.name, meta: d.path.split(' > ').join(' › '), body: <LanguageItem open={d} /> } : null
  }
  if (view === 'evals') {
    const e = (await getEvaluations({ signal })).evaluations.find((x) => x.id === id)
    return e ? { title: e.name, meta: human(e.category), body: <EvalItem open={e} /> } : null
  }
  if (view === 'dod') {
    const r = (await getDodRubrics({ signal })).rubrics.find((x) => x.criterion_key === id)
    return r ? { title: r.display_name, body: <DodItem open={r} /> } : null
  }
  return null
}

export function KnowledgeItemPage() {
  const { view = 'skills', itemId = '' } = useParams()
  const id = decodeURIComponent(itemId)
  const { data, error, pending, refresh } = useResource(`k-item:${view}:${id}`, (signal) => resolve(view, id, signal))
  const crumbs = [{ label: 'Knowledge', to: '/knowledge/skills' }, { label: TAB_LABEL[view] ?? 'Library', to: `/knowledge/${view}` }, { label: data?.title ?? id }]

  return (
    <PageContainer>
      <PageHeader crumbs={crumbs} title={data?.title ?? (pending ? 'Loading…' : 'Not found')} meta={data?.meta} actions={data?.actions} />
      {error ? (
        <ErrorState title="This item could not be read." message={error.message} onRetry={refresh} retrying={pending} />
      ) : !data && pending ? (
        <LoadingRegion label="Loading…"><Skeleton className="h-96 rounded-xl bg-track" /></LoadingRegion>
      ) : !data ? (
        <EmptyState icon={FileSearch} title="Nothing in the library has this id" action={<Button asChild variant="outline"><Link to={`/knowledge/${view}`}>Back to {TAB_LABEL[view] ?? 'the library'}</Link></Button>} />
      ) : (
        data.wide ? data.body : <Card className="mx-auto w-full max-w-4xl gap-6 p-6">{data.body}</Card>
      )}
    </PageContainer>
  )
}
