import { useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router'
import { ArrowRight, Bot, Eye, EyeOff, Lock, ShieldCheck, UserRound } from 'lucide-react'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from '@/components/ui/input-group'
import { Label } from '@/components/ui/label'
import { Spinner } from '@/components/ui/spinner'
import { LoginScene } from './login-scene'

function PublicFrame({ title, lead, children }: { title: string; lead: string; children: React.ReactNode }) {
  return (
    <main className="grid min-h-svh place-items-center bg-muted/40 px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-[10px] bg-primary text-primary-foreground"><Bot className="size-5" aria-hidden="true" /></span>
          <span className="leading-tight"><span className="block text-item">AI Worker Platform</span><span className="block text-meta text-muted-foreground">Tata Consultancy Services</span></span>
        </div>
        <Card className="gap-5 p-6">
          <div>
            <h1 className="text-section">{title}</h1>
            <p className="mt-1 text-meta text-muted-foreground">{lead}</p>
          </div>
          {children}
        </Card>
        <p className="mt-6 text-center text-meta text-muted-foreground">Demo mode · nothing leaves this browser</p>
      </div>
    </main>
  )
}

/// MOCK: no backend call yet. Any username with a password signs in and opens Home. The real
// console will post credentials to its own API, which sets an httpOnly cookie.
export function LoginPage() {
  const navigate = useNavigate()
  const { state } = useLocation() as { state: { from?: string } | null }
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [tried, setTried] = useState(false)
  const missingUser = tried && !username.trim()
  const missingPass = tried && !password

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    setTried(true)
    if (!username.trim() || !password) return
    setBusy(true)
    setTimeout(() => navigate(state?.from ?? '/workers', { replace: true }), 700)
  }

  return (
    <main className="grid min-h-svh bg-card lg:grid-cols-[1.15fr_1fr]">
      {/* The brand panel. On phones it becomes a short header above the form. */}
      <section className="h-24 lg:h-auto">
        <LoginScene />
      </section>

      <section className="flex items-center justify-center px-6 py-12 sm:px-10">
        <div className="login-rise w-full max-w-sm">
          <h1 className="text-page">Welcome back</h1>
          <p className="mt-2 text-body text-muted-foreground">Sign in to your AI Worker Platform account.</p>

          <form onSubmit={submit} noValidate className="mt-8 flex flex-col gap-5">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="username">Username</Label>
              <InputGroup className="h-11">
                <InputGroupAddon><UserRound aria-hidden="true" /></InputGroupAddon>
                <InputGroupInput id="username" autoComplete="username" autoFocus placeholder="Your username" value={username} onChange={(e) => setUsername(e.target.value)} aria-invalid={missingUser || undefined} aria-describedby={missingUser ? 'username-error' : undefined} />
              </InputGroup>
              {missingUser && <p id="username-error" className="text-meta text-destructive">Enter your username.</p>}
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="password">Password</Label>
              <InputGroup className="h-11">
                <InputGroupAddon><Lock aria-hidden="true" /></InputGroupAddon>
                <InputGroupInput id="password" type={show ? 'text' : 'password'} autoComplete="current-password" placeholder="Your password" value={password} onChange={(e) => setPassword(e.target.value)} aria-invalid={missingPass || undefined} aria-describedby={missingPass ? 'password-error' : undefined} />
                <InputGroupAddon align="inline-end">
                  <InputGroupButton size="icon-xs" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show}>
                    {show ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
                  </InputGroupButton>
                </InputGroupAddon>
              </InputGroup>
              {missingPass && <p id="password-error" className="text-meta text-destructive">Enter your password.</p>}
            </div>
            <Button type="submit" size="lg" className="group mt-1 h-11" disabled={busy}>
              {busy ? <Spinner /> : null}
              {busy ? 'Signing in…' : 'Sign in'}
              {!busy && <ArrowRight className="transition-transform group-hover:translate-x-0.5" aria-hidden="true" />}
            </Button>
          </form>

          <p className="mt-10 flex items-center gap-2 text-meta text-muted-foreground">
            <ShieldCheck className="size-4" aria-hidden="true" />
            Demo mode · nothing leaves this browser
          </p>
        </div>
      </section>
    </main>
  )
}

export function ForgotPage() {
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  return (
    <PublicFrame title="Reset your password" lead="We send a link to the address on the account. The link expires in one hour.">
      {sent ? (
        // Identical whether or not the address has an account.
        <Alert role="status"><AlertTitle className="text-item">Check your email</AlertTitle><AlertDescription>If that email has an account, we’ve sent a reset link.</AlertDescription></Alert>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); setSent(true) }} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5"><Label htmlFor="email">Work email</Label><Input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
          <Button type="submit">Send link</Button>
        </form>
      )}
      <Link to="/login" className="text-meta underline underline-offset-4">Back to sign in</Link>
    </PublicFrame>
  )
}

export function SetPasswordPage({ mode }: { mode: 'invite' | 'reset' }) {
  const [params] = useSearchParams()
  const token = params.get('token')
  const [a, setA] = useState('')
  const [b, setB] = useState('')
  const [done, setDone] = useState(false)
  const strong = a.length >= 8 && /[A-Z]/.test(a) && /[a-z]/.test(a) && /\d/.test(a) && /[^A-Za-z0-9]/.test(a)
  const title = mode === 'invite' ? 'Set up your account' : 'Choose a new password'
  if (!token) return <PublicFrame title={title} lead="This link is incomplete."><Link to="/login" className="text-meta underline underline-offset-4">Back to sign in</Link></PublicFrame>
  return (
    <PublicFrame title={title} lead="At least 8 characters, with an upper-case letter, a lower-case letter, a digit and a symbol.">
      {done ? (
        <Alert role="status"><AlertTitle className="text-item">You can sign in now.</AlertTitle></Alert>
      ) : (
        <form onSubmit={(e) => { e.preventDefault(); if (strong && a === b) setDone(true) }} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5"><Label htmlFor="p1">New password</Label><Input id="p1" type="password" autoComplete="new-password" value={a} onChange={(e) => setA(e.target.value)} /></div>
          <div className="flex flex-col gap-1.5"><Label htmlFor="p2">Confirm password</Label><Input id="p2" type="password" autoComplete="new-password" value={b} onChange={(e) => setB(e.target.value)} aria-invalid={b !== '' && a !== b} />{b !== '' && a !== b && <p className="text-meta text-destructive">Passwords don’t match.</p>}</div>
          <Button type="submit" disabled={!strong || a !== b}>{mode === 'invite' ? 'Activate account' : 'Set new password'}</Button>
        </form>
      )}
      <Link to="/login" className="text-meta underline underline-offset-4">Back to sign in</Link>
    </PublicFrame>
  )
}
