import { Link, useLocation } from 'react-router-dom'

const links = [
  { label: 'About', href: '#about' },
  { label: 'Work', href: '#portfolio' },
  { label: 'Services', href: '#services' },
  { label: 'Guitars', href: '/guitars' },
  { label: 'Process', href: '#process' },
  { label: 'Partners', href: '#partners' },
] as const

export function SiteHeader() {
  // Section links jump within the home page; from another page they go back to it first
  const onHome = useLocation().pathname === '/'
  const to = (hash: string) => (onHome ? hash : `/${hash}`)
  return (
    <header className="nt-header">
      <nav className="nt-wrap nt-nav" aria-label="Primary">
        <Link to="/" className="nt-logo" aria-label="Matthew Harder Custom Woodworks, home">
          <img src="/images/mhw-logo-mark-clear.png" alt="" width={1024} height={585} decoding="async" aria-hidden="true" />
          <span>Matthew Harder</span>
        </Link>
        <ul className="nt-links">
          {links.map((item) => (
            <li key={item.href}>{item.href.startsWith('/') ? <Link to={item.href}>{item.label}</Link> : <a href={to(item.href)}>{item.label}</a>}</li>
          ))}
        </ul>
        <div className="nt-nav-end">
          <Link to="/login" className="nt-account" aria-label="Account">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" /></svg>
            <span>Account</span>
          </Link>
          <Link to="/estimate" className="nt-pill">Free estimate</Link>
        </div>
      </nav>
    </header>
  )
}
