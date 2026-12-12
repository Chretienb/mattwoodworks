// Free estimate: its own page. The voice receptionist first (talk it through), then the details and the form.
import { useEffect } from 'react'
import { SiteFooter } from '../components/site/SiteFooter'
import { SiteHeader } from '../components/site/SiteHeader'
import { EstimateForm } from '../components/site/EstimateForm'
import { useSiteContent } from '../context/SiteContentContext'
import { VoiceReceptionist } from '../site/VoiceReceptionist'
import '../site/nature.css'
import '../site/voice.css'

export function EstimatePage() {
  const { content } = useSiteContent()
  const { contact } = content
  useEffect(() => { window.scrollTo(0, 0); document.title = 'Free estimate · Matthew Harder Custom Woodworks' }, [])

  return (
    <div className="nt">
      <SiteHeader />
      <main>
        <section className="nt-estimate-head" aria-label="Free estimate">
          <div className="nt-wrap">
            <p className="nt-eyebrow">Free estimate</p>
            <h1 className="nt-h2" style={{ marginTop: 14 }}>{contact.titleLine1} {contact.titleLine2}</h1>
            <p className="nt-lead" style={{ maxWidth: 520, marginTop: 18 }}>Talk it through with our receptionist, or fill out the form below. Matt replies within 24 hours.</p>
          </div>
        </section>

        <div className="nt-wrap">
          <VoiceReceptionist feature />
        </div>

        <section className="nt-section" aria-label="Estimate form">
          <div className="nt-wrap nt-contact">
            <div>
              <p className="nt-eyebrow">Prefer to write?</p>
              <h2 className="nt-h2" style={{ marginTop: 14 }}>Send us the details</h2>
              <dl className="nt-details">
                <div className="nt-detail"><dt>{contact.emailLabel}</dt><dd><a href={`mailto:${contact.email}`}>{contact.email}</a></dd></div>
                <div className="nt-detail"><dt>{contact.instagramLabel}</dt><dd><a href={contact.instagramUrl} target="_blank" rel="noreferrer">{contact.instagramHandle}</a></dd></div>
                <div className="nt-detail"><dt>{contact.studioLabel}</dt><dd>{contact.studio}</dd></div>
                <div className="nt-detail"><dt>{contact.serviceAreaLabel}</dt><dd>{contact.serviceArea}</dd></div>
              </dl>
            </div>
            <EstimateForm email={contact.email} title={contact.formEyebrow} />
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}
