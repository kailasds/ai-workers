import { useMemo, useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router'
import { ArrowLeft, FolderOpen } from 'lucide-react'
import { Select as SelectPrimitive } from 'radix-ui'
import { HUE, workerTypeMeta } from '@/components/platform/hue'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { RadioGroup } from '@/components/ui/radio-group'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Spinner } from '@/components/ui/spinner'
import { PageContainer } from '@/components/platform/page-container'
import { PageHeader } from '@/components/platform/page-header'
import { useResource } from '@/hooks/use-resource'
import { getGeographies, getWorkerTypes } from '@/lib/api/catalog'
import { createDraft } from '@/lib/api/compose'
import { cn } from '@/lib/utils'
import { ChoiceCard } from './choice-card'
import { BUSINESS_DOMAINS, CONTEXTS, contextOf, IDENTITIES, identityOf, spiffePreview, STEPS, widerContexts, type ContextOption, type IdentityOption } from './compose-model'
import { ComposeStepper, type StepState } from './compose-stepper'
import { DeclarationPanel } from './worker-panel'

const NONE = '__none'

// The earlier form: three numbered decisions, all visible; later ones wait (dimmed) until the
// one before is made, so the whole shape of the declaration is readable up front.
function Step({ n, title, active, children }: { n: number; title: string; active: boolean; children: React.ReactNode }) {
  return (
    <section aria-labelledby={`step-${n}`} className={cn('flex flex-col gap-4', !active && 'opacity-50')}>
      <div className="flex items-baseline gap-3">
        <span className="grid size-6 shrink-0 place-items-center rounded-full bg-primary text-meta font-semibold text-primary-foreground tabular-nums" aria-hidden="true">{n}</span>
        <div>
          <h3 id={`step-${n}`} className="text-item font-semibold">{title}</h3>
        </div>
      </div>
      <div className="sm:pl-9">{children}</div>
    </section>
  )
}

/**
 * One identity in the picker: its name and scope count, what estates it covers, and, when no
 * bounded context is admitted for it yet, why it cannot be chosen. Only the name shows in the trigger.
 */
function IdentityItem({ identity, scopes }: { identity: IdentityOption; scopes: number }) {
  const available = identity.availability === 'available'
  return (
    <SelectPrimitive.Item
      value={identity.key}
      disabled={!available}
      className="flex cursor-default flex-col gap-1 rounded-lg px-3 py-2.5 outline-hidden select-none focus:bg-muted data-[state=checked]:bg-primary-soft data-disabled:pointer-events-none"
    >
      <span className="flex items-baseline justify-between gap-4">
        <span className={cn('text-item font-semibold', !available && 'text-muted-foreground')}>
          <SelectPrimitive.ItemText>{identity.label}</SelectPrimitive.ItemText>
        </span>
        {available && <span className="shrink-0 text-meta text-muted-foreground tabular-nums">{scopes} {scopes === 1 ? 'scope' : 'scopes'}</span>}
      </span>
      <span className="text-meta text-muted-foreground">{identity.summary}</span>
      {!available && <span className="text-meta font-medium text-warning">Available later. No bounded context is admitted for it yet.</span>}
    </SelectPrimitive.Item>
  )
}

/** A laddered context reads as its shared base plus what this step adds, the additions in the primary colour. */
function ContextTitle({ c }: { c: ContextOption }) {
  if (!c.stages) return c.label
  return (
    <>
      {c.stages.base}
      {c.stages.additions.map((a) => (
        <span key={a} className="text-primary-strong"> + {a}</span>
      ))}
    </>
  )
}

