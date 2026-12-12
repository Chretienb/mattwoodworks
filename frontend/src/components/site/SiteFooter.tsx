import { Link, useLocation } from 'react-router-dom'
import { useSiteContent } from '../../context/SiteContentContext'

const nav = [
  { label: 'About', href: '#about' },
  { label: 'Services', href: '#services' },
  { label: 'Guitars', href: '/guitars' },
  { label: 'Work', href: '#portfolio' },
  { label: 'Process', href: '#process' },
  { label: 'Partners', href: '#partners' },
  { label: 'Free estimate', href: '/estimate' },
] as const

export function SiteFooter() {
  const year = new Date().getFullYear()
  const { content } = useSiteContent()
  const f = content.footer
  const c = content.contact
  const copy = f.copyLine.replace('{year}', String(year))
  const onHome = useLocation().pathname === '/'
  const to = (href: string) => (href.startsWith('#') && !onHome ? `/${href}` : href)

  return (
    <footer className="nt-footer">
      <div className="nt-wrap">
        <div className="nt-footer-top">
          <div className="nt-footer-mark">
            <img src="/images/mhw-logo-mark-clear.png" alt={`${f.name} ${f.tag}`} width={1024} height={585} loading="lazy" />
          </div>
          <div>
            <p className="nt-footer-label">Info</p>
            <nav className="nt-footer-links" aria-label="Footer">
              {nav.map((n) => n.href.startsWith('/') ? <Link key={n.href} to={n.href}>{n.label}</Link> : <a key={n.href} href={to(n.href)}>{n.label}</a>)}
            </nav>
          </div>
          <div />
        </div>

        <div className="nt-footer-mid">
          <div />
          <div>
            <p className="nt-footer-label">Contact us</p>
            <div className="nt-footer-contact">
              <a href={`mailto:${c.email}`}>{c.email}</a>
              <span>{c.studio}</span>
              <Link to="/estimate">Free estimate</Link>
            </div>
          </div>
          <Link to="/estimate" className="nt-oval"><span>Fill out the brief</span></Link>
        </div>

        <div className="nt-footer-bottom">
          <div className="nt-socials">
            <a href={c.instagramUrl} target="_blank" rel="noreferrer" aria-label="Instagram">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" /></svg>
            </a>
            <a href={`mailto:${c.email}`} aria-label="Email">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="2" /><path d="m22 6-10 7L2 6" /></svg>
            </a>
            <a href={f.externalSiteUrl} aria-label="Website">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="12" cy="12" r="10" /><path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20" /></svg>
            </a>
          </div>
          <span>{copy} · <Link to="/privacy">Privacy</Link></span>
        </div>
      </div>
    </footer>
  )
}
