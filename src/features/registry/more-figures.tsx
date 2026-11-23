import { Activity, BadgeCheck, BrainCircuit, ClipboardCheck, Coins, FlaskConical, Package, Rocket, TrendingUp } from 'lucide-react'
import { InfoTip } from '@/components/platform/info-tip'
import { KpiCard } from '@/components/platform/kpi-card'
import { Panel } from '@/components/platform/panel'
import { useResource } from '@/hooks/use-resource'
import { getRegistryFigures } from '@/lib/api/registry'
import { formatCount, formatTokens, formatUsd } from '@/lib/format'

/** A KPI label with its breakdown behind the i button. */
function Label({ text, tip }: { text: string; tip: React.ReactNode }) {
  return <span className="inline-flex items-center gap-1">{text}<InfoTip label={`About ${text}`}>{tip}</InfoTip></span>
}

/** More figures under the Workers band: eight KPI cards, folded by default (remembered in this browser). */
export function MoreFigures() {
  const f = useResource('registry-figures', (signal) => getRegistryFigures({ signal })).data
  if (!f) return null
  const prev = (n: number | null) => (n === null ? undefined : `prev. ${formatCount(n)}`)
  return (
    <Panel id="more-figures" title="More figures" icon={TrendingUp} collapsible defaultOpen={false}>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard icon={ClipboardCheck} hue="violet" label="Met Definition of Done" value={f.met_dod.value} unit={prev(f.met_dod.previous)} />
        <KpiCard icon={Activity} hue="cyan" label="Runs" value={f.runs.value} unit={prev(f.runs.previous)} />
        <KpiCard icon={Package} hue="amber" label="Workers packaged" value={f.packaged.value} unit={`of ${formatCount(f.packaged.of)}`} />
        <KpiCard
          icon={Coins}
          hue="rose"
          label={<Label text="Cost per run" tip={<>{f.cost_per_run.tokens_per_run !== null && `${formatTokens(f.cost_per_run.tokens_per_run)} tokens per run. `}{f.cost_per_run.per_dod_met_run_usd === null ? 'Not reported per DoD-met run.' : `${formatUsd(f.cost_per_run.per_dod_met_run_usd)} per DoD-met run.`}</>} />}
          value={f.cost_per_run.at_least_usd === null ? '–' : formatUsd(f.cost_per_run.at_least_usd)}
          unit="at least"
        />
        <KpiCard icon={FlaskConical} hue="blue" label={<Label text="Workers in the lab" tip={`${formatCount(f.lab.serving)} serving · ${formatCount(f.lab.stopped)} stopped · ${formatCount(f.lab.no_live_runtime)} with no live runtime`} />} value={f.lab.workers} unit={`+${formatCount(f.lab.drafts)} drafts`} />
        <KpiCard icon={BadgeCheck} hue="teal" label="Certified runs" value={f.certified_runs.value} unit="all time" />
        <KpiCard icon={BrainCircuit} hue="violet" label={<Label text="Learned" tip={`${formatCount(f.learned.approved)} approved · ${formatCount(f.learned.waiting)} waiting for Sentinel · ${formatCount(f.learned.gathering)} gathering evidence`} />} value={f.learned.value} unit={`${formatCount(f.learned.approved)} approved`} />
        <KpiCard icon={Rocket} hue="amber" label={<Label text="Ready to promote" tip={f.readiness_rule} />} value={f.ready_to_promote.value} />
      </div>
    </Panel>
  )
}
