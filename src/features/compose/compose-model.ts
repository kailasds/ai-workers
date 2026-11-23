// Compose vocabulary and the declaration catalogue.
//
// Worker types and geographies are served by the capture. Identities and bounded contexts were
// NOT captured (`/compose/worker-identities`, `/compose/bounded-contexts`), so they are
// reconstructed here from the captured Worker records: their context keys and labels, owned
// outcomes, exclusions, harnesses and the modernisation ladder. Nothing below is invented
// beyond that reconstruction.

export const DECISIONS = ['Worker type', 'Identity', 'Bounded context', 'Confirm identity'] as const

export interface IdentityOption {
  key: string
  workerType: string
  label: string
  summary: string
  /** In-build identities are listed but cannot be chosen until a bounded context is admitted for them. */
  availability: 'available' | 'in_build'
}

export interface ContextOption {
  key: string
  identity: string
  label: string
  /** A few words on what this context delivers, for places where the identity is already shown. */
  scope: string
  outcome: string
  harness: string
  includes: string
  excludes: string[]
  /** The ladder position: each step adds to the previous one. */
  step: number
  adds: string | null
  /** For laddered contexts: the shared base of the work, and what each step adds on top of it. */
  stages?: { base: string; additions: string[] }
  availability: 'available' | 'in_build'
  /** What the context takes on, one line each, and the procedure it runs. */
  includesList?: string[]
  procedure?: string
}

export const IDENTITIES: IdentityOption[] = [
  { key: 'qe-test-script-generation', workerType: 'quality-engineering', label: 'Test Script Generation and Execution', summary: 'Turns written test cases into automation and runs it.', availability: 'available' },
  { key: 'integration-modernization', workerType: 'modernization', label: 'Integration modernisation', summary: 'Middleware estates: the flows, orchestrations, adapters and message contracts that hold systems together.', availability: 'available' },
  { key: 'mainframe-modernization', workerType: 'modernization', label: 'Mainframe modernisation', summary: 'COBOL, JCL and CICS estates, and the batch and online workloads that run on them.', availability: 'in_build' },
  { key: 'tech-currency-upgrade', workerType: 'modernization', label: 'Tech currency upgrade', summary: 'In-place version uplift, where the architecture stays and the runtime, framework and dependencies move forward.', availability: 'in_build' },
  { key: 'eol-technology-refresh', workerType: 'modernization', label: 'End-of-life technology refresh', summary: 'Estates on a language or runtime the vendor has stopped supporting, where the platform is replaced rather than raised.', availability: 'in_build' },
]

const MOD_EXCLUDES = [
  'Controllers, repositories, exception classes and utilities',
  'Oracle SOA Suite, which has a conversion Skill but no parser or detection rules',
  'Performance tuning of the generated services',
  'Infrastructure or deployment migration',
  'Changes to the source integration estate',
]
const MOD_OUTCOME =
  'Convert the supplied legacy source into a compiling, testable target-language service that preserves the behaviour and integration contract of the source.'

const MOD_INCLUDES = [
  'Accept TIBCO BusinessWorks, MuleSoft, IBM Integration Bus or webMethods projects',
  'Convert integration services into Spring Boot service classes',
  'Preserve business logic, field mappings, transformations and conditional flows',
  'Keep source-platform configuration references symbolic rather than resolving them',
]

