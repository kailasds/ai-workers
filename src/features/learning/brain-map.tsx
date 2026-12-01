import { useEffect, useId, useRef, useState } from 'react'
import { CircleCheck, CircleDashed, Hourglass, type LucideIcon } from 'lucide-react'
import { InfoTip } from '@/components/platform/info-tip'
import { formatCount } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { LearnedItem } from '@/lib/api/learning'

// The Worker's learning drawn as a brain seen from above. The right hemisphere is what it is still
// learning (gathering evidence at the front, waiting for Sentinel at the back); the left hemisphere
// is what it now knows (approved). Dots carry learning from right to left. Every part is a control
// that opens that state on the board.

export type LearnState = LearnedItem['state']

export const LEARN_STATES: { state: LearnState; label: string; short: string; icon: LucideIcon; about: string; hue: string; fill: string; soft: string; stroke: string; dot: string }[] = [
  { state: 'gathering', label: 'Gathering evidence', short: 'Gathering', icon: CircleDashed, about: 'Seen in runs, but not yet confirmed by enough certified runs. It does not change how the Worker runs.', hue: 'var(--hue-cyan)', fill: 'fill-hue-cyan-soft', soft: 'stroke-hue-cyan-soft', stroke: 'stroke-hue-cyan', dot: 'bg-hue-cyan' },
  { state: 'waiting', label: 'Waiting for Sentinel', short: 'Waiting', icon: Hourglass, about: 'Confirmed by enough runs. Sentinel decides whether the Worker may use it.', hue: 'var(--hue-amber)', fill: 'fill-hue-amber-soft', soft: 'stroke-hue-amber-soft', stroke: 'stroke-hue-amber', dot: 'bg-hue-amber' },
  { state: 'approved', label: 'Approved', short: 'Approved', icon: CircleCheck, about: 'Sentinel approved it, and the Worker uses it in its runs.', hue: 'var(--hue-teal)', fill: 'fill-hue-teal-soft', soft: 'stroke-hue-teal-soft', stroke: 'stroke-hue-teal', dot: 'bg-hue-teal' },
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

// ── Geometry, computed once ────────────────────────────────────────────────

type Pt = [number, number]
const f = (p: Pt) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`

/** A smooth curve through the points (Catmull-Rom as cubic Béziers). */
function smooth(pts: Pt[], closed: boolean) {
  const n = pts.length
  const at = (i: number) => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))])
  let d = `M${f(pts[0])}`
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    d += ` C${f([p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6])} ${f([p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6])} ${f(p2)}`
  }
  return closed ? `${d} Z` : d
}

/** A seeded random sequence, so the folds are the same on every render. */
function seeded(seed: number) {
  let s = seed
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
}

/**
 * The left hemisphere seen from above, in real proportions: longer than wide, a blunt frontal pole
 * at the top, widest behind the middle, a slightly narrower occipital pole at the bottom, a gently
 * lobed outer edge and a straight inner edge along the fissure.
 */
const OUTLINE: Pt[] = (() => {
  const pts: Pt[] = []
  for (let k = 0; k <= 60; k++) {
    const t = -1.52 + (3.04 * k) / 60
    const bump = 1 + 0.012 * Math.sin(t * 13 + 0.4) + 0.008 * Math.sin(t * 29 + 1.1)
    const width = 150 * Math.pow(Math.cos(t), 0.78) * (1 + 0.07 * Math.sin(t)) * bump
    pts.push([196 - width, 196 + 180 * Math.sin(t) * (1 + 0.004 * Math.sin(t * 17))])
  }
  for (const y of [362, 300, 196, 92, 30]) pts.push([y > 80 && y < 320 ? 196 : 195, y])
  return pts
})()
const HEMI = smooth(OUTLINE, true)

function inside([x, y]: Pt) {
  let hit = false
  for (let i = 0, j = OUTLINE.length - 1; i < OUTLINE.length; j = i++) {
    const [xi, yi] = OUTLINE[i]
    const [xj, yj] = OUTLINE[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit
  }
  return hit
}

/**
 * The gyri: evenly spaced winding ridges that follow a smooth swirling field, packed so that only a
 * thin groove (a sulcus) is left between neighbours, the way the folds of a real cortex look.
 * Returned as one path string so each layer is a single SVG element.
 */
function gyri(seed: number): string {
  const r = seeded(seed)
  const ph = [r() * 6.3, r() * 6.3, r() * 6.3, r() * 6.3, r() * 6.3]
  const dir = (x: number, y: number): Pt => {
    const a = 1.7 * Math.sin(x / 31 + ph[0]) + 1.4 * Math.sin(y / 26 + ph[1]) + 1.1 * Math.sin((x + y) / 19 + ph[2]) + 0.8 * Math.sin((x - y) / 14 + ph[3]) + 0.5 * Math.sin(y / 9 + ph[4])
    return [Math.cos(a), Math.sin(a)]
  }
  const DSEP = 11.5
  const DTEST = 6
  const STEP = 1.5
  const grid = new Map<string, Pt[]>()
  const key = (x: number, y: number) => `${Math.floor(x / DSEP)},${Math.floor(y / DSEP)}`
  const crowded = (p: Pt, d: number) => {
    const cx = Math.floor(p[0] / DSEP)
    const cy = Math.floor(p[1] / DSEP)
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++)
        for (const q of grid.get(`${cx + i},${cy + j}`) ?? []) if ((q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 < d * d) return true
    return false
  }
  const trace = (start: Pt) => {
    const halves: Pt[][] = []
    for (const sign of [1, -1]) {
      const out: Pt[] = []
      let p = start
      for (let k = 0; k < 75; k++) {
        const [dx, dy] = dir(p[0], p[1])
        const n: Pt = [p[0] + sign * dx * STEP, p[1] + sign * dy * STEP]
        if (!inside(n) || crowded(n, DTEST)) break
        out.push(n)
        p = n
      }
      halves.push(out)
    }
    return [...halves[1].reverse(), start, ...halves[0]]
  }
  const seeds: Pt[] = []
  for (let y = 4; y < 396; y += 8) for (let x = 4; x < 200; x += 8) seeds.push([x + (r() - 0.5) * 6, y + (r() - 0.5) * 6])
  for (let i = seeds.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1))
    ;[seeds[i], seeds[j]] = [seeds[j], seeds[i]]
  }
  const paths: string[] = []
  for (const s of seeds) {
    if (!inside(s) || crowded(s, DSEP)) continue
    const line = trace(s)
    if (line.length < 7) continue
    for (const q of line) {
      const k = key(q[0], q[1])
      grid.set(k, [...(grid.get(k) ?? []), q])
    }
    paths.push(smooth(line.filter((_, i) => i % 3 === 0 || i === line.length - 1), false))
  }
  return paths.join(' ')
}
const GYRI_LEFT = gyri(11)
const GYRI_RIGHT = gyri(29)

const MIRROR = 'translate(400 0) scale(-1 1)'
// The right hemisphere splits along a groove like the central sulcus: front (gathering) above it,
// back (waiting) below.
const SPLIT = 'C214 184 232 196 252 186 C298 162 344 198 400 172'
const FRONT = 'M200 0 H400 V172 C344 198 298 162 252 186 C232 196 214 184 200 192 Z'
const BACK = 'M200 400 H400 V172 C344 198 298 162 252 186 C232 196 214 184 200 192 Z'
// Learning moves front-right → back-right, then across the middle into the left hemisphere.
const FLOW_A = 'M318 128 C344 170 344 224 320 266'
const FLOW_B = 'M290 326 C246 354 166 344 124 262'

// ── Drawing ────────────────────────────────────────────────────────────────

/**
 * One hemisphere (in left-hemisphere coordinates), tinted for a state: tinted grooves, raised gyri
 * with a shadow below and a highlight above each, edge shading, a sheen and the outline.
 */
function Hemisphere({ uid, state, gyri: lines, focused }: { uid: string; state: LearnState; gyri: string; focused: boolean }) {
  const m = META[state]
  return (
    <>
      <g clipPath={`url(#${uid}-hemi)`}>
        <path d={HEMI} className={m.fill} />
        <path d={HEMI} fill={m.hue} fillOpacity={0.42} />
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d={lines} stroke={m.hue} strokeOpacity={0.4} strokeWidth={11.5} transform="translate(0.9 1.4)" />
          <path d={lines} className={m.soft} strokeWidth={10} />
          <path d={lines} stroke="white" strokeOpacity={0.55} strokeWidth={3} transform="translate(-1 -1.6)" />
        </g>
        <path d={HEMI} fill={`url(#${uid}-shade-${state})`} />
        <path d={HEMI} fill="none" stroke={m.hue} strokeOpacity={0.35} strokeWidth={18} filter={`url(#${uid}-blur5)`} />
        <ellipse cx="118" cy="110" rx="62" ry="34" fill="white" opacity={0.32} filter={`url(#${uid}-blur8)`} />
      </g>
      <path d={HEMI} fill="none" className={m.stroke} strokeWidth={focused ? 3.5 : 1.6} />
    </>
  )
}

