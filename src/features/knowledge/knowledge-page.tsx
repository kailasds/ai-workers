import { Link, Navigate, useParams } from 'react-router'
import { BarChart3, BookText, Brain, ClipboardCheck, Cpu, FileCheck2, PencilLine, Scale } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { BannerTabs } from '@/components/platform/banner-tabs'
import { SummaryBanner } from '@/components/platform/summary-banner'
import { ErrorState, LoadingRegion } from '@/components/platform/states'
import { useResource } from '@/hooks/use-resource'
import { getDodRubrics, getDslDomains, getEvaluations, getModelCatalog, getSkillLibrary } from '@/lib/api/catalog'
import { formatCount } from '@/lib/format'
import { DodTab } from './dod-tab'
import { EvalsTab } from './evals-tab'
import { LanguagesTab } from './languages-tab'
import { SkillsTab } from './skills-tab'
import { BenchmarksTab, SlmFarmTab } from './models-tabs'

const TABS = ['skills', 'languages', 'evals', 'dod', 'models', 'benchmarks'] as const
type Tab = (typeof TABS)[number]

const n = (x: number | undefined, one: string, many = `${one}s`) => (x === undefined ? '…' : `${formatCount(x)} ${x === 1 ? one : many}`)

function Loading({ label }: { label: string }) {
  return <LoadingRegion label={label} className="flex flex-col gap-2 rounded-xl border bg-card p-5">{Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-12" />)}</LoadingRegion>
}

export function KnowledgePage() {
  const { view: tab = 'skills' } = useParams()
  // A reference library: read once, no Refresh.
  const skills = useResource('k-skills', (signal) => getSkillLibrary({ signal }))
  const dsl = useResource('k-dsl', (signal) => getDslDomains({ signal }))
  const evals = useResource('k-evals', (signal) => getEvaluations({ signal }))
  const dod = useResource('k-dod', (signal) => getDodRubrics({ signal }))
  const models = useResource('k-models', (signal) => getModelCatalog({ signal }))

  if (!TABS.includes(tab as Tab)) return <Navigate to="/knowledge/skills" replace />
  const current = tab as Tab

  // Every figure is counted from the library as read.
  const sk = skills.data?.skills
  const langs = dsl.data?.domains
  const ev = evals.data?.evaluations
  const rb = dod.data?.rubrics
  // Library totals when the source sends them (the list may hold only part of the library).
  const totals = skills.data?.totals
  const skillCount = totals?.skills ?? sk?.length
  const langCount = dsl.data?.totals?.published ?? langs?.length
  const evalCount = evals.data?.totals?.evaluations ?? ev?.length
  const mc = models.data
  const unloadable = totals?.not_loadable ?? sk?.filter((s) => s.assigned_agent_keys.length === 0).length
  const unmeasurable = rb?.filter((r) => r.availability !== 'AVAILABLE').length
  const write = <Button asChild className="px-5"><Link to="/knowledge/capture"><PencilLine aria-hidden="true" />Write a Skill</Link></Button>
  const govern = <Button asChild variant="outline" className="bg-card px-5"><Link to="/knowledge/coverage"><Scale aria-hidden="true" />Governance</Link></Button>

  const summary: Record<Tab, { title: string; facts: string[]; action: React.ReactNode }> = {
    skills: {
      title: `${n(skillCount, 'Skill')} in the library`,
      facts: sk ? [`${formatCount(totals?.carried_by_workers ?? sk.filter((s) => s.worker_count > 0).length)} carried by Workers`, `${formatCount(unloadable ?? 0)} not yet loadable`, `${n(totals?.categories ?? skills.data?.categories.length, 'category', 'categories')}`, ...(totals ? [`${formatCount(totals.unpublished)} unpublished`, `${formatCount(totals.third_party)} third party`] : [])] : [],
      action: <>{govern}{write}</>,
    },
    languages: {
      title: `${n(langCount, 'domain language')} published`,
      facts: langs ? [...(dsl.data?.totals ? [`${formatCount(dsl.data.totals.business_areas)} business areas hold one`] : []), `${formatCount(langs.filter((d) => d.plugin_slug).length)} available to Workers`, `${formatCount(langs.filter((d) => !d.plugin_slug).length)} not yet available`] : [],
      action: govern,
    },
    evals: {
      title: `${n(evalCount, 'EVAL')} to check work with`,
      facts: ev ? [...(evals.data?.totals ? [`${formatCount(evals.data.totals.groups)} groups`] : []), `${n(ev.filter((e) => e.hard_gate).length, 'required gate')}`, `${n(ev.filter((e) => !e.hard_gate).length, 'measured check')}`] : [],
      action: govern,
    },
    dod: {
      title: unmeasurable ? `${n(unmeasurable, 'criterion', 'criteria')} can’t be measured yet` : `${n(rb?.length, 'Definition of Done criterion', 'Definition of Done criteria')}`,
      facts: rb ? [`${n(rb.length, 'criterion', 'criteria')}`, `${n(rb.filter((r) => r.gating_by_default).length, 'release gate')}`, `${formatCount(rb.filter((r) => !r.gating_by_default).length)} tracked only`] : [],
      action: govern,
    },
    models: {
      title: mc ? `${n(mc.slm.models, 'model')} in the SLM Farm` : 'SLM Farm',
      facts: mc ? [`${formatCount(mc.slm.fine_tuned_count)} fine-tuned`, `${formatCount(mc.slm.base_models)} base models`] : [],
      action: govern,
    },
    benchmarks: {
      title: mc ? `${n(mc.benchmarks.total_models, 'model')} scored` : 'Model benchmarks',
      facts: mc ? Object.keys(mc.benchmarks.updated).map((k) => `From ${k}`) : [],
      action: govern,
    },
  }
  const cur = summary[current]

  return (
    <div className="flex flex-col gap-5">
      <SummaryBanner hue="violet" icon={Brain} eyebrow="Knowledge" title={cur.title} facts={cur.facts} action={cur.action}>
        <BannerTabs
          label="Knowledge library"
          value={current}
          items={[
            { value: 'skills', label: 'Skills', to: '/knowledge/skills', icon: Brain, line: n(skillCount, 'Skill') },
            { value: 'languages', label: 'DSL', to: '/knowledge/languages', icon: BookText, line: n(langCount, 'language') },
            { value: 'evals', label: 'EVALs', to: '/knowledge/evals', icon: FileCheck2, line: n(evalCount, 'EVAL') },
            { value: 'dod', label: 'DoD', to: '/knowledge/dod', icon: ClipboardCheck, line: unmeasurable ? `${formatCount(unmeasurable)} unmeasurable` : n(rb?.length, 'criterion', 'criteria'), alert: Boolean(unmeasurable) },
            { value: 'models', label: 'SLM Farm', to: '/knowledge/models', icon: Cpu, line: mc ? n(mc.slm.models, 'model') : '…' },
            { value: 'benchmarks', label: 'Benchmarks', to: '/knowledge/benchmarks', icon: BarChart3, line: mc ? `${formatCount(mc.benchmarks.total_models)} scored` : '…' },
          ]}
        />
      </SummaryBanner>

      {current === 'skills' && (skills.error ? <ErrorState title="Couldn’t load Skills." message={skills.error.message} onRetry={skills.refresh} /> : !skills.data ? <Loading label="Loading Skills…" /> : <SkillsTab library={skills.data} />)}
      {current === 'languages' && (dsl.error ? <ErrorState title="The language catalogue could not be read." message={dsl.error.message} onRetry={dsl.refresh} /> : !dsl.data ? <Loading label="Reading the languages…" /> : <LanguagesTab domains={dsl.data.domains} />)}
      {current === 'evals' && (evals.error ? <ErrorState title="The EVAL catalogue could not be read." message={evals.error.message} onRetry={evals.refresh} /> : !evals.data ? <Loading label="Reading EVALs…" /> : <EvalsTab evals={evals.data.evaluations} />)}
      {current === 'dod' && (dod.error ? <ErrorState title="The Definition of Done library could not be read." message={dod.error.message} onRetry={dod.refresh} /> : !dod.data ? <Loading label="Reading the Definition of Done…" /> : <DodTab rubrics={dod.data.rubrics} />)}
      {(current === 'models' || current === 'benchmarks') &&
        (models.error ? (
          <ErrorState title="The model catalogue could not be read." message={models.error.message} onRetry={models.refresh} />
        ) : !mc ? (
          <Loading label="Reading the model catalogue…" />
        ) : current === 'models' ? (
          <SlmFarmTab catalog={mc} />
        ) : (
          <BenchmarksTab catalog={mc} />
        ))}
    </div>
  )
}
