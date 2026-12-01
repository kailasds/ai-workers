import { useState } from 'react'
import { Link } from 'react-router'
import { CirclePause, CirclePlay, CircleX, Copy, Ellipsis, PowerOff, RotateCcw, Server, Settings2, type LucideIcon } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { IconTile } from '@/components/platform/icon-tile'
import { InfoTip } from '@/components/platform/info-tip'
import { TabBar } from '@/components/platform/tab-bar'
import { EmptyState } from '@/components/platform/states'
import { RuntimeStateBadges, STOP_REASON } from '@/components/platform/status-badge'
import { Timestamp } from '@/components/platform/timestamp'
import { USE_MOCK } from '@/lib/api/client'
import type { RuntimeRecord, WorkerOperations, WorkerWorkspace } from '@/lib/types/worker'
import { DeploymentCard, SamplesCard, SpendingLimitCard } from './operations'
import { ListPager, useListPage } from '@/components/platform/list-pager'
import { ROW_PAGE } from '@/lib/list-sizes'

type Op = { kind: 'redeploy' | 'resume'; runtime: RuntimeRecord }

// Deploy again for a stopped/failed ECS runtime; Resume only when a person stopped it (RULE-091/092).
function canRedeploy(r: RuntimeRecord) {
  return r.target !== 'LOCAL' && (r.state === 'STOPPED' || r.state === 'FAILED') && r.stop_reason !== 'termination_failed'
}
function canResume(r: RuntimeRecord) {
  return r.target !== 'LOCAL' && r.state === 'STOPPED' && r.stop_reason === 'stopped'
}

