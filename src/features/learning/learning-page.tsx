import { Link, useSearchParams } from 'react-router'
import { BrainCircuit, Hourglass } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Panel } from '@/components/platform/panel'
import { SummaryBanner } from '@/components/platform/summary-banner'
import { useResource } from '@/hooks/use-resource'
import { getLearningSummary, type LearningSummary } from '@/lib/api/learning'
import { formatCount, formatDay } from '@/lib/format'
import { ROW_PAGE } from '@/lib/list-sizes'
import { inStage, LIFECYCLE } from './journey'
import { pendingChanges, useReviews } from './reviews'
import { KindTabs, StageTabs, useStage } from './lifecycle'
import { inPeriod, ITEMS, PERIODS } from './model'
import { usePeriod } from './nav'
import { ItemList, PeriodSelect } from './ui'
import { LearningWorkers } from './learning-workers'



const EXPLORER_SIZE = ROW_PAGE

/**
 * The lifecycle stages as tabs on top of their records, in one card. Knowledge adds category
 * tabs; a record opens in the side panel. Five at a time.
 */
function StageExplorer({ period, onAll }: { period: (typeof PERIODS)[number]['value']; onAll: () => void }) {
  const reviews = useReviews()
  // Proposed Skill changes nobody has reviewed: listed whatever the period, ahead of the rest.
  const pending = ITEMS.filter((i) => i.state === 'proposed' && !reviews[i.id])
  const { stage, kind, setStage, setKind } = useStage(pending.length ? 'skill-changes' : 'knowledge')
  const st = LIFECYCLE.find((s) => s.key === stage) ?? null
  const fresh = [...pending, ...ITEMS.filter((i) => inPeriod(i, period) && !pending.includes(i))]
  const ofStage = st ? inStage(fresh, st.key) : fresh
  const shown = kind ? ofStage.filter((i) => i.category === kind) : ofStage
  const periodLabel = PERIODS.find((p) => p.value === period)!.label.toLowerCase()
  const kinds = <KindTabs items={ofStage} stage={stage} kind={kind} onChange={setKind} />
  return (
    <Panel id="stage" flush>
      <StageTabs items={fresh} value={stage} onChange={setStage} pending={pending} />
      {st?.categories.length !== 1 && <div className="border-b px-5 py-2.5">{kinds}</div>}
      <ItemList
        key={`${stage}|${kind}|${period}`}
        items={shown}
        prefix="s"
        label={st?.label ?? 'All learning'}
        pageSize={EXPLORER_SIZE}
        empty={<>Nothing here in the {periodLabel}.{period !== 'all' && <> <button type="button" className="text-primary-strong underline-offset-4 hover:underline" onClick={onAll}>Show all learning</button></>}</>}
      />
    </Panel>
  )
}

/**
 * Learning, as a lifecycle: run experiences become knowledge when enough runs agree, and
 * knowledge may become a Skill change a person approves. Choosing a stage shows its records;
 * an item opens in a side panel. Below, the Workers where learning is happening and the changes
 * waiting for review.
 */
// Learning's summary: the one thing to do (review Skill changes) or what is new in the period,
// its figures, and the period itself. Counted from the learning snapshot and the demo reviews.
function LearningBanner({ period, periodLabel, onPeriod, summary }: { period: (typeof PERIODS)[number]['value']; periodLabel: string; onPeriod: (p: (typeof PERIODS)[number]['value']) => void; summary: LearningSummary | null }) {
  const [params] = useSearchParams()
  const reviews = useReviews()
  const pending = ITEMS.filter((i) => i.state === 'proposed' && !reviews[i.id])
  const changes = pendingChanges(pending, reviews)
  const fresh = ITEMS.filter((i) => inPeriod(i, period))
  const freshWorkers = new Set(fresh.map((i) => i.workerId)).size
  // Review opens the first Skill change waiting for a person, on its own page.
  const reviewTo = pending[0] ? `/learning/items/${pending[0].id}` : '/learning'
  return (
    <SummaryBanner
      hue="cyan"
      icon={BrainCircuit}
      eyebrow="Learning"
      title={summary ? `${formatCount(summary.fleet.skill_changes)} Skill changes proposed by your Workers` : changes ? `${formatCount(changes)} Skill ${changes === 1 ? 'change waits' : 'changes wait'} for your review` : fresh.length ? `${formatCount(fresh.length)} new learning ${fresh.length === 1 ? 'item' : 'items'} in the ${periodLabel}` : `Nothing new in the ${periodLabel}`}
      facts={summary ? [
        `${formatCount(summary.fleet.approved)} approved by Sentinel`,
        `${formatCount(summary.fleet.gathering)} gathering evidence`,
        `${formatCount(summary.fleet.learned)} learned in all`,
        `as of ${formatDay(summary.as_of)}`,
      ] : [
        `${formatCount(fresh.length)} new from ${formatCount(freshWorkers)} ${freshWorkers === 1 ? 'Worker' : 'Workers'}`,
        `${formatCount(ITEMS.filter((i) => i.state === 'agreed').length)} agreed across runs`,
        `${formatCount(ITEMS.filter((i) => i.state === 'gathering').length)} collecting evidence`,
        `${formatCount(ITEMS.length)} learning items in all`,
      ]}
      action={
        <>
          <PeriodSelect value={period} onChange={onPeriod} />
          {pending.length > 0 && <Button asChild className="px-5"><Link to={reviewTo} state={{ from: { label: 'Learning', to: `/learning?${params.toString()}` } }}><Hourglass aria-hidden="true" />Review Skill changes</Link></Button>}
        </>
      }
    />
  )
}

export function LearningPage() {
  const [period, setPeriod] = usePeriod()
  const periodLabel = PERIODS.find((p) => p.value === period)!.label.toLowerCase()
  const summary = useResource('learning-summary', (signal) => getLearningSummary({ signal })).data ?? null

  return (
    <div className="flex flex-col gap-6">
      <LearningBanner period={period} periodLabel={periodLabel} onPeriod={setPeriod} summary={summary} />
      <StageExplorer period={period} onAll={() => setPeriod('all')} />
      <LearningWorkers summary={summary} />
    </div>
  )
}
