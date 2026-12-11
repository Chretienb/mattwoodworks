import { useEffect, useState } from 'react'
import { saveSiteContent, uploadSiteImage } from '../api/siteContentApi'
import { useAuth } from '../context/AuthContext'
import { useSiteContent } from '../context/SiteContentContext'
import { readFileAsBase64 } from '../lib/fileBase64'
import type { SiteContent } from '../types/siteContent'
import { PageHead, SaveBar, Tile } from '../admin/ui'
import { I } from '../admin/icons'

/* ── Settings-style section: coloured tile, title, chevron ── */
function Section({
  title, icon, color, hint, children, defaultOpen = false,
}: {
  title: string; icon: React.ReactNode; color: string; hint?: string; children: React.ReactNode; defaultOpen?: boolean
}) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className={`dz-section ${open ? 'is-open' : ''}`}>
      <button type="button" className="dz-section-head" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <Tile color={color} size={30}>{icon}</Tile>
        <span>{title}</span>
        {hint && !open ? <span className="dz-section-hint" style={{ marginLeft: 'auto' }}>{hint}</span> : null}
        <span className="dz-chev" style={hint && !open ? { marginLeft: 8 } : undefined}>{I.chevron}</span>
      </button>
      {open && <div className="dz-section-body">{children}</div>}
    </div>
  )
}

/* ── Field helpers ── */
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="dz-field">
      <span className="dz-label">{label}</span>
      {children}
    </label>
  )
}

function TextInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return <input className="dz-input" value={value} onChange={(e) => onChange(e.target.value)} />
}

function TextArea({ value, onChange, rows = 3 }: { value: string; onChange: (v: string) => void; rows?: number }) {
  return <textarea className="dz-textarea" rows={rows} value={value} onChange={(e) => onChange(e.target.value)} />
}

/* Image: preview with a glass Replace button, and its alt text */
function ImageBlock({
  label, src, alt, onAlt, onFile,
}: {
  label: string; src: string; alt: string
  onSrc?: (v: string) => void; onAlt: (v: string) => void; onFile: (f: File) => void
}) {
  return (
    <div className="dz-img">
      <span className="dz-label">{label}</span>
      <div className="dz-img-box">
        {src ? (
          <img src={src} alt={alt} onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }} />
        ) : (
          <div className="dz-img-empty">{I.photo}</div>
        )}
        <label className="dz-img-replace">
          {I.upload} {src ? 'Replace' : 'Upload'}
          <input type="file" accept="image/*" className="dz-file" onChange={(e) => {
            const f = e.target.files?.[0]; if (f) onFile(f); e.target.value = ''
          }} />
        </label>
      </div>
      <Field label="Alt text"><TextInput value={alt} onChange={onAlt} /></Field>
    </div>
  )
}

/* ══════════════════════════════════════════════════════ */

