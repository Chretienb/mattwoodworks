// Settings: who's signed in, quick links, how the admin looks on this computer, and signing out
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { PageHead } from '../admin/ui'
import { I } from '../admin/icons'

const SIDEBAR_KEY = 'mhw-admin-sidebar'

export function AdminSettingsPage() {
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const [confirm, setConfirm] = useState(false)
  const [compact, setCompact] = useState(() => { try { return localStorage.getItem(SIDEBAR_KEY) === 'collapsed' } catch { return false } })

  function setSidebar(on: boolean) {
    setCompact(on)
    try { localStorage.setItem(SIDEBAR_KEY, on ? 'collapsed' : 'open') } catch { /* private mode */ }
    window.dispatchEvent(new Event('mhw-sidebar'))   // the layout listens and updates right away
  }

  function doSignOut() {
    signOut()
    navigate('/login')
  }

  const initial = user?.email ? user.email.slice(0, 1).toUpperCase() : '?'
  const links = [
    { to: '/admin/leads', label: 'Estimates', sub: 'Requests and voice calls', icon: I.people },
    { to: '/admin/site', label: 'Site & copy', sub: 'Words and photos', icon: I.pencil },
    { to: '/admin/portfolio', label: 'Portfolio', sub: 'Your work', icon: I.photo },
  ]

  return (
    <>
      <PageHead sub="Your account, shortcuts, and how the admin works on this computer." />

      <div className="dz-set">
        <section className="dz-set-profile">
          <span className="dz-set-av">{initial}</span>
          <div className="dz-set-who">
            <p className="dz-set-email">{user?.email ?? '—'}</p>
            <div className="dz-set-tags">
              <span className="dz-set-tag">{user?.role === 'admin' ? 'Administrator' : user?.role ?? 'Staff'}</span>
              <span className="dz-set-tag dz-set-tag--ok"><span className="dz-set-dot" />Signed in on this browser</span>
            </div>
          </div>
          <a href="/" target="_blank" rel="noreferrer" className="dz-btn dz-btn--grey">{I.external} View website</a>
        </section>

        <section className="dz-set-shortcuts">
          <h2 className="dz-set-label">Shortcuts</h2>
          <div className="dz-set-tiles">
            {links.map((l) => (
              <Link key={l.to} to={l.to} className="dz-set-tile">
                <span className="dz-set-tile-ic">{l.icon}</span>
                <span className="dz-set-tile-text"><span>{l.label}</span><small>{l.sub}</small></span>
                <span className="dz-chev">{I.chevron}</span>
              </Link>
            ))}
          </div>
        </section>

        <section>
          <h2 className="dz-set-label">Preferences</h2>
          <div className="dz-set-card">
            <label className="dz-set-row dz-set-row--desk">
              <span className="dz-set-row-text"><span>Compact sidebar</span><small>Show only icons, for more room on the page</small></span>
              <span className="dz-switch"><input type="checkbox" role="switch" checked={compact} onChange={(e) => setSidebar(e.target.checked)} /></span>
            </label>
            <div className="dz-set-row">
              <span className="dz-set-row-text"><span>Password</span><small>Managed where the website is hosted (Render)</small></span>
            </div>
            <div className="dz-set-row">
              <span className="dz-set-row-text"><span>Voice receptionist</span><small>Callers are saved to Estimates, marked “Receptionist”</small></span>
            </div>
          </div>
        </section>

        <section>
          <h2 className="dz-set-label">Policies</h2>
          <div className="dz-set-card">
            <a className="dz-set-row dz-set-row--link" href="/privacy" target="_blank" rel="noreferrer">
              <span className="dz-set-row-text"><span>Privacy policy</span><small>What the site collects from clients and why. Last updated December 11, 2026</small></span>
              <span className="dz-set-go" aria-hidden="true">{I.external}</span>
            </a>
          </div>
        </section>

        <section>
          <h2 className="dz-set-label">Sign out</h2>
          <div className="dz-set-card dz-set-out">
            <p>Signs you out of the admin on this browser. You’ll need the password to come back in.</p>
            {confirm ? (
              <div className="dz-danger-btns">
                <button type="button" className="dz-btn dz-btn--grey" onClick={() => setConfirm(false)}>Cancel</button>
                <button type="button" className="dz-btn dz-btn--main" onClick={doSignOut}>{I.signout} Sign out now</button>
              </div>
            ) : (
              <button type="button" className="dz-btn dz-btn--grey" onClick={() => setConfirm(true)}>{I.signout} Sign out</button>
            )}
          </div>
        </section>
      </div>
    </>
  )
}
