import { DetailSheet } from '@/components/platform/detail-sheet'
import { PERIODS } from '@/lib/api/dashboard'
import type { ExecutiveDashboard } from '@/lib/types/dashboard'
import { ContextsPanel } from './contexts-panel'
import { CostPanel } from './cost-panel'
import { CriteriaPanel } from './criteria-panel'
import { RunsPanel, type RunsPanelProps } from './runs-panel'
import type { Measure, View } from './use-dashboard-params'

const TITLES: Record<View, string> = {
  criteria: 'Definition of Done criteria',
  cost: 'Model cost',
  contexts: 'Compare bounded contexts',
  runs: 'Runs',
}

interface Props extends Pick<RunsPanelProps, 'verdict' | 'context' | 'page' | 'onChange'> {
  data: ExecutiveDashboard
  detail: View | null
  measure: Measure
  detailLink: (view: string, extra?: Record<string, string>) => string
}

// DEEP DETAIL. The analysis that used to crowd the page opens on demand, deep-linkably
// (`?detail=`), so the first screen stays a brief.
export function DrillSheet({ data, detail, measure, detailLink, verdict, context, page, onChange }: Props) {
  const period = PERIODS.find((p) => p.value === data.window.key)!.long
  return (
    <DetailSheet open={detail !== null} onClose={() => onChange({ detail: null, verdict: null, context: null, page: null }, { resetPage: false })} title={detail ? TITLES[detail] : ''} description={period[0].toUpperCase() + period.slice(1)} width="2xl">
      {detail === 'criteria' && <CriteriaPanel criteria={data.definition_of_done.criteria} />}
      {detail === 'cost' && <CostPanel data={data} measure={measure} onMeasure={(m) => onChange({ measure: m }, { resetPage: false })} />}
      {detail === 'contexts' && <ContextsPanel data={data} detailLink={detailLink} />}
      {detail === 'runs' && <RunsPanel data={data} verdict={verdict} context={context} measure={measure} page={page} onChange={onChange} />}
    </DetailSheet>
  )
}
