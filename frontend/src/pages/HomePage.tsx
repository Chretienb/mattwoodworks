import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { submitEstimateRequest } from '../api/estimates'
import { SiteFooter } from '../components/site/SiteFooter'
import { SiteHeader } from '../components/site/SiteHeader'
import { useSiteContent } from '../context/SiteContentContext'
import '../site/nature.css'
import { Photo } from '../site/Photo'
import { VoiceReceptionist } from '../site/VoiceReceptionist'
import '../site/voice.css'

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false)
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    setReduced(mq.matches)
    const onChange = () => setReduced(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])
  return reduced
}

/* Line icons for the service cards (one per service, in order) */
const ic = (children: ReactNode) => (
  <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
)
const SERVICE_ICONS = [
  ic(<><path d="M6 18h36l-3 5H9z" /><path d="M12 23v17M36 23v17" /><path d="M14 30h20" /></>),
  ic(<><circle cx="20" cy="31" r="8" /><circle cx="20" cy="31" r="2.5" /><path d="M25 25 39 11" /><path d="m37 7 5 5-3 3-5-5z" /><path d="M14 23c2-4 8-4 10 0" /></>),
  ic(<><path d="M6 36V16M42 36V26" /><path d="M6 26h36" /><path d="M6 20h10a4 4 0 0 1 4 4v2" /><path d="M20 26v-4h22v4" /></>),
  ic(<><rect x="8" y="6" width="32" height="36" rx="2" /><path d="M24 6v36M8 24h32" /><path d="M20 15v4M28 15v4M20 29v4M28 29v4" /></>),
  ic(<><path d="M4 22h40" /><path d="M8 22v18M40 22v18" /><rect x="26" y="22" width="12" height="10" /><path d="M30 27h4" /><rect x="12" y="10" width="12" height="9" rx="1" /><path d="M18 19v3" /></>),
  ic(<><rect x="8" y="20" width="32" height="20" rx="2" /><path d="M24 20v20" /><path d="M20 30h-2M30 30h-2" /><path d="M18 20v-6a6 6 0 0 1 12 0" /><path d="M30 14h4" /></>),
  ic(<><path d="M30 8a8 8 0 0 0-9 11L8 32a4 4 0 0 0 6 6l13-13a8 8 0 0 0 11-9l-5 5-5-1-1-5z" /></>),
]
const ICON_FALLBACK = ic(<><path d="M8 40 40 8" /><path d="M14 40h26V14" /></>)
const Arrow = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
)

