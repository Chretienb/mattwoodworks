// Matt's digital business card: /card. One screen, big buttons, "Save contact" adds him to the phone.
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useSiteContent } from '../context/SiteContentContext'
import '../site/card.css'

const NAME = 'Matthew Harder'
const ORG = 'Matthew Harder Custom Woodworks'

const ic = {
  estimate: <path d="M8 3h8l4 4v14H4V3h4Zm7 0v5h5M8 13h8M8 17h5" />,
  mail: <><rect x="3" y="5" width="18" height="14" rx="2.5" /><path d="m3.5 7 8.5 6 8.5-6" /></>,
  insta: <><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r=".6" fill="currentColor" /></>,
  globe: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" /></>,
  save: <><circle cx="12" cy="8" r="4" /><path d="M4 21c1.4-3.8 4.4-6 8-6M18 15v6M15 18h6" /></>,
  share: <><path d="M12 15V3M7.5 7.5 12 3l4.5 4.5" /><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" /></>,
  arrow: <path d="M7 17 17 7M9 7h8v8" />,
}
const Icon = ({ d }: { d: React.ReactNode }) => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>
)

export function CardPage() {
  const { content } = useSiteContent()
  const c = content.contact
  const site = `https://${c.website.replace(/^https?:\/\//, '')}`
  const [note, setNote] = useState<string | null>(null)

  useEffect(() => { document.title = `${NAME} · Custom Woodworks` }, [])

  // A contact file the phone opens straight into "Add contact"
  function saveContact() {
    const vcf = [
      'BEGIN:VCARD', 'VERSION:3.0',
      `N:Harder;Matthew;;;`, `FN:${NAME}`, `ORG:${ORG}`,
      `EMAIL;TYPE=INTERNET,WORK:${c.email}`,
      `URL:${site}`,
      `X-SOCIALPROFILE;TYPE=instagram:${c.instagramUrl}`,
      `ADR;TYPE=WORK:;;;${c.studio.split(',')[0]?.trim() ?? ''};${c.studio.split(',')[1]?.trim() ?? ''};;USA`,
      `NOTE:Custom furniture, built-ins and acoustic guitars. Free estimates at ${site}/estimate`,
      'END:VCARD',
    ].join('\r\n')
    const url = URL.createObjectURL(new Blob([vcf], { type: 'text/vcard' }))
    const a = document.createElement('a')
    a.href = url; a.download = 'Matthew-Harder.vcf'; a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  async function share() {
    const data = { title: `${NAME} · Custom Woodworks`, text: 'Custom furniture, built-ins and guitars, handmade in Utah.', url: `${site}/card` }
    try {
      if (navigator.share) { await navigator.share(data); return }
      await navigator.clipboard.writeText(data.url)
      setNote('Link copied')
    } catch { /* closed the share sheet */ }
    setTimeout(() => setNote(null), 2200)
  }

  return (
    <main className="cd">
      <article className="cd-card">
        <div className="cd-cover">
          <picture>
            <source srcSet="/images/hero-dining-table.webp" type="image/webp" />
            <img src="/images/hero-dining-table.png" alt="A live-edge dining table made by Matthew Harder" />
          </picture>
        </div>

        <div className="cd-body">
          <img className="cd-logo" src="/favicon-512.png" alt="" width={96} height={96} />
          <h1 className="cd-name">{NAME}</h1>
          <p className="cd-role">Custom Woodworks · {c.studio}</p>
          <p className="cd-line">Custom furniture, built-ins and acoustic guitars, made by hand.</p>

          <div className="cd-main">
            <Link to="/estimate" className="cd-btn cd-btn--main"><Icon d={ic.estimate} />Free estimate</Link>
            <button type="button" className="cd-btn" onClick={saveContact}><Icon d={ic.save} />Save contact</button>
          </div>

          <nav className="cd-links" aria-label="Contact">
            <a href={`mailto:${c.email}`}><span className="cd-ic"><Icon d={ic.mail} /></span><span className="cd-t"><small>Email</small>{c.email}</span><span className="cd-go"><Icon d={ic.arrow} /></span></a>
            <a href={c.instagramUrl} target="_blank" rel="noreferrer"><span className="cd-ic"><Icon d={ic.insta} /></span><span className="cd-t"><small>Instagram</small>{c.instagramHandle}</span><span className="cd-go"><Icon d={ic.arrow} /></span></a>
            <Link to="/"><span className="cd-ic"><Icon d={ic.globe} /></span><span className="cd-t"><small>Website</small>{c.website}</span><span className="cd-go"><Icon d={ic.arrow} /></span></Link>
          </nav>

          <button type="button" className="cd-share" onClick={() => void share()}><Icon d={ic.share} />{note ?? 'Share this card'}</button>
        </div>
      </article>
    </main>
  )
}
