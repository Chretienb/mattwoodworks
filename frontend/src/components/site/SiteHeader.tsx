import { Link } from 'react-router-dom'

const links = [
  { label: 'About', href: '#about' },
  { label: 'Work', href: '#portfolio' },
  { label: 'Services', href: '#services' },
  { label: 'Process', href: '#process' },
  { label: 'Partners', href: '#partners' },
] as const

export function SiteHeader() {
  return (
    <header className="nt-header">
      <nav className="nt-wrap nt-nav" aria-label="Primary">
        <Link to="/" className="nt-logo" aria-label="Matthew Harder Custom Woodworks, home">
          <img src="/images/mhw-logo-mark-clear.png" alt="" width={1024} height={585} decoding="async" aria-hidden="true" />
          <span>Matthew Harder</span>
        </Link>
        <ul className="nt-links">
          {links.map((item) => (
            <li key={item.href}><a href={item.href}>{item.label}</a></li>
          ))}
        </ul>
        <div className="nt-nav-end">
          <Link to="/login" className="nt-account">Account</Link>
          <a href="#contact" className="nt-pill">Begin a commission</a>
        </div>
      </nav>
    </header>
  )
}
