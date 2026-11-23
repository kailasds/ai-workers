import { Link } from 'react-router'
import { Send } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardAction, CardHeader, CardTitle } from '@/components/ui/card'
import type { WorkerOperations, WorkerWorkspace } from '@/lib/types/worker'
import { CustomerPackagesTable } from '../registry/customer-packages'

export function DeliveryTab({ ws, ops = null }: { ws: WorkerWorkspace; ops?: WorkerOperations | null }) {
  const pkg = ws.composition?.package
  return (
    <Card className="gap-0 py-0 [--card-spacing:--spacing(5)]">
      <CardHeader className="border-b py-5">
        <CardTitle>Customer packages</CardTitle>
        <CardAction>
          {pkg ? (
            <Button asChild size="sm">
              <Link to={`/customer-delivery/prepare/${pkg.id}`}>
                <Send aria-hidden="true" />
                Prepare customer package
              </Link>
            </Button>
          ) : (
            <span className="text-meta text-muted-foreground">Needs a built Package first</span>
          )}
        </CardAction>
      </CardHeader>
      {ops && (
        <p className="border-b px-5 py-3 text-meta text-muted-foreground">
          Package source publication <span className="ml-2 font-medium text-foreground">{ops.delivery.source_publication}</span>
        </p>
      )}
      <CustomerPackagesTable packages={ws.deliveries} compact />
    </Card>
  )
}
