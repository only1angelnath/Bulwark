import { BrowserRouter, Routes, Route } from 'react-router-dom'

import LandingPage from './pages/LandingPage'
import DashboardLayout from './components/dashboard/DashboardLayout'
import Overview from './pages/dashboard/Overview'
import ReadinessScanner from './pages/dashboard/ReadinessScanner'
import BypassAuditor from './pages/dashboard/BypassAuditor'
import GuardVault from './pages/dashboard/Vault'
import Activity from './pages/dashboard/Activity'


function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Landing page */}
        <Route path="/" element={<LandingPage />} />

        {/* Dashboard layout */}
        <Route path="/dashboard" element={<DashboardLayout />}>
          <Route index element={<Overview />} />
          <Route path="scanner" element={<ReadinessScanner />} />
          <Route path="auditor" element={<BypassAuditor />} />
          <Route path="vault" element={<GuardVault />} />
          <Route path="activity" element={<Activity />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App