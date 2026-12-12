// Privacy policy. Plain words, and only what the site really does. Update this page whenever that changes.
import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { SiteFooter } from '../components/site/SiteFooter'
import { SiteHeader } from '../components/site/SiteHeader'
import { useSiteContent } from '../context/SiteContentContext'
import '../site/nature.css'

const UPDATED = 'December 11, 2026'

export function PrivacyPage() {
  const { content } = useSiteContent()
  const email = content.contact.email
  useEffect(() => { window.scrollTo(0, 0); document.title = 'Privacy · Matthew Harder Custom Woodworks' }, [])
  const mail = <a href={`mailto:${email}`}>{email}</a>

  return (
    <div className="nt">
      <SiteHeader />
      <main>
        <section className="nt-estimate-head" aria-label="Privacy policy">
          <div className="nt-wrap">
            <p className="nt-eyebrow">Privacy</p>
            <h1 className="nt-h2" style={{ marginTop: 14 }}>Privacy policy</h1>
            <p className="nt-lead" style={{ maxWidth: 560, marginTop: 18 }}>
              We are a small woodworking shop. We only ask for what we need to answer your request, and we never sell it.
            </p>
            <p className="nt-policy-date">Last updated {UPDATED}</p>
          </div>
        </section>

        <section className="nt-section nt-policy-wrap" aria-label="Policy">
          <div className="nt-wrap">
            <article className="nt-policy">
              <h2>Who we are</h2>
              <p>
                This site belongs to Matthew Harder Custom Woodworks, a custom furniture shop in {content.contact.studio}.
                For anything about your information, email {mail}.
              </p>

              <h2>What we collect</h2>
              <h3>When you fill out the estimate form</h3>
              <p>
                Your first and last name, email, phone (if you add it), the type of project and your message.
                Only the email is required.
              </p>
              <h3>When you talk to our receptionist</h3>
              <p>
                The “Talk to us” receptionist is an AI voice assistant, not a person. It uses your microphone only after
                you press the button and allow it. The call runs through Retell AI, which turns your voice into text to
                answer you. Retell may keep a recording and a transcript of the call. If you share your name, phone,
                email or project, the receptionist saves them as an estimate request, the same as the form.
              </p>
              <h3>What we don’t collect</h3>
              <p>
                No analytics, no ad trackers, no tracking cookies. We don’t ask for payment details on this site.
              </p>

              <h2>How we use it</h2>
              <p>
                Only to reply to you, prepare your estimate, schedule a consultation and follow up on your project.
                We don’t send newsletters and we don’t sell, rent or trade your information.
              </p>

              <h2>Who helps us run the site</h2>
              <p>A few service providers handle the information for us so the site works:</p>
              <ul>
                <li><strong>Supabase</strong> stores estimate requests.</li>
                <li><strong>Render</strong> runs the server that receives them.</li>
                <li><strong>Netlify</strong> hosts the website.</li>
                <li><strong>Retell AI</strong> runs the voice receptionist.</li>
                <li><strong>Cal.com</strong> handles bookings when you schedule a consultation.</li>
                <li>
                  <strong>Google Fonts</strong> and <strong>Fontshare</strong> serve the fonts. Like any website, their
                  servers see your IP address when your browser loads them.
                </li>
              </ul>
              <p>
                Each one has its own privacy policy. We share your information with them only so they can do these jobs.
                We may also share it if the law requires us to.
              </p>

              <h2>Cookies and storage</h2>
              <p>
                The public site sets no cookies. The staff area keeps the sign-in in your browser for that session and
                remembers one layout choice. That only applies to Matt, not to visitors.
              </p>

              <h2>How long we keep it</h2>
              <p>
                We keep estimate requests while we work with you and for our records after. You can ask us to delete
                yours at any time and we will.
              </p>

              <h2>Your choices</h2>
              <p>
                Email {mail} to see the information we have about you, correct it, or have it deleted. You don’t have to
                use the receptionist: the form and email work just as well.
              </p>

              <h2>Security</h2>
              <p>
                The site uses HTTPS and the staff area is password protected. No system is perfectly secure, so please
                don’t send things like card numbers through the form.
              </p>

              <h2>Children</h2>
              <p>This site is not meant for children under 13, and we don’t knowingly collect their information.</p>

              <h2>Changes</h2>
              <p>
                If what we do with your information changes, we will update this page and the date at the top.
              </p>

              <p className="nt-policy-back"><Link to="/estimate">Back to free estimate</Link></p>
            </article>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}
