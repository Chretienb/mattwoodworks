import { useEffect, useRef, useState } from 'react'
import { saveSiteContent, uploadSiteImage } from '../api/siteContentApi'
import { useAuth } from '../context/AuthContext'
import { useSiteContent } from '../context/SiteContentContext'
import { readFileAsBase64 } from '../lib/fileBase64'
import type { PortfolioItem } from '../types/siteContent'
import { PageHead, SaveBar, Sk } from '../admin/ui'
import { I } from '../admin/icons'

export function AdminPortfolioPage() {
  const { token } = useAuth()
  const { content, reload, loading } = useSiteContent()
  const [items, setItems] = useState<PortfolioItem[]>([])
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState<number | null>(null)
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null)
  const fileRefs = useRef<(HTMLInputElement | null)[]>([])

  useEffect(() => {
    if (!loading) setItems(structuredClone(content.portfolio))
  }, [content.portfolio, loading])

  async function onUploadForIndex(i: number, file: File) {
    if (!token) { setMsg({ text: 'Sign in again to upload.', ok: false }); return }
    setUploading(i); setMsg(null)
    try {
      const b64 = await readFileAsBase64(file)
      const url = await uploadSiteImage(token, file.name, b64)
      setItems((prev) => {
        const next = [...prev]; next[i] = { ...next[i], src: url }; return next
      })
      setMsg({ text: 'Image uploaded.', ok: true })
    } catch (e) {
      setMsg({ text: e instanceof Error ? e.message : 'Upload failed.', ok: false })
    } finally { setUploading(null) }
  }

  function move(i: number, dir: -1 | 1) {
    const j = i + dir
    if (j < 0 || j >= items.length) return
    setItems((prev) => {
      const next = [...prev];[next[i], next[j]] = [next[j], next[i]]; return next
    })
  }

  function addRow() {
    setItems((prev) => [...prev, { src: '', alt: 'New portfolio image', captionLabel: '', captionSub: '' }])
  }

  function removeRow(i: number) {
    setItems((prev) => prev.filter((_, idx) => idx !== i))
  }

  async function onSave() {
    if (!token) return
    setSaving(true); setMsg(null)
    try {
      await saveSiteContent(token, { ...content, portfolio: items })
      setMsg({ text: 'Portfolio saved.', ok: true })
      await reload()
    } catch (e) {
      setMsg({ text: e instanceof Error ? e.message : 'Save failed.', ok: false })
    } finally { setSaving(false) }
  }

  if (loading && items.length === 0) {
    return (
      <div className="dz-port" role="status" aria-label="Loading portfolio">
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="dz-port-card"><Sk h={220} r={0} /><div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}><Sk w="60%" h={12} /><Sk h={38} /></div></div>
        ))}
      </div>
    )
  }

  return (
    <>
      <PageHead sub={`${items.length} photos · the first 3 are the large cards on the home page, the rest sit on the shelf.`} action={<button type="button" className="dz-btn dz-btn--main" onClick={addRow}>{I.plus} Add photo</button>} />

      <div className="dz-port">
        {items.map((row, i) => (
          <div key={`${row.src}-${i}`} className="dz-port-card">
            <div className="dz-img-box">
              {row.src ? <img src={row.src} alt={row.alt} /> : <div className="dz-img-empty">{I.photo}</div>}
              <span className="dz-port-badge">{i + 1} · {i < 3 ? 'Large card' : 'Shelf'}</span>
              <div className="dz-port-tools">
              <button type="button" className="dz-iconbtn" onClick={() => move(i, -1)} disabled={i === 0} title="Move earlier" aria-label="Move earlier">{I.up}</button>
              <button type="button" className="dz-iconbtn" onClick={() => move(i, 1)} disabled={i === items.length - 1} title="Move later" aria-label="Move later">{I.down}</button>
              <button type="button" className="dz-iconbtn dz-iconbtn--danger" onClick={() => removeRow(i)} title="Remove" aria-label="Remove photo">{I.trash}</button>
            </div>
              <label className="dz-img-replace">
                {uploading === i ? 'Uploading…' : <>{I.upload} {row.src ? 'Replace' : 'Upload'}</>}
                <input
                  ref={(el) => { fileRefs.current[i] = el }}
                  type="file" accept="image/*" className="dz-file"
                  onChange={(e) => {
                    const f = e.target.files?.[0]
                    if (f) void onUploadForIndex(i, f)
                    e.target.value = ''
                  }}
                />
              </label>
            </div>


            <div className="dz-port-fields">
              <label className="dz-field">
                <span className="dz-label">Alt text</span>
                <input className="dz-input" value={row.alt} onChange={(e) => {
                  const next = [...items]; next[i] = { ...next[i], alt: e.target.value }; setItems(next)
                }} />
              </label>
              {(
                <div className="dz-grid-2">
                  <label className="dz-field">
                    <span className="dz-label">Caption</span>
                    <input className="dz-input" placeholder="Label" value={row.captionLabel ?? ''} onChange={(e) => {
                      const next = [...items]; next[i] = { ...next[i], captionLabel: e.target.value || undefined }; setItems(next)
                    }} />
                  </label>
                  <label className="dz-field">
                    <span className="dz-label">Sub-caption</span>
                    <input className="dz-input" placeholder="Subtitle" value={row.captionSub ?? ''} onChange={(e) => {
                      const next = [...items]; next[i] = { ...next[i], captionSub: e.target.value || undefined }; setItems(next)
                    }} />
                  </label>
                </div>
              )}
            </div>
          </div>
        ))}

        <button type="button" className="dz-port-add" onClick={addRow} aria-label="Add a photo">
          <span className="dz-plus">{I.plus}</span>
        </button>
      </div>

      <SaveBar msg={msg} busy={saving} disabled={!token} label="Save portfolio" onSave={() => void onSave()} />
    </>
  )
}