export const CONTEXTS: ContextOption[] = [
  {
    key: 'qe-testcases-to-executed-scripts',
    identity: 'qe-test-script-generation',
    label: 'Test Automation Script Generation + Test Suite Execution + Reporting',
    scope: 'Scripts, test run and report',
    outcome:
      'Produce a working automation script for every supplied test case, execute the suite against the deployed application, and report pass, fail or skipped per scenario with the evidence each verdict rests on.',
    harness: 'Quality Engineering Harness',
    includes: 'Test automation from written test cases',
    excludes: ['Test Case Design and verification', 'Test Data Discovery or Reference Data creation', 'Issue Troubleshooting', 'Defect Management'],
    step: 1,
    adds: null,
    availability: 'available',
  },
  {
    key: 'tibco-bw-to-spring-boot-services',
    identity: 'integration-modernization',
    label: 'Converts Integration Service to Target Code',
    scope: 'Code generation',
    outcome: MOD_OUTCOME,
    harness: 'Integration Modernisation Harness',
    includes: 'Service orchestration modernisation',
    excludes: ['Unit testing of the generated services', ...MOD_EXCLUDES],
    step: 1,
    adds: null,
    stages: { base: 'Analysis, SPEC generation and code generation', additions: [] },
    availability: 'available',
    includesList: MOD_INCLUDES,
    procedure: 'Spec Driven Engineering · 4 stages',
  },
  {
    key: 'tibco-bw-to-spring-boot-services-tests',
    identity: 'integration-modernization',
    label: 'Converts Integration Service to Unit Tested Target Code',
    scope: 'Code + unit tests',
    outcome: MOD_OUTCOME,
    harness: 'Integration Modernisation Harness',
    includes: 'Service orchestration modernisation, with unit tests',
    excludes: ['Integration tests against live endpoints', ...MOD_EXCLUDES],
    step: 2,
    adds: 'Unit tests for the generated services',
    stages: { base: 'Analysis, SPEC generation and code generation', additions: ['Unit testing'] },
    availability: 'available',
    includesList: [...MOD_INCLUDES, 'Build the generated services and run their unit tests'],
    procedure: 'Spec Driven Engineering · 5 stages',
  },
  {
    key: 'tibco-bw-to-spring-boot-services-system-tests',
    identity: 'integration-modernization',
    label: 'Converts Integration Service to System Tested Target Code in a sandbox environment',
    scope: 'Code + unit and system tests',
    outcome: MOD_OUTCOME,
    harness: 'Integration Modernisation Harness',
    includes: 'Service orchestration modernisation, with unit tests and system tests in a sandbox',
    excludes: MOD_EXCLUDES,
    step: 3,
    adds: 'System tests against the whole running service in a sandbox',
    stages: { base: 'Analysis, SPEC generation and code generation', additions: ['Unit testing', 'System testing in a sandbox environment'] },
    availability: 'available',
    includesList: [...MOD_INCLUDES, 'Build the generated services and run their unit tests', 'Run system tests against the whole service in a sandbox, offline'],
    procedure: 'Spec Driven Engineering · 6 stages',
  },
  {
    key: 'tibco-bw-to-spring-boot-services-tests-traceability',
    identity: 'integration-modernization',
    label: 'Converts Integration Service to Traced Target Code',
    scope: 'Code + unit tests + traceability',
    outcome: MOD_OUTCOME,
    harness: 'Integration Modernisation Harness',
    includes: 'Service orchestration modernisation, with unit tests and traceability',
    excludes: ['Integration tests against live endpoints', ...MOD_EXCLUDES],
    step: 4,
    adds: 'A source-to-target traceability report',
    stages: { base: 'Analysis, SPEC generation and code generation', additions: ['Unit testing', 'Traceability'] },
    availability: 'available',
  },
]

export interface BusinessDomain {
  key: string
  label: string
  dslPrefix: string
  summary?: string
  skills?: number
  languages?: number
}

/** Business domains in the order Compose lists them, with what the library holds for each. */
export const BUSINESS_DOMAINS: BusinessDomain[] = [
  { key: 'payments', label: 'Payments', dslPrefix: 'Payments', summary: 'Payment initiation, clearing, settlement and the message estate around them.', skills: 30, languages: 4 },
  { key: 'cards-merchant', label: 'Cards and merchant services', dslPrefix: 'Payments > Merchant Payments', summary: 'Card authorisation, merchant onboarding, disputes and interchange.', skills: 34, languages: 2 },
  { key: 'core-banking-deposits', label: 'Core banking deposits', dslPrefix: 'Banking > Deposits', summary: 'Account mastering, posting, interest accrual and statements.', skills: 3, languages: 0 },
  { key: 'insurance', label: 'Insurance', dslPrefix: 'Insurance', summary: 'Policies, underwriting and servicing across lines of business.' },
  { key: 'insurance-claims', label: 'Insurance claims', dslPrefix: 'Insurance > Claims', summary: 'First notice of loss through settlement.' },
  { key: 'commercial-lending', label: 'Commercial lending', dslPrefix: 'Lending', summary: 'Facilities, covenants and credit decisions for businesses.' },
]

export const domainOf = (key: string | null) => BUSINESS_DOMAINS.find((d) => d.key === key) ?? null
export const contextOf = (key: string | null) => CONTEXTS.find((c) => c.key === key) ?? null
export const identityOf = (key: string | null) => IDENTITIES.find((i) => i.key === key) ?? null
/** The identity a bounded context is issued under. */
export const identityOfContext = (contextKey: string | null) => identityOf(contextOf(contextKey)?.identity ?? null)

