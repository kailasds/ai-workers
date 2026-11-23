import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useParams, useLocation } from 'react-router'
import { AppShell } from '@/components/shell/app-shell'

// Every content route is lazy-loaded, so the first screen does not pay for the whole console.
const named = <T,>(loader: () => Promise<T>, name: keyof T) =>
  lazy(() => loader().then((m) => ({ default: m[name] as unknown as React.ComponentType })))

const DashboardPage = named(() => import('@/features/dashboard/dashboard-page'), 'DashboardPage')
const RegistryLayout = named(() => import('@/features/registry/registry-layout'), 'RegistryLayout')
const BrainLayout = named(() => import('@/features/learning/brain-layout'), 'BrainLayout')
const RegistryPage = named(() => import('@/features/registry/registry-page'), 'RegistryPage')
const WorkerPage = named(() => import('@/features/worker/worker-page'), 'WorkerPage')
const WorkTypePage = named(() => import('@/features/compose/work-type-page'), 'WorkTypePage')
const DeclarationPage = named(() => import('@/features/compose/declaration-page'), 'DeclarationPage')
const JourneyPage = named(() => import('@/features/compose/journey-page'), 'JourneyPage')
const DraftsPage = named(() => import('@/features/compose/drafts-page'), 'DraftsPage')
const KnowledgePage = named(() => import('@/features/knowledge/knowledge-page'), 'KnowledgePage')
const GovernancePage = named(() => import('@/features/knowledge/governance-page'), 'GovernancePage')
const KnowledgeItemPage = named(() => import('@/features/knowledge/knowledge-item-page'), 'KnowledgeItemPage')
const SkillWizard = named(() => import('@/features/knowledge/skill-wizard'), 'SkillWizard')
const SentinelSharingPage = named(() => import('@/features/sentinel/sharing-page'), 'SentinelSharingPage')
const LearningPage = named(() => import('@/features/learning/learning-page'), 'LearningPage')
const LearningCategoryPage = named(() => import('@/features/learning/category-page'), 'CategoryPage')
const LearningItemPage = named(() => import('@/features/learning/item-page'), 'LearningItemPage')
const WorkerLearningPage = named(() => import('@/features/learning/worker-learning-page'), 'WorkerLearningPage')
const SkillChangesPage = named(() => import('@/features/learning/worker-detail'), 'SkillChangesPage')
const SentinelOverviewPage = named(() => import('@/features/sentinel/overview-page'), 'SentinelOverviewPage')
const SentinelDecisionsPage = named(() => import('@/features/sentinel/decisions-page'), 'SentinelDecisionsPage')
const SentinelDecisionPage = named(() => import('@/features/sentinel/decisions-page'), 'SentinelDecisionPage')
const SentinelPolicyPage = named(() => import('@/features/sentinel/policy-page'), 'SentinelPolicyPage')
const SentinelControlsPage = named(() => import('@/features/sentinel/controls-page'), 'SentinelControlsPage')
const PackagingPage = named(() => import('@/features/packaging/packaging-page'), 'PackagingPage')
const DeliveryPage = named(() => import('@/features/delivery/delivery-page'), 'DeliveryPage')
const DeliveryWizard = named(() => import('@/features/delivery/delivery-wizard'), 'DeliveryWizard')
const HarnessCataloguePage = named(() => import('@/features/harnesses/harness-pages'), 'HarnessCataloguePage')
const HarnessPage = named(() => import('@/features/harnesses/harness-pages'), 'HarnessPage')
const CertifyPage = named(() => import('@/features/harnesses/harness-pages'), 'CertifyPage')
const ConformancePage = named(() => import('@/features/harnesses/harness-pages'), 'ConformancePage')
const ConformanceReportPage = named(() => import('@/features/harnesses/harness-pages'), 'ConformanceReportPage')
const SdkPage = named(() => import('@/features/harnesses/harness-pages'), 'SdkPage')
const PeoplePage = named(() => import('@/features/admin/admin-pages'), 'PeoplePage')
const PersonPage = named(() => import('@/features/admin/admin-pages'), 'PersonPage')
const GroupsPage = named(() => import('@/features/admin/admin-pages'), 'GroupsPage')
const LoginPage = named(() => import('@/features/auth/auth-pages'), 'LoginPage')
const ForgotPage = named(() => import('@/features/auth/auth-pages'), 'ForgotPage')
const InvitePage = lazy(() => import('@/features/auth/auth-pages').then((m) => ({ default: () => <m.SetPasswordPage mode="invite" /> })))
const ResetPage = lazy(() => import('@/features/auth/auth-pages').then((m) => ({ default: () => <m.SetPasswordPage mode="reset" /> })))
const ConfigurationPage = named(() => import('@/features/worker/configuration-page'), 'ConfigurationPage')
const PodListPage = named(() => import('@/features/pod/pod-pages'), 'PodListPage')
const PodPage = named(() => import('@/features/pod/pod-pages'), 'PodPage')
const PresetsPage = named(() => import('@/features/presets/presets-page'), 'PresetsPage')
const NotFoundPage = named(() => import('@/pages/not-found-page'), 'NotFoundPage')

/** Old links keep working: redirect while keeping the query string. */
function Redirect({ to }: { to: (params: Record<string, string | undefined>) => string }) {
  const params = useParams()
  const { search } = useLocation()
  return <Navigate to={`${to(params)}${search}`} replace />
}

