import { useEffect, useRef, useState, type FormEvent } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { fetchEstimates } from '../api/estimates'
import { useAuth } from '../context/AuthContext'
import { I } from '../admin/icons'
import '../admin/dz-admin.css'

const groups = [
  {
    label: 'Workspace',
    items: [
      { to: '/admin', label: 'Dashboard', end: true, icon: I.grid },
      { to: '/admin/leads', label: 'Estimates', end: false, icon: I.people },
      { to: '/admin/calendar', label: 'Calendar', end: false, icon: I.calendar },
    ],
  },
  {
    label: 'Website',
    items: [
      { to: '/admin/site', label: 'Site & copy', end: false, icon: I.pencil },
      { to: '/admin/portfolio', label: 'Portfolio', end: false, icon: I.photo },
    ],
  },
  {
    label: 'Account',
    items: [
      { to: '/admin/settings', label: 'Settings', end: false, icon: I.gear },
    ],
  },
] as const

const TITLES: Record<string, string> = {
  '/admin': 'Dashboard', '/admin/leads': 'Estimates', '/admin/calendar': 'Calendar', '/admin/site': 'Site & copy', '/admin/portfolio': 'Portfolio', '/admin/settings': 'Settings',
}

export function AdminLayout() {
  const { user, token } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [newCount, setNewCount] = useState(0)
  const [q, setQ] = useState('')
  // Collapsed sidebar (icons only), remembered on this computer
  const [collapsed, setCollapsed] = useState(() => {
    try { return localStorage.getItem('mhw-admin-sidebar') === 'collapsed' } catch { return false }
  })
  // Settings can switch the compact sidebar too
  useEffect(() => {
    const sync = () => { try { setCollapsed(localStorage.getItem('mhw-admin-sidebar') === 'collapsed') } catch { /* private mode */ } }
    window.addEventListener('mhw-sidebar', sync)
    return () => window.removeEventListener('mhw-sidebar', sync)
  }, [])
  function toggleSidebar() {
    setCollapsed((c) => {
      try { localStorage.setItem('mhw-admin-sidebar', c ? 'open' : 'collapsed') } catch { /* private mode */ }
      return !c
    })
  }

  // The number on Estimates: new requests nobody has answered yet
  useEffect(() => {
    if (!token) return
    fetchEstimates(token)
      .then((rows) => setNewCount(rows.filter((r) => (r.status ?? 'new') === 'new').length))
      .catch(() => null)
  }, [token, pathname])

  // Search from anywhere: opens Estimates filtered by it
  function onSearch(e: FormEvent) {
    e.preventDefault()
    navigate(`/admin/leads${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ''}`)
  }

  const today = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
  const title = TITLES[pathname.replace(/\/$/, '')] ?? 'Admin'

  // ⌘K / Ctrl+K jumps to search
  const searchRef = useRef<HTMLInputElement>(null)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); searchRef.current?.focus(); searchRef.current?.select() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <div className={`dz${collapsed ? ' is-collapsed' : ''}`}>
      <aside className="dz-side" aria-label="Admin navigation">
        <div className="dz-brand">
          <img className="dz-brand-logo" src="/favicon-512.png" alt="" width={40} height={40} />
          <div>
            <div className="dz-brand-name">Harder</div>
            <div className="dz-brand-sub">Custom Woodworks</div>
          </div>
        </div>

        <nav className="dz-nav">
          {groups.map((g) => (
            <div key={g.label} style={{ display: 'contents' }}>
              <p className="dz-nav-group">{g.label}</p>
              {g.items.map((item) => (
                <NavLink key={item.to} to={item.to} end={item.end}
                  className={({ isActive }) => `dz-nav-link${isActive ? ' is-active' : ''}${item.to === '/admin/settings' ? ' dz-nav-settings' : ''}`} title={item.label}>
                  {item.icon}
                  <span className="dz-nav-text">{item.label}</span>
                  {item.to === '/admin/leads' && newCount > 0 ? <span className="dz-nav-count">{newCount}</span> : null}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className="dz-spacer" />

        <NavLink to="/admin/settings" className="dz-user" title="Account and settings">
          <span className="dz-av dz-user-av">
            {user?.email ? user.email.slice(0, 1).toUpperCase() : '?'}
          </span>
          <div className="dz-user-info">
            <p className="dz-user-email">{user?.email ?? '—'}</p>
            <p className="dz-user-role">{user?.role ?? ''}</p>
          </div>
        </NavLink>
      </aside>

      <div className="dz-body">
        <header className="dz-top">
          <button type="button" className="dz-toggle" onClick={toggleSidebar} aria-label={collapsed ? 'Show sidebar' : 'Hide sidebar'} title={collapsed ? 'Show sidebar' : 'Hide sidebar'}>
            <svg className="dz-toggle-ic" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="m11.5 7-5 5 5 5" /><path d="m17.5 7-5 5 5 5" />
            </svg>
          </button>
          <div>
            <h1 className="dz-top-title">{title}</h1>
            <p className="dz-top-date">{I.calendar}{today}</p>
          </div>
          <form className="dz-top-search" onSubmit={onSearch} role="search">
            {I.search}
            <input ref={searchRef} className="dz-input" placeholder="Search clients or projects" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search estimates" />
            <kbd className="dz-kbd" aria-hidden="true">⌘K</kbd>
          </form>
          <a href="/" target="_blank" rel="noreferrer" className="dz-viewsite" aria-label="View site"><span>View site</span>{I.external}</a>
          <NavLink to="/admin/settings" className="dz-top-account" aria-label="Account and settings" title="Account and settings">
            {user?.email ? user.email.slice(0, 1).toUpperCase() : '?'}
          </NavLink>
        </header>

        <main className="dz-main">
          <div className="dz-page">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  )
}
