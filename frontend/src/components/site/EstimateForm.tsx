// The free estimate form: name, contact, project, vision → an estimate request in the admin's Estimates list.
import { useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { submitEstimateRequest } from '../../api/estimates'

const Arrow = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
)

export function EstimateForm({ email, title }: { email: string; title?: string }) {
  const [enquiryStatus, setEnquiryStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [enquiryDetail, setEnquiryDetail] = useState<string | null>(null)
  const contact = { email, formEyebrow: title }
  const openedAt = useRef(Date.now())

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
        website: String(fd.get('website') ?? ''),
        form_ms: Date.now() - openedAt.current,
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

  return (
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
                    {/* Spam trap: hidden from people, bots fill it in */}
                    <div className="nt-trap" aria-hidden="true">
                      <label>Website<input name="website" type="text" tabIndex={-1} autoComplete="off" /></label>
                    </div>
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
                    <p className="nt-form-note">We only use this to reply to you. <Link to="/privacy">Privacy policy</Link></p>
                    {enquiryStatus === 'error' && enquiryDetail && (
                      <p role="alert" className="nt-form-err">
                        {enquiryDetail} — or email <a href={`mailto:${contact.email}`}>{contact.email}</a>
                      </p>
                    )}
                  </form>
                </>
              )}
            </div>
  )
}
