import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Maximize, Minus, Plus, type LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { HUE, type Hue } from '@/components/platform/hue'
import { cn } from '@/lib/utils'
import type { LearnedItem, LearnedKind } from '@/lib/api/learning'

// The Worker's learning as a canvas (as the console draws it): one cluster per kind, each item a
// node joined to its kind's hub. Drag to move, ⌘/Ctrl + scroll or the buttons to zoom, Fit to see
// it all; a node opens the detail panel. Items outside the filters stay in place, dimmed, so the
// picture never reshuffles while filtering.

export interface KindLook { label: string; plural: string; icon: LucideIcon; hue: Hue }

const NODE_W = 140
const RING_GAP = 120
const FIRST_RING = 130
const PER_NODE_ARC = 150
const CLUSTER_GAP = 60
/** Clusters pack into rows about as wide as the frame is proportioned, so Fit fills it. */
const ASPECT = 1.7
const MIN_ZOOM = 0.25
const MAX_ZOOM = 2

interface Placed { item: LearnedItem; x: number; y: number }
interface Cluster { kind: LearnedKind; x: number; y: number; r: number; nodes: Placed[] }

/** Rings around a hub, each holding as many nodes as fit along it. */
function ringLayout(items: LearnedItem[]) {
  const out: { item: LearnedItem; dx: number; dy: number }[] = []
  let ring = 0
  let i = 0
  let outer = FIRST_RING
  while (i < items.length) {
    const r = FIRST_RING + ring * RING_GAP
    const cap = Math.max(1, Math.floor((2 * Math.PI * r) / PER_NODE_ARC))
    const n = Math.min(cap, items.length - i)
    for (let k = 0; k < n; k++) {
      const a = -Math.PI / 2 + (2 * Math.PI * k) / n + ring * 0.35
      out.push({ item: items[i + k], dx: Math.cos(a) * r, dy: Math.sin(a) * r })
    }
    outer = r
    i += n
    ring += 1
  }
  return { nodes: out, radius: outer + 70 }
}

function layout(items: LearnedItem[], order: LearnedKind[]) {
  const groups = order.map((k) => ({ kind: k, items: items.filter((i) => i.kind === k) })).filter((g) => g.items.length)
  groups.sort((a, b) => b.items.length - a.items.length)
  const rings = groups.map((g) => ringLayout(g.items))
  const area = rings.reduce((n, r) => n + (r.radius * 2 + CLUSTER_GAP) ** 2, 0)
  const ROW_WIDTH = Math.max(Math.sqrt(area * ASPECT), rings[0] ? rings[0].radius * 2 : 0)
  const clusters: Cluster[] = []
  let x = 0
  let rowTop = 0
  let rowH = 0
  for (const [gi, g] of groups.entries()) {
    const { nodes, radius } = rings[gi]
    const d = radius * 2
    if (x > 0 && x + d > ROW_WIDTH) {
      x = 0
      rowTop += rowH + CLUSTER_GAP
      rowH = 0
    }
    const cx = x + radius
    const cy = rowTop + radius
    clusters.push({ kind: g.kind, x: cx, y: cy, r: radius, nodes: nodes.map((n) => ({ item: n.item, x: cx + n.dx, y: cy + n.dy })) })
    x += d + CLUSTER_GAP
    rowH = Math.max(rowH, d)
  }
  const width = Math.max(...clusters.map((c) => c.x + c.r), 1)
  const height = Math.max(...clusters.map((c) => c.y + c.r), 1)
  return { clusters, width, height }
}

const STROKE: Record<LearnedItem['state'], string> = { approved: '', waiting: '8 5', gathering: '2 5' }
const LEGEND: Record<LearnedItem['state'], string> = { approved: 'Approved', waiting: 'Waiting for Sentinel', gathering: 'Gathering evidence' }
const RING: Record<LearnedItem['state'], string> = { approved: 'border-solid', waiting: 'border-dashed', gathering: 'border-dotted' }

