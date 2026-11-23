import { Link } from 'react-router'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Fact, FactList } from '@/components/platform/fact-list'
import { StatusBadge } from '@/components/platform/status-badge'
import { Timestamp } from '@/components/platform/timestamp'
import type { WorkerOperations, WorkerWorkspace } from '@/lib/types/worker'
import { SentinelReport } from './operations'
import { useDemo } from '@/features/sentinel/demo/store'

// Configured vs running are two facts, side by side so they are never read as one.
export function SentinelTab({ ws, ops = null }: { ws: WorkerWorkspace; ops?: WorkerOperations | null }) {
  const s = ws.worker.sentinel
  const configured = s.state === 'CONFIGURED'
  // A stop in Platform Sentinel (demo governance data) means it isn't running, whatever the runtime said.
  const gov = useDemo().workers[ws.worker.composition_id]
  const running = s.worker_runtime === 'WORKER_RUNTIME' && gov?.status !== 'stopped'
  return (
    <div className="flex flex-col gap-5">
    {ops && <SentinelReport ops={ops} />}
    <div className="grid items-start gap-6 lg:grid-cols-2">
      <Card className="gap-0 py-0 [--card-spacing:--spacing(5)]">
        <CardHeader className="pt-5">
          <CardTitle>Configured</CardTitle>
        </CardHeader>
        <CardContent className="py-5">
          <FactList>
            <Fact label="Source">From Package · r{ws.composition?.package?.composition_revision ?? ws.worker.revision}</Fact>
            <Fact label="Worker Sentinel">
              <StatusBadge tone="neutral" icon={null}>{configured ? 'With Sentinel' : 'Without Sentinel'}</StatusBadge>
            </Fact>
          </FactList>
          {!configured && <p className="mt-4 text-meta text-muted-foreground">No Sentinel settings configured.</p>}
        </CardContent>
      </Card>
      <Card className="gap-0 py-0 [--card-spacing:--spacing(5)]">
        <CardHeader className="pt-5">
          <CardTitle>Running</CardTitle>
        </CardHeader>
        <CardContent className="py-5">
          <FactList>
            <Fact label="Platform Sentinel">
              {gov?.status === 'stopped' ? <StatusBadge tone="danger">Stopped by administrator</StatusBadge> : <span className="text-muted-foreground">Not stopped</span>}
              <span className="block text-meta text-muted-foreground">Demo governance data · <Link to={`/sentinel?worker=${ws.worker.composition_id}`} className="text-primary-strong underline-offset-4 hover:underline">governance details</Link></span>
            </Fact>
            <Fact label="Reporting">
              {running ? <StatusBadge tone="neutral" icon={null}>From its Worker Runtime</StatusBadge> : <span className="text-muted-foreground">Not running</span>}
            </Fact>
            <Fact label="Last action">{s.last_action ?? <span className="text-muted-foreground">None reported</span>}</Fact>
            <Fact label="Observed"><Timestamp iso={s.observed_at} /></Fact>
          </FactList>
          <p className="mt-4 text-meta text-muted-foreground">
            This Worker’s Sentinel decides what it keeps. Reuse by other Workers, stops and restrictions are{' '}
            <Link to="/sentinel" className="text-primary-strong underline-offset-4 hover:underline">Platform Sentinel</Link> decisions.
          </p>
        </CardContent>
      </Card>
    </div>
    </div>
  )
}