// Library tabs and governance views share /knowledge/:x; anything else goes to Learning.
function KnowledgeRouter() {
  const { view = '' } = useParams()
  if (['coverage', 'inbox', 'packs'].includes(view)) return <GovernancePage />
  if (['skills', 'languages', 'evals', 'dod', 'models', 'benchmarks'].includes(view)) return <KnowledgePage />
  return <Navigate to="/learning" replace />
}

function App() {
  return (
    <BrowserRouter>
        <Routes>
          <Route path="login" element={<Suspense fallback={null}><LoginPage /></Suspense>} />
          <Route path="auth/forgot" element={<Suspense fallback={null}><ForgotPage /></Suspense>} />
          <Route path="auth/set-password" element={<Suspense fallback={null}><InvitePage /></Suspense>} />
          <Route path="auth/reset" element={<Suspense fallback={null}><ResetPage /></Suspense>} />
          {/* The old launcher is now the starter guide, opened over Home. */}
          <Route path="home" element={<Navigate to="/workers?guide=1" replace />} />
          <Route index element={<Navigate to="/home" replace />} />
          <Route element={<AppShell />}>
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="govern/*" element={<Navigate to="/workers" replace />} />

            {/* Home (the Registry): one header and figures over three pipeline tabs, each at its own URL. */}
            <Route element={<RegistryLayout />}>
              <Route path="workers" element={<RegistryPage />} />
              <Route path="packaging" element={<PackagingPage />} />
              <Route path="customer-delivery" element={<DeliveryPage />} />
            </Route>
            {/* Brain: the same shape over Knowledge, Learning and Sentinel. Detail pages stand alone. */}
            <Route element={<BrainLayout />}>
              <Route path="knowledge/:view" element={<KnowledgeRouter />} />
              <Route path="learning" element={<LearningPage />} />
              <Route path="learning/workers" element={<Navigate to="/learning#new" replace />} />
              <Route path="learning/shared" element={<Navigate to="/sentinel/sharing" replace />} />
              <Route path="sentinel" element={<SentinelOverviewPage />} />
              <Route path="sentinel/controls" element={<SentinelControlsPage />} />
              <Route path="sentinel/sharing" element={<SentinelSharingPage />} />
              <Route path="sentinel/workers" element={<Navigate to="/sentinel" replace />} />
              <Route path="sentinel/decisions" element={<SentinelDecisionsPage />} />
              <Route path="sentinel/policy" element={<SentinelPolicyPage />} />
            </Route>
            <Route path="workers/:id" element={<WorkerPage />} />
            <Route path="workers/:id/okf" element={<Redirect to={(p) => `/learning/workers/${p.id}/okf`} />} />
            <Route path="workers/:id/runtimes/:runtimeId/configuration" element={<ConfigurationPage />} />
            <Route path="operate" element={<Navigate to="/workers" replace />} />
            <Route path="fleet/*" element={<Navigate to="/workers" replace />} />
            <Route path="observe/*" element={<Navigate to="/workers" replace />} />

            <Route path="compose" element={<WorkTypePage />} />
            <Route path="compose/new" element={<DeclarationPage />} />
            <Route path="compose/expert" element={<Navigate to="/compose" replace />} />
            <Route path="compose/drafts" element={<DraftsPage />} />
            <Route path="compose/guided/:id" element={<JourneyPage />} />
            <Route path="compose/:id" element={<Redirect to={(p) => `/compose/guided/${p.id}`} />} />

            <Route path="customer-delivery/prepare/:packageId" element={<DeliveryWizard />} />
            <Route path="knowledge" element={<Navigate to="/knowledge/skills" replace />} />
            <Route path="knowledge/brains" element={<Navigate to="/learning" replace />} />
            <Route path="knowledge/capture" element={<SkillWizard />} />
            <Route path="knowledge/:view/:itemId" element={<KnowledgeItemPage />} />
            {/* Learning drill-downs stand alone, each with a breadcrumb back. */}
            <Route path="learning/categories/:category" element={<LearningCategoryPage />} />
            <Route path="learning/items/:itemId" element={<LearningItemPage />} />
            <Route path="learning/workers/:id" element={<WorkerLearningPage />} />
            <Route path="learning/workers/:id/skill-changes" element={<SkillChangesPage />} />
            <Route path="learning/workers/:id/:category" element={<LearningCategoryPage />} />
            <Route path="learning/*" element={<Navigate to="/learning" replace />} />
            <Route path="sentinel/decisions/:decisionId" element={<SentinelDecisionPage />} />
            <Route path="sentinel/:dimension" element={<Navigate to="/sentinel/policy" replace />} />
            <Route path="harnesses" element={<HarnessCataloguePage />} />
            <Route path="harnesses/certify" element={<CertifyPage />} />
            <Route path="harnesses/conformance" element={<ConformancePage />} />
            <Route path="harnesses/sdk/:page" element={<SdkPage />} />
            <Route path="harnesses/conformance/:reportId" element={<ConformanceReportPage />} />
            <Route path="harnesses/sdk" element={<Navigate to="/harnesses/sdk/overview" replace />} />
            <Route path="harnesses/reference/*" element={<Navigate to="/harnesses/sdk/overview" replace />} />
            <Route path="harnesses/:key" element={<HarnessPage />} />
            <Route path="pod" element={<PodListPage />} />
            <Route path="pod/:id" element={<PodPage />} />
            <Route path="presets" element={<PresetsPage />} />
            <Route path="admin" element={<Navigate to="/admin/people" replace />} />
            <Route path="admin/people" element={<PeoplePage />} />
            <Route path="admin/people/:personId" element={<PersonPage />} />
            <Route path="admin/groups" element={<GroupsPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
    </BrowserRouter>
  )
}

export default App
