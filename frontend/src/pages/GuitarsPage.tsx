// Matthew Harder Guitars: "Awaken the Grain". The label that goes inside every instrument, and the story behind it.
import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { SiteFooter } from '../components/site/SiteFooter'
import { SiteHeader } from '../components/site/SiteHeader'
import '../site/nature.css'
import '../site/guitars.css'

export function GuitarLabel({ className = '' }: { className?: string }) {
  return (
    <picture className={`gt-label ${className}`}>
      <source srcSet="/images/guitar-label.webp" type="image/webp" />
      <img src="/images/guitar-label.jpg" alt="Matthew Harder Guitars label: Awaken the Grain, Orem, Utah, Made in USA" width={900} height={900} loading="lazy" decoding="async" />
    </picture>
  )
}

export function GuitarsPage() {
  useEffect(() => { window.scrollTo(0, 0); document.title = 'Matthew Harder Guitars · Awaken the Grain' }, [])

  return (
    <div className="nt">
      <SiteHeader />
      <main className="gt">
        <section className="gt-hero" aria-label="Matthew Harder Guitars">
          <div className="nt-wrap gt-hero-grid">
            <div className="gt-hero-text">
              <p className="nt-eyebrow">Matthew Harder Guitars</p>
              <h1 className="gt-title">Awaken the Grain</h1>
              <p className="gt-lead">
                Every guitar starts the way Matt&rsquo;s furniture does: with the wood. After more than a decade of reading how
                timber moves, joins and ages, he builds acoustic instruments that breathe and resonate.
              </p>
              <div className="gt-cta">
                <Link to="/estimate" className="nt-pill nt-pill--lg">Talk to Matt about a guitar</Link>
              </div>
            </div>
            <GuitarLabel className="gt-hero-label" />
          </div>
        </section>

        <section className="nt-section gt-story" aria-label="The story">
          <div className="nt-wrap gt-story-grid">
            <figure className="gt-photo">
              <picture>
                <source srcSet="/images/about-guitar-headstock.webp" type="image/webp" />
                <img src="/images/about-guitar-headstock.png" alt="Headstock of a Matthew Harder guitar" loading="lazy" decoding="async" />
              </picture>
            </figure>
            <div className="gt-pillars">
              <article>
                <p className="gt-num">01</p>
                <h2>From furniture to lutherie</h2>
                <p>Building a guitar isn&rsquo;t a departure from fine furniture. It&rsquo;s where that knowledge leads. The same fluency in wood behavior, joinery and tonewood selection goes into every top, brace and joint.</p>
              </article>
              <article>
                <p className="gt-num">02</p>
                <h2>Built as an heirloom</h2>
                <p>Each instrument is bespoke: built with architectural precision and voiced to bring out the raw acoustic character of its timber.</p>
              </article>
              <article>
                <p className="gt-num">03</p>
                <h2>The label inside</h2>
                <p>Every guitar carries the Matthew Harder Guitars label inside, with its own number. Made in Orem, Utah.</p>
              </article>
            </div>
          </div>
        </section>

        <section className="nt-section gt-close" aria-label="Commission a guitar">
          <div className="nt-wrap gt-close-inner">
            <figure className="gt-photo gt-photo--wide">
              <picture>
                <source srcSet="/images/about-guitar-body.webp" type="image/webp" />
                <img src="/images/about-guitar-body.png" alt="Body of a Matthew Harder acoustic guitar" decoding="async" />
              </picture>
            </figure>
            <div className="gt-close-text">
              <h2 className="gt-close-title">Let the wood speak.</h2>
              <p>Tell Matt how you play and what you&rsquo;re hearing in your head. He&rsquo;ll take it from there.</p>
              <Link to="/estimate" className="nt-pill nt-pill--lg">Start a conversation</Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}
