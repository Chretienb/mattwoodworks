import { Navigate, Route, Routes } from 'react-router-dom'
import { RequireAdmin } from './routes/RequireAdmin'
import { AdminDashboard } from './pages/AdminDashboard'
import { AdminLayout } from './pages/AdminLayout'
import { AdminLeadsPage } from './pages/AdminLeadsPage'
import { AdminCalendarPage } from './pages/AdminCalendarPage'
import { AdminPortfolioPage } from './pages/AdminPortfolioPage'
import { AdminSitePage } from './pages/AdminSitePage'
import { AdminSettingsPage } from './pages/AdminSettingsPage'
import { EstimatePage } from './pages/EstimatePage'
import { HomePage } from './pages/HomePage'
import { LoginPage } from './pages/LoginPage'
import { PrivacyPage } from './pages/PrivacyPage'
import { CardPage } from './pages/CardPage'
import { GuitarsPage } from './pages/GuitarsPage'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/screen" element={<HomePage />} />
      <Route path="/estimate" element={<EstimatePage />} />
      <Route path="/privacy" element={<PrivacyPage />} />
      <Route path="/card" element={<CardPage />} />
      <Route path="/guitars" element={<GuitarsPage />} />
      <Route path="/login" element={<LoginPage />} />

      <Route element={<RequireAdmin />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminDashboard />} />
          <Route path="site" element={<AdminSitePage />} />
          <Route path="portfolio" element={<AdminPortfolioPage />} />
          <Route path="leads" element={<AdminLeadsPage />} />
          <Route path="calendar" element={<AdminCalendarPage />} />
          <Route path="settings" element={<AdminSettingsPage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