export function AdminSitePage() {
  const { token } = useAuth()
  const { content, reload, loading } = useSiteContent()
  const [draft, setDraft] = useState<SiteContent | null>(null)
  const [saving, setSaving] = useState(false)
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null)

  useEffect(() => {
    if (!loading) setDraft(structuredClone(content))
  }, [content, loading])

  async function onUpload(file: File, applyUrl: (url: string) => void) {
    if (!token) { setMsg({ text: 'Sign in again to upload.', ok: false }); return }
    setMsg(null)
    try {
      const b64 = await readFileAsBase64(file)
      const url = await uploadSiteImage(token, file.name, b64)
      applyUrl(url)
      setMsg({ text: 'Photo uploaded. Save to publish it.', ok: true })
    } catch (e) {
      setMsg({ text: e instanceof Error ? e.message : 'Upload failed.', ok: false })
    }
  }

  async function onSave() {
    if (!token || !draft) return
    setSaving(true); setMsg(null)
    try {
      await saveSiteContent(token, draft)
      setMsg({ text: 'Saved. The website shows it on the next visit.', ok: true })
      await reload()
    } catch (e) {
      setMsg({ text: e instanceof Error ? e.message : 'Save failed.', ok: false })
    } finally { setSaving(false) }
  }

  if (loading && !draft) return <p className="dz-loading">Loading…</p>
  if (!draft) return null
  const d = draft

  return (
    <>
      <PageHead sub="Open a section to edit the words and photos on the website." />

      <div className="dz-sections">

        <Section title="Hero" icon={I.photo} color="#FF9F0A" defaultOpen>
          <Field label="Kicker line">
            <TextInput value={d.hero.kicker} onChange={(v) => setDraft({ ...d, hero: { ...d.hero, kicker: v } })} />
          </Field>
          <div className="dz-grid-3">
            <Field label="Before emphasis">
              <TextInput value={d.hero.titleLineBefore} onChange={(v) => setDraft({ ...d, hero: { ...d.hero, titleLineBefore: v } })} />
            </Field>
            <Field label="Emphasized word">
              <TextInput value={d.hero.titleEm} onChange={(v) => setDraft({ ...d, hero: { ...d.hero, titleEm: v } })} />
            </Field>
            <Field label="After emphasis">
              <TextInput value={d.hero.titleLineAfter} onChange={(v) => setDraft({ ...d, hero: { ...d.hero, titleLineAfter: v } })} />
            </Field>
          </div>
          <Field label="Intro paragraph">
            <TextArea value={d.hero.body} onChange={(v) => setDraft({ ...d, hero: { ...d.hero, body: v } })} rows={3} />
          </Field>
          <Field label="Tag on photo">
            <TextInput value={d.hero.tagPrint} onChange={(v) => setDraft({ ...d, hero: { ...d.hero, tagPrint: v } })} />
          </Field>
          <ImageBlock label="Hero image"
            src={d.hero.image.src} alt={d.hero.image.alt}
            onSrc={(v) => setDraft({ ...d, hero: { ...d.hero, image: { ...d.hero.image, src: v } } })}
            onAlt={(v) => setDraft({ ...d, hero: { ...d.hero, image: { ...d.hero.image, alt: v } } })}
            onFile={(f) => void onUpload(f, (url) => setDraft({ ...d, hero: { ...d.hero, image: { ...d.hero.image, src: url } } }))}
          />
          <div className="dz-grid-2">
            {d.hero.stats.map((row, i) => (
              <div key={i} className="dz-subcard">
                <Field label={`Stat ${i + 1}`}>
                  <TextInput value={row.value} onChange={(v) => {
                    const stats = [...d.hero.stats]; stats[i] = { ...stats[i], value: v }
                    setDraft({ ...d, hero: { ...d.hero, stats } })
                  }} />
                </Field>
                <Field label="Label">
                  <TextInput value={row.label} onChange={(v) => {
                    const stats = [...d.hero.stats]; stats[i] = { ...stats[i], label: v }
                    setDraft({ ...d, hero: { ...d.hero, stats } })
                  }} />
                </Field>
              </div>
            ))}
          </div>
        </Section>

        <Section title="Ticker" icon={I.list} color="#0A84FF">
          <Field label="One phrase per line">
            <TextArea rows={8} value={d.ticker.join('\n')} onChange={(v) =>
              setDraft({ ...d, ticker: v.split('\n').map((s) => s.trim()).filter(Boolean) })
            } />
          </Field>
        </Section>

        <Section title="About" icon={I.person} color="#30D158">
          <Field label="Eyebrow">
            <TextInput value={d.about.eyebrow} onChange={(v) => setDraft({ ...d, about: { ...d.about, eyebrow: v } })} />
          </Field>
          <div className="dz-grid-2">
            <Field label="Name line 1">
              <TextInput value={d.about.nameLine1} onChange={(v) => setDraft({ ...d, about: { ...d.about, nameLine1: v } })} />
            </Field>
            <Field label="Name line 2">
              <TextInput value={d.about.nameLine2} onChange={(v) => setDraft({ ...d, about: { ...d.about, nameLine2: v } })} />
            </Field>
          </div>
          {d.about.paragraphs.map((p, i) => (
            <Field key={i} label={`Paragraph ${i + 1}`}>
              <TextArea rows={3} value={p} onChange={(v) => {
                const paragraphs = [...d.about.paragraphs] as [string, string, string]
                paragraphs[i] = v; setDraft({ ...d, about: { ...d.about, paragraphs } })
              }} />
            </Field>
          ))}
          <Field label="Media caption">
            <TextInput value={d.about.mediaCaption} onChange={(v) => setDraft({ ...d, about: { ...d.about, mediaCaption: v } })} />
          </Field>
          <div className="dz-img-grid">
            {([ ['craftsman','Craftsman photo'], ['guitarHead','Guitar headstock'], ['guitarBody','Guitar body'] ] as const).map(([key, label]) => (
              <ImageBlock key={key} label={label}
                src={d.about.images[key].src} alt={d.about.images[key].alt}
                onSrc={(v) => setDraft({ ...d, about: { ...d.about, images: { ...d.about.images, [key]: { ...d.about.images[key], src: v } } } })}
                onAlt={(v) => setDraft({ ...d, about: { ...d.about, images: { ...d.about.images, [key]: { ...d.about.images[key], alt: v } } } })}
                onFile={(f) => void onUpload(f, (url) => setDraft({ ...d, about: { ...d.about, images: { ...d.about.images, [key]: { ...d.about.images[key], src: url } } } }))}
              />
            ))}
          </div>
          <div className="dz-grid-2">
            {d.about.stats.map((row, i) => (
              <div key={i} className="dz-subcard">
                <Field label={`Stat ${i + 1}`}>
                  <TextInput value={row.value} onChange={(v) => {
                    const stats = [...d.about.stats]; stats[i] = { ...stats[i], value: v }
                    setDraft({ ...d, about: { ...d.about, stats } })
                  }} />
                </Field>
                <Field label="Label">
                  <TextInput value={row.label} onChange={(v) => {
                    const stats = [...d.about.stats]; stats[i] = { ...stats[i], label: v }
                    setDraft({ ...d, about: { ...d.about, stats } })
                  }} />
                </Field>
              </div>
            ))}
          </div>
        </Section>

        <Section title="Services" icon={I.hammer} color="#FF453A">
          <div className="dz-grid-3">
            <Field label="Eyebrow">
              <TextInput value={d.servicesHead.eyebrow} onChange={(v) => setDraft({ ...d, servicesHead: { ...d.servicesHead, eyebrow: v } })} />
            </Field>
            <Field label="Title">
              <TextInput value={d.servicesHead.title} onChange={(v) => setDraft({ ...d, servicesHead: { ...d.servicesHead, title: v } })} />
            </Field>
            <Field label="CTA label">
              <TextInput value={d.servicesHead.ctaLabel} onChange={(v) => setDraft({ ...d, servicesHead: { ...d.servicesHead, ctaLabel: v } })} />
            </Field>
          </div>
          <div className="dz-grid-2">
            {d.services.map((s, i) => (
              <div key={s.n} className="dz-subcard">
                <p className="dz-subcard-num">0{s.n}</p>
                <Field label="Title">
                  <TextInput value={s.title} onChange={(v) => {
                    const services = [...d.services]; services[i] = { ...services[i], title: v }
                    setDraft({ ...d, services })
                  }} />
                </Field>
                <Field label="Description">
                  <TextArea rows={2} value={s.desc} onChange={(v) => {
                    const services = [...d.services]; services[i] = { ...services[i], desc: v }
                    setDraft({ ...d, services })
                  }} />
                </Field>
              </div>
            ))}
          </div>
        </Section>

        <Section title="Mood board" icon={I.board} color="#BF5AF2">
          <label className="dz-switch">
            <span>Show on the website</span>
            <input type="checkbox" role="switch" checked={d.inspiration.enabled}
              onChange={(e) => setDraft({ ...d, inspiration: { ...d.inspiration, enabled: e.target.checked } })} />
          </label>
          <ImageBlock label="Mood board image"
            src={d.inspiration.src} alt={d.inspiration.alt}
            onSrc={(v) => setDraft({ ...d, inspiration: { ...d.inspiration, src: v } })}
            onAlt={(v) => setDraft({ ...d, inspiration: { ...d.inspiration, alt: v } })}
            onFile={(f) => void onUpload(f, (url) => setDraft({ ...d, inspiration: { ...d.inspiration, src: url } }))}
          />
        </Section>

        <Section title="Portfolio" icon={I.briefcase} color="#5E5CE6">
          <div className="dz-grid-2">
            <Field label="Eyebrow">
              <TextInput value={d.portfolioHead.eyebrow} onChange={(v) => setDraft({ ...d, portfolioHead: { ...d.portfolioHead, eyebrow: v } })} />
            </Field>
            <Field label="Title">
              <TextInput value={d.portfolioHead.title} onChange={(v) => setDraft({ ...d, portfolioHead: { ...d.portfolioHead, title: v } })} />
            </Field>
          </div>
        </Section>

        <Section title="Partnerships" icon={I.people} color="#AC8E68">
          <div className="dz-grid-2">
            <Field label="Eyebrow">
              <TextInput value={d.partners.eyebrow} onChange={(v) => setDraft({ ...d, partners: { ...d.partners, eyebrow: v } })} />
            </Field>
            <Field label="Title">
              <TextInput value={d.partners.title} onChange={(v) => setDraft({ ...d, partners: { ...d.partners, title: v } })} />
            </Field>
          </div>
          <Field label="Intro">
            <TextArea rows={3} value={d.partners.body} onChange={(v) => setDraft({ ...d, partners: { ...d.partners, body: v } })} />
          </Field>
          <div className="dz-grid-2">
            {d.partners.kinds.map((k, i) => (
              <div key={i} className="dz-subcard">
                <p className="dz-subcard-num">Card {i + 1}</p>
                <Field label="Title">
                  <TextInput value={k.title} onChange={(v) => {
                    const kinds = [...d.partners.kinds]; kinds[i] = { ...kinds[i], title: v }
                    setDraft({ ...d, partners: { ...d.partners, kinds } })
                  }} />
                </Field>
                <Field label="Description">
                  <TextArea rows={2} value={k.desc} onChange={(v) => {
                    const kinds = [...d.partners.kinds]; kinds[i] = { ...kinds[i], desc: v }
                    setDraft({ ...d, partners: { ...d.partners, kinds } })
                  }} />
                </Field>
              </div>
            ))}
          </div>
          <Field label="Partner firms (one per line, real names only)">
            <TextArea rows={4} value={d.partners.names.join('\n')} onChange={(v) =>
              setDraft({ ...d, partners: { ...d.partners, names: v.split('\n').map((x) => x.trim()).filter(Boolean) } })
            } />
          </Field>
          <Field label="Button label">
            <TextInput value={d.partners.ctaLabel} onChange={(v) => setDraft({ ...d, partners: { ...d.partners, ctaLabel: v } })} />
          </Field>
        </Section>

        <Section title="Quote" icon={I.quote} color="#FF375F">
          <Field label="Quote text">
            <TextArea rows={4} value={d.quote.text} onChange={(v) => setDraft({ ...d, quote: { ...d.quote, text: v } })} />
          </Field>
          <Field label="Attribution">
            <TextInput value={d.quote.attribution} onChange={(v) => setDraft({ ...d, quote: { ...d.quote, attribution: v } })} />
          </Field>
        </Section>

        <Section title="Process" icon={I.pulse} color="#64D2FF">
          <div className="dz-grid-2">
            <Field label="Eyebrow">
              <TextInput value={d.processHead.eyebrow} onChange={(v) => setDraft({ ...d, processHead: { ...d.processHead, eyebrow: v } })} />
            </Field>
            <Field label="Title">
              <TextInput value={d.processHead.title} onChange={(v) => setDraft({ ...d, processHead: { ...d.processHead, title: v } })} />
            </Field>
          </div>
          <div className="dz-grid-2">
            {d.process.map((step, i) => (
              <div key={i} className="dz-subcard">
                <p className="dz-subcard-num">Step {i + 1}</p>
                <Field label="Title">
                  <TextInput value={step.title} onChange={(v) => {
                    const process = [...d.process]; process[i] = { ...process[i], title: v }
                    setDraft({ ...d, process })
                  }} />
                </Field>
                <Field label="Description">
                  <TextArea rows={2} value={step.desc} onChange={(v) => {
                    const process = [...d.process]; process[i] = { ...process[i], desc: v }
                    setDraft({ ...d, process })
                  }} />
                </Field>
              </div>
            ))}
          </div>
        </Section>

        <Section title="Contact & footer" icon={I.mail} color="#8E8E93">
          <div className="dz-grid-2">
            <Field label="Title line 1">
              <TextInput value={d.contact.titleLine1} onChange={(v) => setDraft({ ...d, contact: { ...d.contact, titleLine1: v } })} />
            </Field>
            <Field label="Title line 2">
              <TextInput value={d.contact.titleLine2} onChange={(v) => setDraft({ ...d, contact: { ...d.contact, titleLine2: v } })} />
            </Field>
          </div>
          <div className="dz-grid-2">
            <Field label="Eyebrow">
              <TextInput value={d.contact.eyebrow} onChange={(v) => setDraft({ ...d, contact: { ...d.contact, eyebrow: v } })} />
            </Field>
            <Field label="Form eyebrow">
              <TextInput value={d.contact.formEyebrow} onChange={(v) => setDraft({ ...d, contact: { ...d.contact, formEyebrow: v } })} />
            </Field>
          </div>
          <div className="dz-grid-2">
            <Field label="Email">
              <TextInput value={d.contact.email} onChange={(v) => setDraft({ ...d, contact: { ...d.contact, email: v } })} />
            </Field>
            <Field label="Website">
              <TextInput value={d.contact.website} onChange={(v) => setDraft({ ...d, contact: { ...d.contact, website: v } })} />
            </Field>
          </div>
          <div className="dz-grid-2">
            <Field label="Studio location">
              <TextInput value={d.contact.studio} onChange={(v) => setDraft({ ...d, contact: { ...d.contact, studio: v } })} />
            </Field>
            <Field label="Mailto subject">
              <TextInput value={d.contact.mailtoSubject} onChange={(v) => setDraft({ ...d, contact: { ...d.contact, mailtoSubject: v } })} />
            </Field>
          </div>
          <div className="dz-grid-2">
            <Field label="Instagram URL">
              <TextInput value={d.contact.instagramUrl} onChange={(v) => setDraft({ ...d, contact: { ...d.contact, instagramUrl: v } })} />
            </Field>
            <Field label="Instagram handle">
              <TextInput value={d.contact.instagramHandle} onChange={(v) => setDraft({ ...d, contact: { ...d.contact, instagramHandle: v } })} />
            </Field>
          </div>
          <div className="dz-divider" />
          <div className="dz-grid-2">
            <Field label="Footer name">
              <TextInput value={d.footer.name} onChange={(v) => setDraft({ ...d, footer: { ...d.footer, name: v } })} />
            </Field>
            <Field label="Footer tagline">
              <TextInput value={d.footer.tag} onChange={(v) => setDraft({ ...d, footer: { ...d.footer, tag: v } })} />
            </Field>
          </div>
          <Field label="Footer site URL">
            <TextInput value={d.footer.externalSiteUrl} onChange={(v) => setDraft({ ...d, footer: { ...d.footer, externalSiteUrl: v } })} />
          </Field>
          <Field label="Copyright line (use {year})">
            <TextInput value={d.footer.copyLine} onChange={(v) => setDraft({ ...d, footer: { ...d.footer, copyLine: v } })} />
          </Field>
        </Section>

      </div>

      <SaveBar msg={msg} busy={saving} disabled={!token} label="Save changes" onSave={() => void onSave()} />
    </>
  )
}