/** P-21 + P-11: a spending limit wherever a Worker is deployed (never blank), and a reason to resume. */
function DeployDialog({ op, workerName, onClose }: { op: Op | null; workerName: string; onClose: () => void }) {
  const [limit, setLimit] = useState('')
  const [reason, setReason] = useState('')
  const [error, setError] = useState<string | null>(null)
  const needsReason = op?.kind === 'resume'
  const limitValid = /^\d+(\.\d{1,2})?$/.test(limit) && Number(limit) > 0
  const ready = limitValid && (!needsReason || (reason.trim().length > 0 && reason.length <= 500))

  return (
    <Dialog open={op !== null} onOpenChange={(o) => { if (!o) { onClose(); setError(null) } }}>
      <DialogContent className="sm:max-w-md">
        {op && (
          <>
            <DialogHeader>
              <DialogTitle className="text-section">{op.kind === 'resume' ? 'Resume runtime' : 'Deploy again'}</DialogTitle>
              <DialogDescription className="text-body">
                <span className="font-medium text-foreground">{workerName}</span> · {op.runtime.target} slot {op.runtime.runtime_slot}.{' '}
                {op.kind === 'resume' ? 'Restarts the Worker with the same images.' : 'Redeploys the Worker runtime. The harness image stays as packaged.'}
              </DialogDescription>
            </DialogHeader>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="limit">Monthly spending limit (USD)</Label>
              <Input id="limit" inputMode="decimal" value={limit} onChange={(e) => setLimit(e.target.value)} aria-invalid={limit !== '' && !limitValid} aria-describedby="limit-hint" />
              <p id="limit-hint" className="text-meta text-muted-foreground">Required. Resets on the 1st of each month (UTC).</p>
            </div>
            {needsReason && (
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="reason">Reason</Label>
                <Textarea id="reason" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} rows={3} aria-describedby="reason-hint" />
                <p id="reason-hint" className="text-meta text-muted-foreground">Saved with the decision so others can see why.</p>
              </div>
            )}
            {error && (
              <Alert variant="destructive">
                <AlertTitle>Nothing was sent.</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <DialogFooter>
              <DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose>
              <Button
                disabled={!ready}
                onClick={() => setError(USE_MOCK ? 'Deploying isn’t available in this demo.' : 'Coming soon.')}
              >
                {op.kind === 'resume' ? 'Resume runtime' : 'Deploy again'}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

const STATE_TABS: { value: RuntimeRecord['state'] | 'ACTIVE'; label: string; icon: LucideIcon }[] = [
  { value: 'ACTIVE', label: 'Running', icon: CirclePlay },
  { value: 'FAILED', label: 'Failed', icon: CircleX },
  { value: 'STOPPED', label: 'Stopped', icon: CirclePause },
  { value: 'TERMINATED', label: 'Terminated', icon: PowerOff },
]
const inState = (r: RuntimeRecord, t: string) => (t === 'ACTIVE' ? r.state === 'RUNNING' || r.state === 'DEPLOYING' : r.state === t)

function shortImage(image: string | null | undefined) {
  if (!image) return null
  return image.includes('sha256:') ? `sha256:${image.split('sha256:')[1].slice(0, 8)}…${image.slice(-4)}` : image
}

/**
 * Runtimes as one card: a tab per state (only states that hold runtimes), rows with an icon, the
 * provider and slot, one main action and a menu for the rest. Created, last reported, image and
 * package revision sit behind the row's i button instead of two lines of meta on every row.
 */
export function RuntimesTab({ ws, ops = null }: { ws: WorkerWorkspace; ops?: WorkerOperations | null }) {
  const [op, setOp] = useState<Op | null>(null)
  const [chosen, setChosen] = useState<string | null>(null)
  const runtimes = [...ws.runtimes].sort((a, b) => b.created_at.localeCompare(a.created_at))
  const counts: Record<string, number> = Object.fromEntries(STATE_TABS.map((t) => [t.value, runtimes.filter((r) => inState(r, t.value)).length]))
  const shown = STATE_TABS.filter((t) => counts[t.value] > 0)
  const tab = chosen && counts[chosen] > 0 ? chosen : (shown[0]?.value ?? 'ACTIVE')
  const rows = runtimes.filter((r) => inState(r, tab))
  const pg = useListPage(rows, ROW_PAGE)
  const running = counts.ACTIVE > 0
  const name = (r: RuntimeRecord) => `${ops?.runtimes[r.id]?.provider ?? (r.target === 'ECS' ? 'ECS' : r.target === 'AZURE' ? 'Azure' : 'Local')} · slot ${r.runtime_slot}`

  return (
    <div className="flex flex-col gap-5">
      {ops && <SpendingLimitCard ops={ops} />}
      <section aria-labelledby="runtimes-title" className="overflow-hidden rounded-xl border bg-card">
        <header className="flex items-center gap-3 px-5 pt-4">
          <IconTile icon={Server} size="sm" />
          <h2 id="runtimes-title" className="text-section">Runtimes</h2>
          {ops?.serving && <span className="ml-auto text-meta text-muted-foreground">Observed <Timestamp iso={ops.serving.observed_at} /></span>}
        </header>
        {runtimes.length === 0 ? (
          <EmptyState className="m-5" icon={Server} title="Not deployed yet" description="Deploy it from Packaging once its Package is built." />
        ) : (
          <>
            <TabBar label="Runtime state" value={tab} onChange={setChosen} items={shown.map((t) => ({ value: t.value, label: t.label, icon: t.icon, count: counts[t.value], alert: t.value === 'FAILED' }))} />
            <ul className="divide-y">
              {pg.visible.map((r) => {
                const extra = ops?.runtimes[r.id]
                const image = shortImage(r.image)
                const primary: Op['kind'] | null = canResume(r) ? 'resume' : canRedeploy(r) ? 'redeploy' : null
                const configurable = r.state !== 'TERMINATED'
                const menu = (configurable && primary !== null) || (primary === 'resume' && canRedeploy(r)) || Boolean(image)
                return (
                  <li key={r.id} className="flex items-center gap-3 px-5 py-3">
                    <IconTile icon={Server} size="sm" tone="neutral" />
                    <div className="min-w-0 flex-1">
                      <p className="flex min-w-0 items-center gap-1.5 text-item">
                        <span className="truncate">{name(r)}</span>
                        <InfoTip label={`About ${name(r)}`}>
                          {r.stop_reason ? `${STOP_REASON[r.stop_reason]}. ` : ''}Created {new Date(r.created_at).toLocaleString()}. Last reported {new Date(r.observed_at).toLocaleString()}.
                          {extra ? ` Package revision ${extra.package_revision}.` : ''}
                          {r.desktop_enabled ? ' With desktop.' : ''}
                          {extra?.agents ? ` ${extra.agents} agents.` : ''}
                          {extra?.model ? ` ${extra.model}.` : ''}
                          {` Image ${image ?? 'not reported'}.`}
                          {r.restart_count > 0 ? ` ${r.restart_count} restarts.` : ''}
                        </InfoTip>
                      </p>
                      <p className="truncate text-meta text-muted-foreground tabular-nums">
                        {extra ? `Package r${extra.package_revision} · ` : ''}created <Timestamp iso={r.created_at} />
                      </p>
                    </div>
                    <RuntimeStateBadges runtime={r} />
                    <div className="flex w-40 shrink-0 items-center justify-end gap-1">
                      {primary ? (
                        <Button variant="outline" size="sm" onClick={() => setOp({ kind: primary, runtime: r })}>{primary === 'resume' ? 'Resume' : 'Deploy again'}</Button>
                      ) : configurable ? (
                        <Button asChild variant="outline" size="sm"><Link to={`/workers/${r.composition_id}/runtimes/${r.id}/configuration`}>Configure</Link></Button>
                      ) : null}
                      {menu && (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon-sm" aria-label={`More for ${name(r)}`}><Ellipsis aria-hidden="true" /></Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            {configurable && primary && (
                              <DropdownMenuItem asChild><Link to={`/workers/${r.composition_id}/runtimes/${r.id}/configuration`}><Settings2 aria-hidden="true" />Configure</Link></DropdownMenuItem>
                            )}
                            {primary === 'resume' && canRedeploy(r) && <DropdownMenuItem onSelect={() => setOp({ kind: 'redeploy', runtime: r })}><RotateCcw aria-hidden="true" />Deploy again</DropdownMenuItem>}
                            {image && <DropdownMenuItem onSelect={() => void navigator.clipboard?.writeText(r.image)}><Copy aria-hidden="true" />Copy image digest</DropdownMenuItem>}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
            <ListPager p={pg} label="runtimes" />
          </>
        )}
        <DeployDialog op={op} workerName={ws.worker.name} onClose={() => setOp(null)} />
      </section>
      {/* The deployment's agents only mean something while a runtime is running. */}
      {ops && running && <DeploymentCard ops={ops} />}
      {ops && <SamplesCard ops={ops} running={running} />}
    </div>
  )
}
