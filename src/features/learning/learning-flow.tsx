import { useEffect, useId, useRef, useState } from 'react'
import { Brain } from 'lucide-react'
import { InfoTip } from '@/components/platform/info-tip'
import { formatCount, formatPercent } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { LearnedItem } from '@/lib/api/learning'

// The Worker's learning as a flow that reads left to right: everything it noticed (gathering
// evidence), how much of that reached Sentinel's review, and how much is now in its brain
// (approved). Band heights are item counts, so the drop-off between stages shows at a glance. Every
// node, band and card is a control that opens that state on the board.

export type LearnState = LearnedItem['state']

export const LEARN_STATES: { state: LearnState; label: string; about: string; solid: string; mid: string; soft: string; text: string }[] = [
  { state: 'gathering', label: 'Gathering evidence', about: 'Seen in runs, but not yet confirmed by enough certified runs. It does not change how the Worker runs.', solid: 'var(--hue-cyan)', mid: '#3C9FD6', soft: 'bg-hue-cyan-soft', text: 'text-hue-cyan' },
  { state: 'waiting', label: 'Waiting for Sentinel', about: 'Confirmed by enough runs. Sentinel decides whether the Worker may use it.', solid: 'var(--hue-amber)', mid: '#E0A13B', soft: 'bg-hue-amber-soft', text: 'text-hue-amber' },
  { state: 'approved', label: 'Approved', about: 'Sentinel approved it, and the Worker uses it in its runs.', solid: 'var(--hue-teal)', mid: '#3FA394', soft: 'bg-hue-teal-soft', text: 'text-hue-teal' },
]
const META = Object.fromEntries(LEARN_STATES.map((s) => [s.state, s])) as Record<LearnState, (typeof LEARN_STATES)[number]>

export function countStates(items: LearnedItem[]): Record<LearnState, number> {
  const c: Record<LearnState, number> = { gathering: 0, waiting: 0, approved: 0 }
  for (const i of items) c[i.state] += 1
  return c
}