/**
 * Dots travelling the two flow paths, driven by requestAnimationFrame so they move the same in every
 * browser. Small and slow on purpose; with reduced motion asked for, one slower dot per path.
 */
function Particles({ reduce }: { reduce: boolean }) {
  const pathA = useRef<SVGPathElement>(null)
  const pathB = useRef<SVGPathElement>(null)
  const dots = useRef<(SVGCircleElement | null)[]>([])
  const plan = reduce
    ? [{ path: 0, offset: 0, dur: 6000 }, { path: 1, offset: 0.5, dur: 7000 }]
    : [0, 1, 2].map((i) => ({ path: 0, offset: i / 3, dur: 3300 })).concat([0, 1, 2, 3].map((i) => ({ path: 1, offset: i / 4, dur: 4000 })))
  useEffect(() => {
    let frame = 0
    const start = performance.now()
    const tick = (now: number) => {
      plan.forEach((p, i) => {
        const el = dots.current[i]
        const path = (p.path === 0 ? pathA : pathB).current
        if (!el || !path) return
        const t = ((((now - start) / p.dur + p.offset) % 1) + 1) % 1
        const pt = path.getPointAtLength(t * path.getTotalLength())
        el.setAttribute('cx', String(pt.x))
        el.setAttribute('cy', String(pt.y))
        el.setAttribute('opacity', String(t < 0.12 ? t / 0.12 : t > 0.85 ? (1 - t) / 0.15 : 1))
      })
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduce])
  return (
    <>
      <path ref={pathA} d={FLOW_A} fill="none" stroke="none" />
      <path ref={pathB} d={FLOW_B} fill="none" stroke="none" />
      {plan.map((p, i) => (
        <circle key={i} ref={(el) => { dots.current[i] = el }} r="5" opacity="0" stroke="white" strokeWidth={2} className={p.path === 0 ? 'fill-hue-cyan' : 'fill-primary'} />
      ))}
    </>
  )
}

/** The brain drawing alone. Regions call onSelect; the focused one is outlined, the others dimmed. */
function BrainSvg({ counts, focus, onSelect, compact, className }: { counts: Record<LearnState, number>; focus: LearnState | null; onSelect: (s: LearnState) => void; compact: boolean; className?: string }) {
  const uid = useId().replace(/:/g, '')
  const reduce = useReducedMotion()
  const region = (s: LearnState) => cn('cursor-pointer transition-[opacity,filter] hover:brightness-[1.03]', focus && focus !== s ? 'opacity-45 hover:opacity-80' : 'opacity-100')
  const label = (s: LearnState, x: number, y: number) => (
    <g className="pointer-events-none" paintOrder="stroke" stroke="var(--card)" strokeLinejoin="round">
      <text x={x} y={y} textAnchor="middle" strokeWidth={6} className="fill-foreground text-[36px] font-medium tabular-nums">{formatCount(counts[s])}</text>
      {!compact && <text x={x} y={y + 21} textAnchor="middle" strokeWidth={4} className="fill-muted-foreground text-[13px] font-medium">{META[s].short}</text>}
    </g>
  )
  const flowing = counts.gathering + counts.waiting > 0
  return (
    <svg viewBox="0 0 400 400" role="img" aria-label={`Approved ${counts.approved}, waiting for Sentinel ${counts.waiting}, gathering evidence ${counts.gathering}`} className={cn('h-auto w-full overflow-visible', className)}>
      <defs>
        <clipPath id={`${uid}-hemi`}><path d={HEMI} /></clipPath>
        <clipPath id={`${uid}-front`}><path d={FRONT} /></clipPath>
        <clipPath id={`${uid}-back`}><path d={BACK} /></clipPath>
        <clipPath id={`${uid}-right`}><path d={HEMI} transform={MIRROR} /></clipPath>
        <filter id={`${uid}-blur5`} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="5" /></filter>
        <filter id={`${uid}-blur8`} x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="8" /></filter>
        {LEARN_STATES.map((s) => (
          <radialGradient key={s.state} id={`${uid}-shade-${s.state}`} cx="42%" cy="40%" r="68%">
            <stop offset="0%" stopColor={s.hue} stopOpacity={0} />
            <stop offset="70%" stopColor={s.hue} stopOpacity={0.08} />
            <stop offset="100%" stopColor={s.hue} stopOpacity={0.26} />
          </radialGradient>
        ))}
      </defs>

      <ellipse cx="200" cy="386" rx="140" ry="9" className="fill-foreground" opacity={0.1} filter={`url(#${uid}-blur5)`} />

      <path d="M200 24 C199 120 199 280 200 372" className="stroke-foreground" strokeOpacity={0.22} strokeWidth={3} strokeLinecap="round" fill="none" />

      {/* Left hemisphere: approved */}
      <g onClick={() => onSelect('approved')} className={region('approved')}>
        <Hemisphere uid={uid} state="approved" gyri={GYRI_LEFT} focused={focus === 'approved'} />
      </g>

      {/* Right hemisphere: gathering at the front, waiting at the back, split along a groove */}
      <g onClick={() => onSelect('gathering')} className={region('gathering')} clipPath={`url(#${uid}-front)`}>
        <g transform={MIRROR}><Hemisphere uid={uid} state="gathering" gyri={GYRI_RIGHT} focused={focus === 'gathering'} /></g>
      </g>
      <g onClick={() => onSelect('waiting')} className={region('waiting')} clipPath={`url(#${uid}-back)`}>
        <g transform={MIRROR}><Hemisphere uid={uid} state="waiting" gyri={GYRI_RIGHT} focused={focus === 'waiting'} /></g>
      </g>
      <g clipPath={`url(#${uid}-right)`} fill="none" strokeLinecap="round" className="pointer-events-none">
        <path d={`M200 196 ${SPLIT}`} stroke="white" strokeOpacity={0.7} strokeWidth={5} transform="translate(0 4)" />
        <path d={`M200 192 ${SPLIT}`} className="stroke-foreground" strokeOpacity={0.4} strokeWidth={3} />
      </g>

      {/* The flow of learning, right to left */}
      <g className="pointer-events-none" fill="none">
        <path d={FLOW_A} className="brain-flow stroke-primary/45 stroke-[2]" strokeDasharray="3 7" />
        <path d={FLOW_B} className="brain-flow stroke-primary/45 stroke-[2]" strokeDasharray="3 7" />
        {flowing && <Particles reduce={reduce} />}
      </g>

      {label('approved', 118, 206)}
      {label('gathering', 282, 112)}
      {label('waiting', 282, 292)}
    </svg>
  )
}

/**
 * One state as a card beside the brain: dot, label, count, and its meaning behind the i inside the
 * card. The whole card opens that state on the board; the i is its own control above it.
 */
function StateCard({ s, count, focus, onSelect, compact }: { s: LearnState; count: number; focus: LearnState | null; onSelect: (s: LearnState) => void; compact: boolean }) {
  const m = META[s]
  return (
    <div className={cn('relative flex w-full items-center gap-3 rounded-block border bg-card transition-colors hover:border-primary/40 md:w-60', compact ? 'px-3 py-2' : 'px-4 py-3', focus === s && 'border-primary ring-2 ring-primary/20')}>
      <span className={cn('size-2.5 shrink-0 rounded-full', m.dot)} aria-hidden="true" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-meta text-muted-foreground">{m.label}</span>
        <span className={cn('block tabular-nums', compact ? 'text-item' : 'text-section')}>{formatCount(count)}</span>
      </span>
      <button type="button" onClick={() => onSelect(s)} aria-pressed={focus === s} className="absolute inset-0 rounded-block outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <span className="sr-only">Show {m.label} on the board</span>
      </button>
      <InfoTip label={`About ${m.label}`} className="relative z-10">{m.about}</InfoTip>
    </div>
  )
}

/**
 * The brain with its three states around it: Approved on the left (what it knows), Gathering
 * evidence and Waiting for Sentinel on the right (what it is still learning).
 */
export function BrainMap({ counts, focus = null, onSelect, compact = false }: { counts: Record<LearnState, number>; focus?: LearnState | null; onSelect: (s: LearnState) => void; compact?: boolean }) {
  return (
    <div className={cn('grid items-center gap-4 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]', compact ? 'md:gap-6' : 'md:gap-10')}>
      <div className="order-2 flex flex-col gap-2 md:order-1 md:items-end">
        <p className="text-overline text-muted-foreground">Left brain · knows</p>
        <StateCard s="approved" count={counts.approved} focus={focus} onSelect={onSelect} compact={compact} />
      </div>
      <BrainSvg counts={counts} focus={focus} onSelect={onSelect} compact={compact} className={cn('order-1 mx-auto md:order-2', compact ? 'max-w-56' : 'max-w-96')} />
      <div className="order-3 flex flex-col gap-2 md:items-start">
        <p className="text-overline text-muted-foreground">Right brain · learning</p>
        <StateCard s="gathering" count={counts.gathering} focus={focus} onSelect={onSelect} compact={compact} />
        <StateCard s="waiting" count={counts.waiting} focus={focus} onSelect={onSelect} compact={compact} />
      </div>
    </div>
  )
}
