import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import { BrainCircuit, Hourglass, RefreshCw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { PageContainer } from '@/components/platform/page-container'
import { PageHeader } from '@/components/platform/page-header'
import { EmptyState } from '@/components/platform/states'
import { SummaryBanner } from '@/components/platform/summary-banner'
import { formatCount } from '@/lib/format'
import { inPeriod, itemsOf, PERIODS, WORKER_BY_ID_SAFE, workerLabel } from './model'
import { inStage, LIFECYCLE } from './journey'
import { EvolutionPanel } from './growth'
import { PeriodSelect } from './ui'
import { pendingChanges, useReviews } from './reviews'
import { usePeriod, withPeriod } from './nav'
import { useResource } from '@/hooks/use-resource'
import { getLearningSummary } from '@/lib/api/learning'
import { SentinelSettings, WhatItKnows } from './worker-detail'
import { LearningSoFar, WhatItHasLearned, type SoFarTab } from './learning-so-far'
import { detailFromItems } from './detail-from-items'

/**
 * One Worker's learning: the same lifecycle as the platform, scoped to this Worker and ending in
 * its revision. Choosing a stage narrows what is new below; earlier learning is folded away, and
 * Evolution shows each run with what it taught. Items open in the side panel.
 */
export function WorkerLearningPage() {
  const { id = '' } = useParams()
  const [period, setPeriod] = usePeriod()
  const worker = WORKER_BY_ID_SAFE(id)
  const reviews = useReviews()
  const [soFar, setSoFar] = useState<SoFarTab>('overview')
  const openSoFar = (t: SoFarTab) => { setSoFar(t); document.getElementById('learning-so-far')?.scrollIntoView({ behavior: 'smooth' }) }
  const summary = useResource('learning-summary', (signal) => getLearningSummary({ signal }))
  const detail = summary.data?.details[id] ?? null
  // Workers without a learning record still get the brain board, built from their learning items.
  const derived = useMemo(() => detailFromItems(id), [id])
  // Wait for the summary before choosing a layout, so the page never flashes the other one.
  const deciding = !summary.data && !summary.error
  const board = detail ?? (deciding ? null : derived)
  const { hash } = useLocation()
  // A link from the Worker's brain lands on the board, not the top of the page.
  useEffect(() => {
    if (board && hash === '#learning-so-far') document.getElementById('learning-so-far')?.scrollIntoView({ block: 'start' })
  }, [board, hash])
  const crumbs = [{ label: 'Learning', to: withPeriod('/learning', period) }, { label: worker ? workerLabel(id) : 'Worker not found' }]

  if (!worker) {
    return (
      <PageContainer>
        <PageHeader crumbs={crumbs} title="Worker not found" />
        <EmptyState icon={BrainCircuit} title="There is no Worker with this id in the snapshot" action={<Button asChild variant="outline"><Link to="/learning">Back to Learning</Link></Button>} />
      </PageContainer>
    )
  }

  const items = itemsOf(id)
  // A proposal nobody has reviewed counts as new whatever the period, and leads the list.
  const isNew = (i: (typeof items)[number]) => inPeriod(i, period) || (i.state === 'proposed' && !reviews[i.id])
  const lead = (list: typeof items) => [...list].sort((a, b) => Number(b.state === 'proposed' && !reviews[b.id]) - Number(a.state === 'proposed' && !reviews[a.id]))
  const pending = items.filter((i) => i.state === 'proposed' && !reviews[i.id])
  const allFresh = lead(items.filter(isNew))
  const periodLabel = PERIODS.find((p) => p.value === period)!.label.toLowerCase()

  return (
    <PageContainer>
      <PageHeader
        crumbs={crumbs}
        title={workerLabel(id)}
        utilities={<PeriodSelect value={period} onChange={setPeriod} />}
        actions={<>{detail && <Button><RefreshCw aria-hidden="true" />Learn from recent runs</Button>}<Button asChild variant="outline"><Link to={`/workers/${id}`}>Open Worker</Link></Button></>}
      />

      {detail && (
        <>
          <WhatItKnows id={id} detail={detail} onOpen={openSoFar} />
          <SentinelSettings detail={detail} />
          <LearningSoFar detail={detail} tab={soFar} onTab={setSoFar} />
          <WhatItHasLearned detail={detail} onAll={() => openSoFar('knowledge')} />
        </>
      )}

      {detail || deciding ? null : items.length === 0 ? (
        <EmptyState
          icon={BrainCircuit}
          title="This Worker hasn’t learned anything yet"
          description={worker.brain.engine ? 'No run has left a learning item.' : 'Composed without a memory engine.'}
          action={<Button asChild variant="outline"><Link to={withPeriod('/learning', period)}>Back to Learning</Link></Button>}
        />
      ) : (
        <>
          <SummaryBanner
            hue="cyan"
            icon={BrainCircuit}
            eyebrow="Learning"
            title={pending.length ? `${formatCount(pendingChanges(pending, reviews))} Skill ${pendingChanges(pending, reviews) === 1 ? 'change waits' : 'changes wait'} for your review` : allFresh.length ? `${formatCount(allFresh.length)} new ${allFresh.length === 1 ? 'item' : 'items'} in the ${periodLabel}` : `Nothing new in the ${periodLabel}`}
            facts={[`${formatCount(items.length)} learning items`, ...LIFECYCLE.map((st) => `${formatCount(inStage(items, st.key).length)} ${st.label.toLowerCase()}`), `revision ${worker.revision}`]}
            action={
              pending.length ? (
                <Button asChild className="px-5"><Link to={`/learning/items/${pending[0].id}`} state={{ from: { label: workerLabel(id), to: withPeriod(`/learning/workers/${id}`, period) } }}><Hourglass aria-hidden="true" />Review Skill changes</Link></Button>
              ) : (
                <Button asChild variant="outline" className="bg-card px-5"><Link to={`/workers/${id}?view=runs`}>Open its runs</Link></Button>
              )
            }
          />

          {/* The same brain board as Workers with a learning record, built from its learning items. */}
          {derived && <LearningSoFar detail={derived} tab={soFar} onTab={setSoFar} />}

          <EvolutionPanel workerId={id} />
        </>
      )}
    </PageContainer>
  )
}