function useReducedMotion() {
  const [reduce, setReduce] = useState(() => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const on = () => setReduce(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return reduce
}

// ── Geometry (viewBox 1000 × 300) ──────────────────────────────────────────

const TOP = 34
const SPAN = 220
const NODE = 14
const X = { gathering: 10, waiting: 380, approved: 750 }

/**
 * Dots carrying learning along the forward bands, driven by requestAnimationFrame so they move the
 * same in every browser. With reduced motion asked for, one slower dot per band.
 */
function Particles({ paths, reduce }: { paths: string[]; reduce: boolean }) {
  const refs = useRef<(SVGPathElement | null)[]>([])
  const dots = useRef<(SVGCircleElement | null)[]>([])
  const per = reduce ? 1 : 3
  const plan = paths.flatMap((_, p) => [...Array(per)].map((__, k) => ({ p, offset: k / per, dur: reduce ? 7000 : 4200 })))
  useEffect(() => {
    let frame = 0
    const start = performance.now()
    const tick = (now: number) => {
      plan.forEach((d, i) => {
        const el = dots.current[i]
        const path = refs.current[d.p]
        if (!el || !path) return
        const t = ((((now - start) / d.dur + d.offset) % 1) + 1) % 1
        const pt = path.getPointAtLength(t * path.getTotalLength())
        el.setAttribute('cx', String(pt.x))
        el.setAttribute('cy', String(pt.y))
        el.setAttribute('opacity', String(t < 0.1 ? t / 0.1 : t > 0.88 ? (1 - t) / 0.12 : 1))
      })
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduce, paths.join('|')])
  return (
    <g className="pointer-events-none">
      {paths.map((d, i) => <path key={d} ref={(el) => { refs.current[i] = el }} d={d} fill="none" stroke="none" />)}
      {plan.map((_, i) => <circle key={i} ref={(el) => { dots.current[i] = el }} r="4.5" opacity="0" fill="white" stroke="var(--primary)" strokeWidth={2} />)}
    </g>
  )
}

/** The funnel drawing. Hidden below md, where the three cards carry the same numbers. */
function FlowSvg({ counts, focus, onSelect }: { counts: Record<LearnState, number>; focus: LearnState | null; onSelect: (s: LearnState) => void }) {
  const uid = useId().replace(/:/g, '')
  const reduce = useReducedMotion()
  const total = counts.gathering + counts.waiting + counts.approved
  const reached = counts.waiting + counts.approved
  const u = SPAN / Math.max(total, 1)
  const h = (n: number) => (n > 0 ? Math.max(n * u, 4) : 0)
  const hAll = h(total)
  const hReached = h(reached)
  const hApproved = h(counts.approved)
  const xg = X.gathering + NODE
  const xw = X.waiting + NODE
  const dim = (s: LearnState) => cn('cursor-pointer transition-opacity hover:opacity-100', focus && focus !== s ? 'opacity-35' : 'opacity-100')
  // A band from one node to the next, at the same height (the nodes are top-aligned).
  const band = (x1: number, x2: number, y1: number, y2: number) => `M${x1} ${y1} C${(x1 + x2) / 2} ${y1} ${(x1 + x2) / 2} ${y1} ${x2} ${y1} L${x2} ${y2} C${(x1 + x2) / 2} ${y2} ${(x1 + x2) / 2} ${y2} ${x1} ${y2} Z`
  // What stays behind at a stage, drifting down and fading out.
  const stay = (x: number, y1: number, y2: number, len: number) => `M${x} ${y1} C${x + len * 0.45} ${y1} ${x + len * 0.6} ${y1 + 24} ${x + len} ${y1 + 52} L${x + len} ${y2 + 40} C${x + len * 0.6} ${y2 + 14} ${x + len * 0.45} ${y2} ${x} ${y2} Z`
  const flows = [hReached > 0 ? `M${xg} ${TOP + hReached / 2} L${X.waiting} ${TOP + hReached / 2}` : null, hApproved > 0 ? `M${xw} ${TOP + hApproved / 2} L${X.approved} ${TOP + hApproved / 2}` : null].filter(Boolean) as string[]

  return (
    <svg viewBox="0 0 1000 300" overflow="visible" role="img" aria-label={`${total} items seen, ${reached} reached Sentinel review, ${counts.approved} approved`} className="mx-auto h-auto w-full max-w-[60rem]">
      <defs>
        <linearGradient id={`${uid}-gw`} x1="0" x2="1"><stop offset="0" stopColor={META.gathering.mid} stopOpacity={0.42} /><stop offset="1" stopColor={META.waiting.mid} stopOpacity={0.42} /></linearGradient>
        <linearGradient id={`${uid}-wa`} x1="0" x2="1"><stop offset="0" stopColor={META.waiting.mid} stopOpacity={0.42} /><stop offset="1" stopColor={META.approved.mid} stopOpacity={0.5} /></linearGradient>
        <linearGradient id={`${uid}-g0`} x1="0" x2="1"><stop offset="0" stopColor={META.gathering.mid} stopOpacity={0.3} /><stop offset="1" stopColor={META.gathering.mid} stopOpacity={0} /></linearGradient>
        <linearGradient id={`${uid}-w0`} x1="0" x2="1"><stop offset="0" stopColor={META.waiting.mid} stopOpacity={0.32} /><stop offset="1" stopColor={META.waiting.mid} stopOpacity={0} /></linearGradient>
      </defs>

      <g className="fill-foreground text-[14px] font-medium">
        <text x={X.gathering} y={TOP - 12}>Gathering evidence · {formatCount(total)} seen</text>
        <text x={X.waiting} y={TOP - 12}>Sentinel review · {formatCount(reached)} reached</text>
      </g>

      {/* Gathering: everything seen; the part that stays drifts off below */}
      <g onClick={() => onSelect('gathering')} className={dim('gathering')}>
        {counts.gathering > 0 && <path d={stay(xg, TOP + hReached, TOP + hAll, 230)} fill={`url(#${uid}-g0)`} />}
        <rect x={X.gathering} y={TOP} width={NODE} height={Math.max(hAll, 4)} rx={5} fill={META.gathering.solid} />
        {counts.gathering > 0 && <text x={xg + 150} y={TOP + hAll + 16} className="text-[14px] font-medium" fill={META.gathering.solid}>{formatCount(counts.gathering)} still gathering</text>}
      </g>

      {/* On to Sentinel review */}
      {hReached > 0 && (
        <g onClick={() => onSelect('waiting')} className={dim('waiting')}>
          <path d={band(xg, X.waiting, TOP, TOP + hReached)} fill={`url(#${uid}-gw)`} />
          {counts.waiting > 0 && <path d={stay(xw, TOP + hApproved, TOP + hReached, 190)} fill={`url(#${uid}-w0)`} />}
          <rect x={X.waiting} y={TOP} width={NODE} height={hReached} rx={5} fill={META.waiting.solid} />
          {counts.waiting > 0 && <text x={xw + 110} y={TOP + hReached + 16} className="text-[14px] font-medium" fill={META.waiting.solid}>{formatCount(counts.waiting)} waiting for Sentinel</text>}
        </g>
      )}

      {/* Into its brain */}
      <g onClick={() => onSelect('approved')} className={dim('approved')}>
        {hApproved > 0 && <path d={band(xw, X.approved, TOP, TOP + hApproved)} fill={`url(#${uid}-wa)`} />}
        {hApproved > 0 && <rect x={X.approved} y={TOP} width={NODE} height={hApproved} rx={5} fill={META.approved.solid} />}
        <foreignObject x={X.approved + 34} y={TOP - 2} width={200} height={96}>
          <div className={cn('flex h-full flex-col justify-center gap-1 rounded-xl px-4', META.approved.soft, focus === 'approved' && 'ring-2 ring-hue-teal')}>
            <span className={cn('flex items-center gap-1.5 text-meta font-medium', META.approved.text)}><Brain className="size-4" aria-hidden="true" />In its brain</span>
            <span className="flex items-baseline gap-2"><span className="text-[28px] leading-none font-medium tabular-nums">{formatCount(counts.approved)}</span><span className="text-meta text-muted-foreground">approved</span></span>
          </div>
        </foreignObject>
      </g>

      {flows.length > 0 && <Particles paths={flows} reduce={reduce} />}
    </svg>
  )
}

/** One state as a card under the flow: dot, label, count, a short note and the i, all inside. */
function StateCard({ s, count, note, focus, onSelect }: { s: LearnState; count: number; note: string | null; focus: LearnState | null; onSelect: (s: LearnState) => void }) {
  const m = META[s]
  return (
    <div className={cn('relative flex items-center gap-3 px-5 py-4 transition-colors hover:bg-muted/40', focus === s && 'bg-muted/50 shadow-[inset_0_-2px_0_var(--primary)]')}>
      <span className="size-2.5 shrink-0 rounded-full" style={{ background: m.solid }} aria-hidden="true" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-meta text-muted-foreground">{m.label}</span>
        <span className="block text-section tabular-nums">{formatCount(count)}</span>
      </span>
      {note && <span className={cn('relative z-10 hidden shrink-0 rounded-full px-2.5 py-0.5 text-meta font-medium lg:inline', m.soft, m.text)}>{note}</span>}
      <button type="button" onClick={() => onSelect(s)} aria-pressed={focus === s} className="absolute inset-0 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset">
        <span className="sr-only">Show {m.label} on the board</span>
      </button>
      <InfoTip label={`About ${m.label}`} className="relative z-10">{m.about}</InfoTip>
    </div>
  )
}

/**
 * The learning flow with its three state cards. `flush` drops the outer padding when it sits inside
 * a Panel that already has none.
 */
export function LearningFlow({ counts, focus = null, onSelect, cardsOnPhoneOnly = false }: { counts: Record<LearnState, number>; focus?: LearnState | null; onSelect: (s: LearnState) => void; /** Under a board whose columns already carry the counts: the state cards only stand in for the flow on a phone. */ cardsOnPhoneOnly?: boolean }) {
  const total = counts.gathering + counts.waiting + counts.approved
  const notes: Record<LearnState, string | null> = {
    gathering: counts.gathering > 0 ? 'not used yet' : null,
    waiting: counts.waiting > 0 ? 'needs review' : null,
    approved: total > 0 ? `${formatPercent(counts.approved / total)} of all` : null,
  }
  return (
    <div className="flex flex-col">
      <div className="hidden px-7 pt-5 pb-1 md:block">
        <FlowSvg counts={counts} focus={focus} onSelect={onSelect} />
      </div>
      <div className={cn('grid md:grid-cols-3 md:divide-x md:border-t max-md:divide-y', cardsOnPhoneOnly && 'md:hidden')}>
        {(['gathering', 'waiting', 'approved'] as LearnState[]).map((s) => <StateCard key={s} s={s} count={counts[s]} note={notes[s]} focus={focus} onSelect={onSelect} />)}
      </div>
    </div>
  )
}