/** The wider contexts above this one on its ladder (where growth could lead). */
export function widerContexts(contextKey: string) {
  const c = contextOf(contextKey)
  if (!c) return []
  return CONTEXTS.filter((x) => x.identity === c.identity && x.step > c.step)
}

export function slug(name: string) {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48)
}

/** The identifier path: all four segments, or the flat form when no business domain is chosen (ADR 0074). */
export function spiffePreview(type: string | null, identity: string | null, domain: string | null, context: string | null, name: string) {
  const tail = `${slug(name || 'worker')}-…`
  if (!type || !identity || !context) return 'spiffe://…/worker/…'
  if (!domain) return `spiffe://…/worker/${tail}`
  return `spiffe://…/worker/${type}/${identity}/${domain}/${context}/${tail}`
}

// ── The eight review checkpoints and six stations ────────────────────────────

export type StationKey = 'role_identity' | 'worker_intent' | 'brain' | 'definition_of_done' | 'autonomy' | 'package_deploy'
export type CheckpointKey = 'bounded_context' | 'worker_intent' | 'skills' | 'domain_language' | 'evals' | 'gbrain' | 'definition_of_done' | 'autonomy'

export const STATIONS: { key: StationKey; label: string }[] = [
  { key: 'role_identity', label: 'Role and identity' },
  { key: 'worker_intent', label: 'Worker intent' },
  { key: 'brain', label: 'Brain' },
  { key: 'definition_of_done', label: 'Definition of Done' },
  { key: 'autonomy', label: 'Autonomy' },
  { key: 'package_deploy', label: 'Package and deploy' },
]

export const CHECKPOINTS: { key: CheckpointKey; station: StationKey; title: string; decides: string; button: string; stage: string }[] = [
  { key: 'bounded_context', station: 'role_identity', title: 'Bounded context', decides: 'Who the Worker is and the scope it works in.', button: 'Confirm bounded context', stage: 'identity' },
  { key: 'worker_intent', station: 'worker_intent', title: 'Worker intent', decides: 'What it delivers, how, and with which tools.', button: 'Confirm Worker intent', stage: 'models' },
  { key: 'skills', station: 'brain', title: 'Skills', decides: 'Instructions used during a run.', button: 'Confirm Skills', stage: 'capabilities' },
  { key: 'domain_language', station: 'brain', title: 'Domain Specific Language', decides: 'Business rules for this Worker.', button: 'Confirm domain language', stage: 'capabilities' },
  { key: 'evals', station: 'brain', title: 'EVALs', decides: 'Checks run against its output.', button: 'Confirm EVALs', stage: 'evaluations' },
  { key: 'gbrain', station: 'brain', title: 'Memory and learning', decides: 'What is kept between runs.', button: 'Confirm memory and learning', stage: 'memory' },
  { key: 'definition_of_done', station: 'definition_of_done', title: 'Definition of Done', decides: 'What must pass before the work counts as done.', button: 'Confirm Definition of Done', stage: 'definition_of_done' },
  { key: 'autonomy', station: 'autonomy', title: 'Autonomy and Sentinel', decides: 'How much it can do on its own, and how it’s monitored.', button: 'Confirm autonomy', stage: 'governance' },
]

/** The six steps of the stepper: one per station. Declaration is the first half of step 1. */
export const STEPS: { key: StationKey; label: string; sub: string }[] = [
  { key: 'role_identity', label: 'Bounded context', sub: 'Identity · scope' },
  { key: 'worker_intent', label: 'Worker intent', sub: 'Outcome · harness' },
  { key: 'brain', label: 'Worker Brain', sub: 'Skills · DSL · EVALs' },
  { key: 'definition_of_done', label: 'Definition of Done', sub: 'Release gates' },
  { key: 'autonomy', label: 'Autonomy', sub: 'Approval levels' },
  { key: 'package_deploy', label: 'Worker composed', sub: 'Ready to package' },
]

export const checkpointsOf = (station: StationKey) => CHECKPOINTS.filter((c) => c.station === station)

/** Readiness sections → the checkpoint that owns them (for drafts the platform reports as BLOCKED). */
export const SECTION_CHECKPOINT: Record<string, CheckpointKey> = {
  purpose: 'worker_intent',
  environment: 'worker_intent',
  models: 'worker_intent',
  capabilities: 'skills',
  memory: 'gbrain',
  learning: 'gbrain',
  definition_of_done: 'definition_of_done',
  governance: 'autonomy',
  interaction: 'autonomy',
}