export function DeclarationPage() {
  const navigate = useNavigate()
  const types = useResource('worker-types', (signal) => getWorkerTypes({ signal }))
  const geos = useResource('geographies', (signal) => getGeographies({ signal }))

  // The kind of work is chosen before the stepper, on /compose; it arrives in the URL.
  const [params] = useSearchParams()
  const type = params.get('type')
  const [identity, setIdentity] = useState<string | null>(null)
  const [domain, setDomain] = useState<string | null>(null)
  const [geography, setGeography] = useState<string | null>(null)
  const [context, setContext] = useState<string | null>(null)
  const [growth, setGrowth] = useState<'keep' | 'allow'>('keep')
  const [ceiling, setCeiling] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [auto, setAuto] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const identities = IDENTITIES.filter((i) => i.workerType === type)
  const contexts = CONTEXTS.filter((c) => c.identity === identity)
  const wider = context ? widerContexts(context) : []
  const ctx = contextOf(context)
  const geo = geos.data?.geographies.find((g) => g.key === geography) ?? null
  const nameInvalid = name.trim().length === 1
  const ready = Boolean(context) && !busy && !nameInvalid
  const typeLabel = types.data?.types.find((t) => t.key === type)?.display_name ?? null

  // Changing an earlier decision clears the ones that depended on it.
  const chooseIdentity = (v: string) => {
    setIdentity(v)
    setContext(null)
    setCeiling(null)
    setGrowth('keep')
  }

  const confirm = async () => {
    if (!type || !identity || !context) return
    setBusy(true)
    setError(null)
    try {
      const draft = await createDraft({ name, worker_type: type, identity_key: identity, business_domain_key: domain, geography, context_key: context, growth_ceiling: growth === 'allow' ? ceiling : null, auto_assemble: auto })
      navigate(`/compose/guided/${draft.composition_id}${auto ? '' : '?mode=review'}`)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The draft could not be created.')
      setBusy(false)
    }
  }

  const identifier = useMemo(() => spiffePreview(type, identity, domain, context, name || ctx?.label || ''), [type, identity, domain, context, name, ctx])

  const typeMeta = type ? workerTypeMeta(type) : null
  const knownType = !types.data || types.data.types.some((t) => t.key === type && t.availability === 'available')
  if (!type || !knownType) return <Navigate to="/compose" replace />

  const stepStates = Object.fromEntries(STEPS.map((st, i) => [st.key, i === 0 ? 'current' : 'upcoming'])) as Record<(typeof STEPS)[number]['key'], StepState>

  return (
    <PageContainer className="gap-8">
      <PageHeader
        crumbs={[{ label: 'Home', to: '/workers' }, { label: 'Compose', to: '/compose' }, { label: typeLabel ?? 'New Worker' }]}
        title="Compose an AI Worker"
        actions={
          <Button asChild variant="outline">
            <Link to="/compose/drafts"><FolderOpen aria-hidden="true" />Saved drafts</Link>
          </Button>
        }
      />

      <ComposeStepper states={stepStates} />

      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:grid-cols-[22rem_minmax(0,1fr)] xl:grid-cols-[24rem_minmax(0,1fr)]">
        <div className="flex min-w-0 flex-col gap-5">
          <div className="rounded-xl border bg-card p-5 sm:p-8">
            <p className="text-overline font-semibold text-primary-strong uppercase">Step 1 of {STEPS.length}</p>
            <h2 className="mt-2 text-section">Define the Worker</h2>

            {typeMeta && (
              <div className={cn('mt-6 flex items-center gap-3 rounded-block p-3', HUE[typeMeta.hue].soft)}>
                <span aria-hidden="true" className={cn('grid size-10 shrink-0 place-items-center rounded-block [&>svg]:size-5', HUE[typeMeta.hue].solid)}><typeMeta.icon /></span>
                <span className="min-w-0 flex-1">
                  <span className={cn('block text-overline', HUE[typeMeta.hue].text)}>Kind of work</span>
                  <span className="block truncate text-item">{typeLabel ?? typeMeta.short}</span>
                </span>
                <Button asChild variant="ghost" size="sm"><Link to="/compose">Change</Link></Button>
              </div>
            )}

            <div className="mt-8 flex flex-col gap-10">
              <Step n={1} title="Basics" active>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="flex flex-col gap-1.5 sm:col-span-2">
                    <Label htmlFor="identity">Identity</Label>
                    <Select value={identity ?? ''} onValueChange={chooseIdentity} disabled={!type}>
                      <SelectTrigger id="identity" className="w-full"><SelectValue placeholder={type ? 'Choose an identity' : 'Choose a Worker type first'} /></SelectTrigger>
                      <SelectContent position="popper" className="max-h-96 w-(--radix-select-trigger-width) p-1">
                        {identities.map((i) => (
                          <IdentityItem key={i.key} identity={i} scopes={CONTEXTS.filter((c) => c.identity === i.key).length} />
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="domain">Business domain <span className="font-normal text-muted-foreground">· optional</span></Label>
                    <Select value={domain ?? NONE} onValueChange={(v) => setDomain(v === NONE ? null : v)} disabled={!type}>
                      <SelectTrigger id="domain" className="w-full"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value={NONE}>No business domain</SelectItem>
                        {BUSINESS_DOMAINS.map((d) => (
                          <SelectItem key={d.key} value={d.key} textValue={d.label}>
                            <span className="flex min-w-0 flex-col">
                              <span>{d.label}{d.skills !== undefined && <span className="text-muted-foreground"> · {d.skills} Skills{d.languages ? ` · ${d.languages} Domain-Specific ${d.languages === 1 ? 'Language' : 'Languages'}` : ''}</span>}</span>
                              {d.summary && <span className="text-meta text-muted-foreground">{d.summary}</span>}
                            </span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <Label htmlFor="geography">Geography <span className="font-normal text-muted-foreground">· optional</span></Label>
                    <Select value={geography ?? NONE} onValueChange={(v) => setGeography(v === NONE ? null : v)} disabled={!type || !geos.data}>
                      <SelectTrigger id="geography" className="w-full"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value={NONE}>Not stated</SelectItem>
                        {geos.data?.geographies.map((g) => (
                          <SelectItem key={g.key} value={g.key}>{g.display_name} <span className="text-muted-foreground">· {g.eval_count} compliance checks</span></SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <p className="text-meta text-muted-foreground">{geo ? (geo.review_note ?? geo.summary) : 'Only affects which compliance checks apply. Not the deployment region.'}</p>
                  </div>
                </div>
              </Step>

              <Step n={2} title="Scope" active={Boolean(identity)}>
                {!identity ? (
                  <p className="text-body text-muted-foreground">Choose an identity first.</p>
                ) : contexts.length === 0 ? (
                  <p className="text-body text-muted-foreground">{identityOf(identity)?.label} entitles no bounded context yet.</p>
                ) : (
                  <div className="flex flex-col gap-6">
                    <RadioGroup value={context ?? ''} onValueChange={(v) => { setContext(v); setCeiling(null); setGrowth('keep') }} aria-label="Bounded context" className="gap-2">
                      {contexts.map((c) => (
                        <ChoiceCard
                          key={c.key}
                          id={`ctx-${c.key}`}
                          value={c.key}
                          selected={context === c.key}
                          title={<ContextTitle c={c} />}
                          detail={c.stages ? c.label : c.adds ? `+ ${c.adds}` : c.includes}
                          meta={`${c.excludes.length} excluded`}
                          disabledReason={c.availability !== 'available' ? 'In build · Available later' : null}
                        >
                          {context === c.key && (
                            <span className="mt-3 block border-t border-primary/20 pt-3 text-meta text-muted-foreground">
                              <span className="block font-medium text-foreground">Produces</span>
                              {c.outcome}
                              {c.procedure && <span className="mt-2 block"><span className="font-medium text-foreground">Procedure</span> {c.procedure}</span>}
                              {c.includesList && (
                                <span className="mt-2 block">
                                  <span className="block font-medium text-foreground">Includes</span>
                                  {c.includesList.map((x) => <span key={x} className="block">· {x}</span>)}
                                </span>
                              )}
                            </span>
                          )}
                        </ChoiceCard>
                      ))}
                    </RadioGroup>

                    {ctx && (
                      <div className="flex flex-col gap-3">
                        <p className="text-item font-semibold">Can it expand its scope later?</p>
                        <RadioGroup value={growth} onValueChange={(v) => setGrowth(v as 'keep' | 'allow')} className="gap-2">
                          <ChoiceCard id="growth-keep" value="keep" selected={growth === 'keep'} title="Keep this scope" />
                          <ChoiceCard
                            id="growth-allow"
                            value="allow"
                            selected={growth === 'allow'}
                            title="Allow it to expand"
                            detail="Sentinel flags when the Worker is ready for the next scope, up to the limit you set. Nothing changes automatically."
                            disabledReason={wider.length === 0 ? 'This is already the widest scope.' : null}
                          >
                            {growth === 'allow' && wider.length > 0 && (
                              <Select value={ceiling ?? ''} onValueChange={setCeiling}>
                                <SelectTrigger className="mt-3 w-full" aria-label="Expansion limit"><SelectValue placeholder="Expansion limit" /></SelectTrigger>
                                <SelectContent>{wider.map((w) => <SelectItem key={w.key} value={w.key}>{w.label}</SelectItem>)}</SelectContent>
                              </Select>
                            )}
                          </ChoiceCard>
                        </RadioGroup>
                      </div>
                    )}

                    {ctx && (
                      <div className="flex flex-col gap-4">
                        <div className="flex flex-col gap-1.5 sm:max-w-md">
                          <Label htmlFor="name">Worker name <span className="font-normal text-muted-foreground">· optional</span></Label>
                          <Input id="name" value={name} maxLength={120} onChange={(e) => setName(e.target.value)} placeholder="e.g. Claims integration – Payments" aria-invalid={nameInvalid} aria-describedby="name-hint" />
                          {nameInvalid && <p id="name-hint" className="text-meta text-destructive">A name has at least 2 characters.</p>}
                        </div>
                        <label htmlFor="auto" className={cn('flex cursor-pointer gap-3 rounded-xl border p-4', auto && 'border-primary bg-primary-soft')}>
                          <Checkbox id="auto" checked={auto} onCheckedChange={(v) => setAuto(v === true)} className="mt-0.5" />
                          <span>
                            <span className="block text-item font-semibold">Assemble automatically</span>
                            <span className="block text-meta text-muted-foreground">{auto ? 'Only stops for questions, errors and deployment.' : 'Stops at each of the 8 checkpoints for your review.'}</span>
                          </span>
                        </label>
                      </div>
                    )}
                  </div>
                )}
              </Step>
            </div>
          </div>

          {error && (
            <Alert variant="destructive">
              <AlertTitle>The draft could not be created.</AlertTitle>
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
            <Button asChild variant="outline" size="lg">
              <Link to="/compose"><ArrowLeft aria-hidden="true" />Back</Link>
            </Button>
            <Button size="lg" onClick={confirm} disabled={!ready}>
              {busy && <Spinner />}
              Confirm identity
            </Button>
          </div>
        </div>

        <div className="min-w-0 lg:sticky lg:top-6 lg:order-first">
          <DeclarationPanel
            typeLabel={typeLabel}
            identity={identity}
            domain={domain}
            context={context}
            identifier={identifier}
          />
        </div>
      </div>
    </PageContainer>
  )
}
