import { BrowserRouter, Routes, Route, useLocation, Navigate } from 'react-router-dom'

import LandingPage from './pages/LandingPage'
import DashboardLayout from './components/dashboard/DashboardLayout'
import Overview from './pages/dashboard/Overview'
import ReadinessScanner from './pages/dashboard/ReadinessScanner'
import BypassAuditor from './pages/dashboard/BypassAuditor'
import GuardVault from './pages/dashboard/Vault'
import Activity from './pages/dashboard/Activity'


function Scanner() {
  const { search } = useLocation()
  const address = new URLSearchParams(search).get('address')?.trim() ?? ''
  // Contract addresses are smart accounts, so they belong to the Auditor.
  if (address.startsWith('C')) return <Navigate to={`/dashboard/auditor?id=${encodeURIComponent(address)}`} replace />
  return <ReadinessScanner key={search} />
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Landing page */}
        <Route path="/" element={<LandingPage />} />

        {/* Dashboard layout */}
        <Route path="/dashboard" element={<DashboardLayout />}>
          <Route index element={<Overview />} />
          <Route path="scanner" element={<Scanner />} />
          <Route path="auditor" element={<BypassAuditor />} />
          <Route path="vault" element={<GuardVault />} />
          <Route path="activity" element={<Activity />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App