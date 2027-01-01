import { lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route, useLocation, Navigate } from 'react-router-dom'

import Loader from './components/Loader'
const NotFound = lazy(() => import('./pages/NotFound'))
const LandingPage = lazy(() => import('./pages/LandingPage'))
import DashboardLayout from './components/dashboard/DashboardLayout'
const Overview = lazy(() => import('./pages/dashboard/Overview'))
const ReadinessScanner = lazy(() => import('./pages/dashboard/ReadinessScanner'))
const BypassAuditor = lazy(() => import('./pages/dashboard/BypassAuditor'))
const GuardVault = lazy(() => import('./pages/dashboard/Vault'))
const Activity = lazy(() => import('./pages/dashboard/Activity'))

const Protect = lazy(() => import('./pages/dashboard/Protect'))

const Docs = lazy(() => import('./pages/Docs'))

function Scanner() {
  const { search } = useLocation()
  const address = new URLSearchParams(search).get('address')?.trim() ?? ''
  // Contract addresses are smart accounts, so they belong to the Auditor.
  if (address.startsWith('C')) return <Navigate to={`/dashboard/auditor?id=${encodeURIComponent(address)}`} replace />
  return <ReadinessScanner key={search} />
}

function PageLoader() {
  return <Loader variant={useLocation().pathname === '/' ? 'splash-dark' : ''} />
}

function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<PageLoader />}>
      <Routes>
        {/* Landing page */}
        <Route path="/" element={<LandingPage />} />

        <Route path="/docs" element={<Docs />} />
        <Route path="*" element={<NotFound />} />

        {/* Dashboard layout */}
        <Route path="/dashboard" element={<DashboardLayout />}>
          <Route index element={<Overview />} />
          <Route path="scanner" element={<Scanner />} />
          <Route path="auditor" element={<BypassAuditor />} />
          <Route path="vault" element={<GuardVault />} />
          <Route path="protect" element={<Protect />} />
          <Route path="activity" element={<Activity />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
      </Suspense>
    </BrowserRouter>
  )
}

export default App