export function HomePage() {
  const { content } = useSiteContent()
  const reduceMotion = usePrefersReducedMotion()
  const [enquiryStatus, setEnquiryStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [enquiryDetail, setEnquiryDetail] = useState<string | null>(null)

  const portfolio = content.portfolio
  // The first 3 photos are the large room cards; every other photo sits on the scrolling shelf.
  const rooms = portfolio.slice(0, 3)
  const shelf = portfolio.slice(3)
  const stripRef = useRef<HTMLDivElement>(null)

  // Sections and photos rise in softly as they scroll into view (not when the person asked for less motion)
  useEffect(() => {
    const els = document.querySelectorAll<HTMLElement>('.nt [data-reveal]')
    if (reduceMotion || !('IntersectionObserver' in window)) { els.forEach((el) => el.classList.add('is-in')); return }
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target) }
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 })
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [reduceMotion, content])
  const scrollStrip = (dir: 1 | -1) =>
    stripRef.current?.scrollBy({ left: dir * stripRef.current.clientWidth * 0.8, behavior: reduceMotion ? 'auto' : 'smooth' })

  async function submitEnquiry(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const fd = new FormData(form)
    const email = String(fd.get('email') ?? '').trim()
    if (!email) return

    setEnquiryStatus('sending')
    setEnquiryDetail(null)
    try {
      await submitEstimateRequest({
        first_name: String(fd.get('firstName') ?? '').trim() || undefined,
        last_name: String(fd.get('lastName') ?? '').trim() || undefined,
        email,
        phone: String(fd.get('phone') ?? '').trim() || undefined,
        project_type: String(fd.get('project') ?? '').trim() || undefined,
        message: String(fd.get('message') ?? '').trim() || undefined,
      })
      setEnquiryStatus('sent')
      setEnquiryDetail(
        'Thanks — your enquiry was sent. We will get back to you soon.',
      )
      form.reset()
    } catch (err) {
      setEnquiryStatus('error')
      setEnquiryDetail(
        err instanceof Error
          ? err.message
          : 'Could not reach the server. Try email or check that the API is running.',
      )
    }
  }

  function onEnquiryFormChange() {
    if (enquiryStatus === 'sent' || enquiryStatus === 'error') {
      setEnquiryStatus('idle')
      setEnquiryDetail(null)
    }
  }

  const { hero, about, servicesHead, services, inspiration, portfolioHead, quote, processHead, process, contact, partners } =
    content

  return (
    <div className="nt">
      <SiteHeader />

      <main>
        {/* ── Hero ── */}
        <section className="nt-hero" aria-label="Introduction">
          <div className="nt-wrap">
            <div className="nt-hero-top">
              <h1 className="nt-h1">
                <span>{hero.titleLineBefore} {hero.titleEm ? <em>{hero.titleEm}</em> : null}</span>
                <span>{hero.titleLineAfter}</span>
              </h1>
              <div className="nt-hero-side">
                <p className="nt-eyebrow">{hero.kicker}</p>
                <p>{hero.body}</p>
              </div>
            </div>
            <div data-reveal className="nt-hero-imgs">
              <figure>
                <Photo src={hero.image.src} srcSet={hero.image.srcSet || undefined} alt={hero.image.alt}
                  width={hero.image.width ?? 1536} height={hero.image.height ?? 2048} decoding="async" fetchPriority="high"
                  sizes="(min-width: 761px) 60vw, 100vw" />
                {hero.tagPrint ? <span className="nt-hero-tag">{hero.tagPrint}</span> : null}
              </figure>
              <figure>
                <Photo src={about.images.guitarHead.src} alt={about.images.guitarHead.alt}
                  width={about.images.guitarHead.width ?? 768} height={about.images.guitarHead.height ?? 1024} decoding="async" />
              </figure>
            </div>
          </div>
        </section>

        {/* ── About ── */}
        <section id="about" className="nt-section" aria-label="About">
          <div className="nt-wrap">
            <p className="nt-eyebrow"><span className="nt-num">01</span>{about.eyebrow}</p>
            <p data-reveal className="nt-statement">{about.paragraphs[0]}</p>
            <div data-reveal className="nt-about">
              <div className="nt-about-text">
                <h2 className="nt-about-name">{about.nameLine1} {about.nameLine2}</h2>
                {about.paragraphs.slice(1).map((p, i) => <p key={i}>{p}</p>)}
                <div className="nt-about-stats">
                  {[...about.stats, ...hero.stats.filter((h) => !about.stats.some((a) => a.label === h.label))].slice(0, 4).map((s) => (
                    <div key={`${s.value}-${s.label}`}><b>{s.value}</b><span>{s.label}</span></div>
                  ))}
                </div>
              </div>
              <figure className="nt-about-img">
                <Photo src={about.images.craftsman.src} alt={about.images.craftsman.alt}
                  width={about.images.craftsman.width ?? 864} height={about.images.craftsman.height ?? 808} loading="lazy" decoding="async" />
                {about.mediaCaption ? <figcaption className="nt-caption">{about.mediaCaption}</figcaption> : null}
              </figure>
            </div>
          </div>
        </section>

        {/* ── Featured work, room by room ── */}
        <section id="portfolio" className="nt-section" style={{ paddingTop: 0 }} aria-label="Portfolio">
          <div className="nt-wrap">
            <div className="nt-head">
              <div>
                <p className="nt-eyebrow"><span className="nt-num">02</span>{portfolioHead.eyebrow}</p>
                <h2 className="nt-h2">{portfolioHead.title}</h2>
              </div>
              <p className="nt-lead">{about.mediaCaption || hero.body}</p>
            </div>
            <div data-reveal className="nt-rooms">
              {rooms.map((piece, i) => (
                <article key={`${piece.src}-${i}`} className="nt-room">
                  <Photo src={piece.src} alt={piece.alt} width={800} height={660} loading="lazy" decoding="async" />
                  <span className="nt-room-label">{piece.captionLabel ?? 'Commission'}</span>
                  {piece.captionSub ? <span className="nt-room-sub">{piece.captionSub}</span> : null}
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ── Services ── */}
        <section id="services" className="nt-section" style={{ paddingTop: 0 }} aria-label="Services">
          <div className="nt-wrap">
            <div className="nt-head">
              <div>
                <p className="nt-eyebrow"><span className="nt-num">03</span>{servicesHead.eyebrow}</p>
                <h2 className="nt-h2">{servicesHead.title}</h2>
              </div>
            </div>
            <div data-reveal className="nt-features">
              {services.map((s, i) => (
                <div key={s.n} className="nt-feature">
                  {SERVICE_ICONS[i] ?? ICON_FALLBACK}
                  <h3>{s.title}</h3>
                  <p>{s.desc}</p>
                </div>
              ))}
              <a href="#contact" className="nt-feature nt-feature--cta">
                <h3>{servicesHead.ctaLabel}</h3>
                <span className="nt-pill nt-pill--light" style={{ alignSelf: 'flex-start' }}>Begin a commission <Arrow /></span>
              </a>
            </div>
          </div>
        </section>

        {/* ── Most loved pieces: every other photo, staggered like a shop shelf ── */}
        {shelf.length > 0 && (
          <section className="nt-section" style={{ paddingTop: 0 }} aria-label="More work">
            <div className="nt-wrap">
              <div className="nt-head">
                <div>
                  <p className="nt-eyebrow"><span className="nt-num">04</span>From the workshop</p>
                  <h2 className="nt-h2">More <em>work</em></h2>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 16 }}>
                  <div className="nt-strip-btns">
                    <button type="button" className="nt-round" onClick={() => scrollStrip(-1)} aria-label="Scroll back">
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M13 8H3M7 4 3 8l4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    </button>
                    <button type="button" className="nt-round" onClick={() => scrollStrip(1)} aria-label="Scroll forward"><Arrow /></button>
                  </div>
                </div>
              </div>
            </div>
            <div data-reveal className="nt-shelf" ref={stripRef} role="region" aria-label="Selected pieces" tabIndex={0}>
              {shelf.map((piece, i) => (
                <article key={`${piece.src}-${i}`} className="nt-product">
                  <figure><Photo src={piece.src} alt={piece.alt} width={600} height={640} loading="lazy" decoding="async" /></figure>
                  <div className="nt-product-row">
                    <div>
                      <h3>{piece.captionLabel ?? 'Custom commission'}</h3>
                      <p>{piece.captionSub ?? 'Solid hardwood · Orem, Utah'}</p>
                    </div>
                    <span className="nt-product-n">{String(i + 4).padStart(2, '0')}</span>
                  </div>
                </article>
              ))}
            </div>
          </section>
        )}

        {inspiration.enabled ? (
          <section data-reveal className="nt-banner" aria-label="Material and palette inspiration">
            <Photo src={inspiration.src} alt={inspiration.alt} width={1600} height={900} loading="lazy" decoding="async" />
          </section>
        ) : null}

        {/* ── Partnerships ── */}
        <section id="partners" className="nt-section" aria-label="Partnerships">
          <div className="nt-wrap">
            <div className="nt-head">
              <div>
                <p className="nt-eyebrow"><span className="nt-num">05</span>{partners.eyebrow}</p>
                <h2 className="nt-h2">{partners.title}</h2>
              </div>
              <p className="nt-lead">{partners.body}</p>
            </div>
            <div data-reveal className="nt-partners">
              {partners.kinds.map((k, i) => (
                <div key={k.title} className="nt-partner">
                  <span className="nt-partner-n">{String(i + 1).padStart(2, '0')}</span>
                  <h3>{k.title}</h3>
                  <p>{k.desc}</p>
                </div>
              ))}
            </div>
            {partners.names.length > 0 && (
              <div className="nt-partner-names" aria-label="Firms we work with">
                <span>In good company</span>
                <ul>{partners.names.map((n) => <li key={n}>{n}</li>)}</ul>
              </div>
            )}
            <a href="#contact" className="nt-pill nt-pill--lg" style={{ marginTop: 34 }}>{partners.ctaLabel} <Arrow /></a>
          </div>
        </section>

        {/* ── Quote ── */}
        <section className="nt-section" aria-label="From the founder">
          <div className="nt-wrap">
            <blockquote data-reveal className="nt-quote">
              <svg width="44" height="34" viewBox="0 0 56 36" aria-hidden="true"><path fill="currentColor" d="M0 36V22.5C0 9 8.5 2 25.5 0L28 4C19.7 5.7 15 10.2 14 17.5H20V36H0ZM28 36V22.5C28 9 36.5 2 53.5 0L56 4C47.7 5.7 43 10.2 42 17.5H48V36H28Z" /></svg>
              <p>{quote.text}</p>
              <cite>{quote.attribution.replace(/^—\s*/, '')}</cite>
            </blockquote>
          </div>
        </section>

        {/* ── Process ── */}
        <section id="process" className="nt-section" style={{ paddingTop: 0 }} aria-label="Process">
          <div className="nt-wrap">
            <div className="nt-head">
              <div>
                <p className="nt-eyebrow"><span className="nt-num">06</span>{processHead.eyebrow}</p>
                <h2 className="nt-h2">{processHead.title}</h2>
              </div>
            </div>
            <div data-reveal className="nt-steps">
              {process.map((step, i) => (
                <div key={step.title} className="nt-step">
                  <span className="nt-step-n">{String(i + 1).padStart(2, '0')}</span>
                  <h3>{step.title}</h3>
                  <p>{step.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── Contact ── */}
        <section id="contact" className="nt-section" style={{ paddingTop: 0 }} aria-label="Contact">
          <div className="nt-wrap nt-contact">
            <div>
              <p className="nt-eyebrow"><span className="nt-num">07</span>{contact.eyebrow}</p>
              <h2 className="nt-h2" style={{ marginTop: 14 }}>{contact.titleLine1}<br />{contact.titleLine2}</h2>
              <dl className="nt-details">
                <div className="nt-detail"><dt>{contact.emailLabel}</dt><dd><a href={`mailto:${contact.email}`}>{contact.email}</a></dd></div>
                <div className="nt-detail"><dt>{contact.instagramLabel}</dt><dd><a href={contact.instagramUrl} target="_blank" rel="noreferrer">{contact.instagramHandle}</a></dd></div>
                <div className="nt-detail"><dt>{contact.websiteLabel}</dt><dd>{contact.website}</dd></div>
                <div className="nt-detail"><dt>{contact.studioLabel}</dt><dd>{contact.studio}</dd></div>
                <div className="nt-detail"><dt>{contact.serviceAreaLabel}</dt><dd>{contact.serviceArea}</dd></div>
              </dl>
            </div>

            <div className="nt-form-card">
              {enquiryStatus === 'sent' ? (
                <div className="nt-sent" role="status">
                  <svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><circle cx="16" cy="16" r="15" stroke="currentColor" strokeWidth="1.5" /><path d="M10 16.5l4 4 8-8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  <h3>Request received</h3>
                  <p>We&rsquo;ll be in touch within 24 hours to talk through your project.</p>
                </div>
              ) : (
                <>
                  <h3>{contact.formEyebrow || 'Free estimate'}</h3>
                  <p>Tell us about your project. We reply within 24 hours.</p>
                  <form className="nt-form" onSubmit={(ev) => { void submitEnquiry(ev) }} onInput={onEnquiryFormChange}>
                    <div className="nt-two">
                      <input name="firstName" className="nt-in" type="text" autoComplete="given-name" placeholder="First name" aria-label="First name" />
                      <input name="lastName" className="nt-in" type="text" autoComplete="family-name" placeholder="Last name" aria-label="Last name" />
                    </div>
                    <div className="nt-two">
                      <input name="email" className="nt-in" type="email" autoComplete="email" placeholder="Email *" aria-label="Email" required />
                      <input name="phone" className="nt-in" type="tel" autoComplete="tel" placeholder="Phone" aria-label="Phone" />
                    </div>
                    <input name="project" className="nt-in" type="text" placeholder="Project type, e.g. dining table, built-ins, guitar" aria-label="Project type" />
                    <textarea name="message" className="nt-in" placeholder="Describe your vision: size, wood, timeline…" aria-label="Describe your vision" />
                    <button type="submit" className="nt-pill nt-pill--lg" disabled={enquiryStatus === 'sending'}>
                      {enquiryStatus === 'sending' ? <><span className="nt-spin" aria-hidden="true" /> Sending…</> : <>Request free estimate <Arrow /></>}
                    </button>
                    {enquiryStatus === 'error' && enquiryDetail && (
                      <p role="alert" className="nt-form-err">
                        {enquiryDetail} — or email <a href={`mailto:${contact.email}`}>{contact.email}</a>
                      </p>
                    )}
                  </form>
                </>
              )}
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
      <VoiceReceptionist />
    </div>
  )
}
