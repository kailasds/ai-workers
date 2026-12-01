import { Hammer, Hexagon, PackageCheck, ShieldCheck, type LucideIcon } from 'lucide-react'

// The sign-in page's brand panel: the brand blue with a faint dot grid and two soft lights that
// drift very slowly, the logo, one headline and three lines on what the platform does. The only
// motion is that drift and a single fade-in of the text; nothing spins or bounces.

const POINTS: { icon: LucideIcon; text: string }[] = [
  { icon: Hammer, text: 'Compose Workers with a clear Definition of Done' },
  { icon: PackageCheck, text: 'Seal them into versioned Packages and deliver' },
  { icon: ShieldCheck, text: 'Govern every run and decision with Sentinel' },
]

export function LoginScene() {
  return (
    <div className="login-scene relative flex h-full w-full flex-col justify-between overflow-hidden p-6 text-white lg:p-12">
      <div aria-hidden="true" className="login-dots" />
      <div aria-hidden="true" className="login-light login-light-a" />
      <div aria-hidden="true" className="login-light login-light-b" />

      <span className="relative flex items-center gap-3">
        <span aria-hidden="true" className="grid size-10 place-items-center rounded-xl bg-white/15 ring-1 ring-white/25">
          <Hexagon className="size-5" />
        </span>
        <span className="text-section">AI Worker Platform</span>
      </span>

      <div className="relative hidden max-w-lg lg:block">
        <h2 className="login-fade text-[2.25rem] leading-[1.15] font-medium text-balance">Accountable AI Workers, from first draft to customer delivery.</h2>
        <ul className="mt-10 flex flex-col gap-5">
          {POINTS.map((p, i) => (
            <li key={p.text} className="login-fade flex items-center gap-4 text-body text-white/85" style={{ animationDelay: `${0.15 + i * 0.1}s` }}>
              <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-lg bg-white/10 ring-1 ring-white/20">
                <p.icon className="size-[18px]" />
              </span>
              {p.text}
            </li>
          ))}
        </ul>
      </div>

      <p className="relative hidden text-meta text-white/60 lg:block">Tata Consultancy Services</p>
    </div>
  )
}