export function LearningCanvas({ items, matches, kinds, order, onOpen }: {
  items: LearnedItem[]
  matches: (i: LearnedItem) => boolean
  kinds: Record<LearnedKind, KindLook>
  order: LearnedKind[]
  onOpen: (i: LearnedItem) => void
}) {
  const { clusters, width, height } = useMemo(() => layout(items, order), [items, order])
  const frame = useRef<HTMLDivElement>(null)
  const [view, setView] = useState({ x: 0, y: 0, k: 1 })
  const drag = useRef<{ x: number; y: number; vx: number; vy: number; moved: boolean } | null>(null)

  const fit = useCallback(() => {
    const el = frame.current
    if (!el) return
    const pad = 32
    const k = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.min((el.clientWidth - pad * 2) / width, (el.clientHeight - pad * 2) / height)))
    setView({ k, x: (el.clientWidth - width * k) / 2, y: (el.clientHeight - height * k) / 2 })
  }, [width, height])
  // Open readable rather than fitted: at least 75% scale, from the top; Fit shows everything.
  useLayoutEffect(() => {
    const el = frame.current
    if (!el) return
    const pad = 32
    const fitK = Math.min((el.clientWidth - pad * 2) / width, (el.clientHeight - pad * 2) / height)
    const k = Math.min(1, Math.max(fitK, 0.75))
    setView({ k, x: Math.max(pad, (el.clientWidth - width * k) / 2), y: pad })
  }, [width, height])

  const zoomAt = useCallback((factor: number, cx?: number, cy?: number) => {
    setView((v) => {
      const el = frame.current
      const px = cx ?? (el ? el.clientWidth / 2 : 0)
      const py = cy ?? (el ? el.clientHeight / 2 : 0)
      const k = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, v.k * factor))
      return { k, x: px - ((px - v.x) * k) / v.k, y: py - ((py - v.y) * k) / v.k }
    })
  }, [])

  // ⌘/Ctrl + scroll zooms; plain scroll keeps scrolling the page.
  useEffect(() => {
    const el = frame.current
    if (!el) return
    const onWheel = (e: WheelEvent) => {
      if (!e.metaKey && !e.ctrlKey) return
      e.preventDefault()
      const box = el.getBoundingClientRect()
      zoomAt(e.deltaY < 0 ? 1.12 : 1 / 1.12, e.clientX - box.left, e.clientY - box.top)
    }
    el.addEventListener('wheel', onWheel, { passive: false })
    return () => el.removeEventListener('wheel', onWheel)
  }, [zoomAt])

  return (
    <div className="relative">
      <div
        ref={frame}
        role="application"
        aria-label="Learning graph. Drag to move, use the zoom buttons or Command plus scroll to zoom."
        className="relative h-[34rem] cursor-grab touch-none overflow-hidden bg-muted/30 active:cursor-grabbing"
        style={{ backgroundImage: 'radial-gradient(color-mix(in oklab, var(--foreground) 12%, transparent) 1px, transparent 1px)', backgroundSize: '22px 22px' }}
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest('button')) return
          drag.current = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y, moved: false }
          e.currentTarget.setPointerCapture(e.pointerId)
        }}
        onPointerMove={(e) => {
          const d = drag.current
          if (!d) return
          d.moved = true
          setView((v) => ({ ...v, x: d.vx + e.clientX - d.x, y: d.vy + e.clientY - d.y }))
        }}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
      >
        <div className="absolute top-0 left-0 origin-top-left" style={{ width, height, transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})` }}>
          <svg width={width} height={height} className="absolute inset-0 overflow-visible" aria-hidden="true">
            {clusters.map((c) =>
              c.nodes.map((n) => (
                <line key={n.item.id} x1={c.x} y1={c.y} x2={n.x} y2={n.y} stroke="currentColor" strokeWidth={1.25} strokeDasharray={STROKE[n.item.state]} className={cn('text-border', !matches(n.item) && 'opacity-30')} />
              )),
            )}
          </svg>
          {clusters.map((c) => {
            const look = kinds[c.kind]
            return (
              <div key={c.kind}>
                <span className={cn('absolute flex -translate-x-1/2 -translate-y-1/2 items-center gap-2 rounded-full px-3 py-1.5 text-meta font-medium shadow-sm', HUE[look.hue].solid)} style={{ left: c.x, top: c.y }}>
                  <look.icon className="size-3.5" aria-hidden="true" />
                  {look.plural} · {c.nodes.length}
                </span>
                {c.nodes.map((n) => {
                  const hit = matches(n.item)
                  return (
                    <button
                      key={n.item.id}
                      type="button"
                      onClick={() => onOpen(n.item)}
                      tabIndex={hit ? 0 : -1}
                      className={cn('absolute flex -translate-x-1/2 -translate-y-[22px] flex-col items-center gap-1.5 rounded-xl p-1.5 text-center outline-none hover:bg-card focus-visible:ring-2 focus-visible:ring-ring', !hit && 'pointer-events-none opacity-25')}
                      style={{ left: n.x, top: n.y, width: NODE_W }}
                    >
                      <span className={cn('grid size-11 place-items-center rounded-full border-2 border-current bg-card [&>svg]:size-5', RING[n.item.state], HUE[look.hue].text)}>
                        <look.icon aria-hidden="true" />
                      </span>
                      <span className="line-clamp-2 text-meta font-medium text-foreground" title={n.item.title}>{n.item.title}</span>
                      <span className="text-meta text-muted-foreground">{n.item.source_runs === null ? 'Supplied' : `${n.item.source_runs} source ${n.item.source_runs === 1 ? 'run' : 'runs'}`}</span>
                    </button>
                  )
                })}
              </div>
            )
          })}
        </div>
      </div>
      <div className="absolute right-3 bottom-3 flex flex-col gap-1 rounded-xl border bg-card p-1 shadow-sm">
        <Button variant="ghost" size="icon-sm" aria-label="Zoom in" onClick={() => zoomAt(1.25)}><Plus aria-hidden="true" /></Button>
        <Button variant="ghost" size="icon-sm" aria-label="Zoom out" onClick={() => zoomAt(0.8)}><Minus aria-hidden="true" /></Button>
        <Button variant="ghost" size="icon-sm" aria-label="Fit to view" onClick={fit}><Maximize aria-hidden="true" /></Button>
      </div>
      <div className="absolute bottom-3 left-3 flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl bg-card/95 px-3 py-1.5 text-meta text-muted-foreground shadow-sm">
        {(['approved', 'waiting', 'gathering'] as const).map((st) => <span key={st} className="inline-flex items-center gap-1.5"><span className={cn('size-3 rounded-full border-2 border-foreground/60', RING[st])} />{LEGEND[st]}</span>)}
        <span className="border-l pl-4">Drag to move · ⌘ + scroll or +/− to zoom</span>
      </div>
    </div>
  )
}
