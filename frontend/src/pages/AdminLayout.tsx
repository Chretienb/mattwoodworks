import { useEffect, useState, type FormEvent } from 'react'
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
    ],
  },
  {
    label: 'Website',
    items: [
      { to: '/admin/site', label: 'Site & copy', end: false, icon: I.pencil },
      { to: '/admin/portfolio', label: 'Portfolio', end: false, icon: I.photo },
    ],
  },
] as const

const TITLES: Record<string, string> = {
  '/admin': 'Dashboard', '/admin/leads': 'Estimates', '/admin/site': 'Site & copy', '/admin/portfolio': 'Portfolio',
}

export function AdminLayout() {
  const { signOut, user, token } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [newCount, setNewCount] = useState(0)
  const [q, setQ] = useState('')

  // The number on Estimates: new requests nobody has answered yet
  useEffect(() => {
    if (!token) return
    fetchEstimates(token)
      .then((rows) => setNewCount(rows.filter((r) => (r.status ?? 'new') === 'new').length))
      .catch(() => null)
  }, [token, pathname])

  function handleSignOut() {
    signOut()
    navigate('/login')
  }

  // Search from anywhere: opens Estimates filtered by it
  function onSearch(e: FormEvent) {
    e.preventDefault()
    navigate(`/admin/leads${q.trim() ? `?q=${encodeURIComponent(q.trim())}` : ''}`)
  }

  const today = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })
  const title = TITLES[pathname.replace(/\/$/, '')] ?? 'Admin'

  return (
    <div className="dz">
      <aside className="dz-side" aria-label="Admin navigation">
        <div className="dz-brand">
          <span className="dz-brand-mark">MHW</span>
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
                  className={({ isActive }) => `dz-nav-link${isActive ? ' is-active' : ''}`}>
                  {item.icon}
                  {item.label}
                  {item.to === '/admin/leads' && newCount > 0 ? <span className="dz-nav-count">{newCount}</span> : null}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className="dz-spacer" />

        <div className="dz-user">
          <span className="dz-av" style={{ width: 32, height: 32, fontSize: 13, background: '#3b1d16', color: '#fff' }}>
            {user?.email ? user.email.slice(0, 1).toUpperCase() : '?'}
          </span>
          <div className="dz-user-info">
            <p className="dz-user-email">{user?.email ?? '—'}</p>
            <p className="dz-user-role">{user?.role ?? ''}</p>
          </div>
          <button type="button" className="dz-iconbtn" onClick={handleSignOut} title="Sign out" aria-label="Sign out">
            {I.signout}
          </button>
        </div>
      </aside>

      <div className="dz-body">
        <header className="dz-top">
          <div>
            <h1 className="dz-top-title">{title}</h1>
            <p className="dz-top-date">{I.calendar}{today}</p>
          </div>
          <form className="dz-top-search" onSubmit={onSearch} role="search">
            {I.search}
            <input className="dz-input" placeholder="Search estimates, clients, projects" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search estimates" />
          </form>
          <a href="/" target="_blank" rel="noreferrer" className="dz-btn dz-btn--grey">{I.external} View site</a>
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
