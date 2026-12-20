import { useState } from 'react'
import { Link, Routes, Route, useLocation, useNavigate } from 'react-router-dom'
import { Activity, BarChart3, CalendarDays, AlertTriangle, FileSpreadsheet, FileText, LayoutDashboard, LogOut, Menu, Wallet } from 'lucide-react'
import { supabase } from '../lib/supabase'
import type { Profile } from '../types'
import Dashboard from '../pages/dashboard/Dashboard'
import EventsPage from '../pages/events/EventsPage'
import EventDetail from '../pages/events/EventDetail'
import BudgetPage from '../pages/budget/BudgetPage'
import SimulatorPage from '../pages/simulator/SimulatorPage'
import RisksPage from '../pages/risks/RisksPage'
import NotesPage from '../pages/notes/NotesPage'
import ReportsPage from '../pages/reports/ReportsPage'

const nav = [
  { to: '/app', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/app/events', label: 'Event Saya', icon: CalendarDays },
  { to: '/app/budget', label: 'Anggaran', icon: Wallet },
  { to: '/app/simulator', label: 'Simulasi', icon: BarChart3 },
  { to: '/app/risks', label: 'Risiko', icon: AlertTriangle },
  { to: '/app/notes', label: 'Decision Notes', icon: FileText },
  { to: '/app/reports', label: 'Laporan', icon: FileSpreadsheet },
]

function Shell({ profile }: { profile: Profile | null }) {
  const [mobileOpen, setMobileOpen] = useState(false)

  const location = useLocation()
  const navigate = useNavigate()

  const title =
    nav.find((item) => item.to === location.pathname)?.label || 'SPORTPULSE'

  async function logout() {
    await supabase?.auth.signOut()
    navigate('/')
  }

  const avatarInitial = (profile?.full_name || 'P')
    .slice(0, 1)
    .toUpperCase()

  return (
    <div className="app-shell">
      {/* Sidebar */}
      <aside className={`sidebar ${mobileOpen ? 'open' : ''}`}>
        <Link to="/app" className="brand side-brand">
          <span className="brand-mark">
            <Activity size={20} />
          </span>
          SPORT<span>PULSE</span>
        </Link>

        <div className="side-caption">WORKSPACE</div>

        <nav>
          {nav.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className={`nav-link ${
                location.pathname === item.to ? 'active' : ''
              }`}
            >
              <item.icon size={18} />
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Sidebar Bottom */}
        <div className="sidebar-bottom">
          <button className="nav-link logout" onClick={logout}>
            <LogOut size={18} />
            Keluar
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {mobileOpen && (
        <button
          className="mobile-scrim"
          onClick={() => setMobileOpen(false)}
          aria-label="Tutup menu"
        />
      )}

      {/* Main Content */}
      <main className="main-area">
        <header className="topbar">
          <button
            className="mobile-menu"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Buka menu"
          >
            <Menu />
          </button>

          <div>
            <small>WORKSPACE / SPORTPULSE</small>
            <h2>{title}</h2>
          </div>

          <div className="topbar-right">
            <div className="avatar">{avatarInitial}</div>
          </div>
        </header>

        {/* Page Content */}
        <div className="page-content">
          <Routes>
            <Route index element={<Dashboard />} />
            <Route path="events" element={<EventsPage />} />
            <Route path="events/:eventId" element={<EventDetail />} />
            <Route path="budget" element={<BudgetPage />} />
            <Route path="simulator" element={<SimulatorPage />} />
            <Route path="risks" element={<RisksPage />} />
            <Route path="notes" element={<NotesPage />} />
            <Route path="reports" element={<ReportsPage />} />
            <Route path="*" element={<Dashboard />} />
          </Routes>
        </div>
      </main>
    </div>
  )
}

export default Shell
