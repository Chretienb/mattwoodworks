import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { deleteEstimate, fetchEstimates, patchEstimate, type EstimatePatch, type EstimateRow, type LeadStatus } from '../api/estimates'
import { PageHead, Pill, Segmented, Sk, SourceIcon, StepIcon } from '../admin/ui'
import { I } from '../admin/icons'
import { QuoteBuilder } from '../admin/QuoteBuilder'
import { parseQuote, totals } from '../admin/quote'
import { STATUS, fmtDate, fullName, hasLink, isLikelySpam, nextStep, money, prettyPhone, sourceLabel, spamReasons, timeAgo } from '../admin/lead'

function fmtTime(iso?: string | null) {
  return iso ? new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : ''
}

// '2026-12-14T17:00:00Z' → '2026-12-14T10:00' in the browser's time, for a datetime-local input
function toLocalInput(iso: string) {
  const d = new Date(iso)
  if (isNaN(d.getTime())) return ''
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`
}

// Turns the spam signs into one plain sentence
function spamSentence(reasons: string[], high: boolean) {
  const words = reasons.map((r) =>
    r === 'Random letters' ? 'random letters in the message'
    : r === 'Made-up name' ? 'a made-up name'
    : r === 'Dotted Gmail' ? 'a Gmail address stuffed with dots'
    : r === 'Has a link' ? 'a link'
    : r.startsWith('Fake area code') ? `a phone number with a fake area code (${r.slice(-3)})`
    : r.toLowerCase())
  const list = words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}` : words[0]
  return high
    ? `This looks like spam. It has ${list}. Don’t open any links or call back.`
    : `This message has ${list}. Don’t open it unless you know who sent it.`
}

export function AdminLeadsPage() {
  const { token } = useAuth()
  const [rows, setRows] = useState<EstimateRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [params, setParams] = useSearchParams()
  const [search, setSearch] = useState(() => params.get('q') ?? '')
  const [statusFilter, setStatusFilter] = useState<LeadStatus | 'all'>('all')
  const [selected, setSelected] = useState<EstimateRow | null>(null)
  const [spamOnly, setSpamOnly] = useState(false)
  const [building, setBuilding] = useState(false)

  const [draft, setDraft] = useState<EstimatePatch>({})
  const [saving, setSaving] = useState(false)
  const [saveMsg, setSaveMsg] = useState<{ text: string; ok: boolean } | null>(null)
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    if (!token) return
    setLoading(true)
    fetchEstimates(token)
      .then(setRows)
      .catch((e) => setError(e instanceof Error ? e.message : 'Couldn’t load estimates.'))
      .finally(() => setLoading(false))
  }, [token])

  useEffect(() => {
    if (!selected) { setDraft({}); return }
    setDraft({
      status: selected.status ?? 'new',
      notes: selected.notes ?? '',
      quote_amount: selected.quote_amount ?? undefined,
      quote_sent_at: selected.quote_sent_at ?? undefined,
      quote_accepted: selected.quote_accepted ?? undefined,
      follow_up_at: selected.follow_up_at ?? undefined,
      quote_items: selected.quote_items ?? undefined,
      consult_at: selected.consult_at ?? undefined,
      consult_link: selected.consult_link ?? undefined,
    })
    setSaveMsg(null)
    setConfirmDelete(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected?.id])

  // Opened from the dashboard (?open=id): show that request in the side panel, over the full list
  useEffect(() => {
    const id = params.get('open')
    if (!id || loading) return
    const row = rows.find((r) => r.id === id)
    if (row) setSelected(row)
    setParams((p) => { p.delete('open'); return p }, { replace: true })
  }, [params, rows, loading, setParams])

  // Esc closes the open request
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setSelected(null) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const filtered = useMemo(() => {
    const q = search.toLowerCase()
    return rows.filter((r) => {
      if (spamOnly && !isLikelySpam(r)) return false
      if (statusFilter !== 'all' && (r.status ?? 'new') !== statusFilter) return false
      if (!q) return true
      return [r.first_name, r.last_name, r.email, r.phone, r.project_type, r.message].some((v) => v?.toLowerCase().includes(q))
    })
  }, [rows, search, statusFilter, spamOnly])

  async function handleSave() {
    if (!selected?.id || !token) return
    setSaving(true); setSaveMsg(null)
    try {
      const res = await patchEstimate(token, selected.id, draft)
      setRows((prev) => prev.map((r) => (r.id === selected.id ? { ...r, ...draft } : r)))
      setSelected((prev) => (prev ? { ...prev, ...draft } : null))
      setSaveMsg(res.quote_items_saved === false
        ? { text: 'Saved, but the quote breakdown needs one database update (see Settings)', ok: false }
        : { text: 'Saved', ok: true })
    } catch (e) {
      setSaveMsg({ text: e instanceof Error ? e.message : 'Couldn’t save. Try again.', ok: false })
    } finally {
      setSaving(false)
      if (saveTimer.current) clearTimeout(saveTimer.current)
      saveTimer.current = setTimeout(() => setSaveMsg(null), 3000)
    }
  }

  async function handleDelete() {
    if (!selected?.id || !token) return
    setDeleting(true)
    try {
      await deleteEstimate(token, selected.id)
      setRows((prev) => prev.filter((r) => r.id !== selected.id))
      setSelected(null)
    } catch (e) {
      setSaveMsg({ text: e instanceof Error ? e.message : 'Couldn’t delete. Try again.', ok: false })
    } finally {
      setDeleting(false); setConfirmDelete(false)
    }
  }

  const pd = (u: Partial<EstimatePatch>) => setDraft((d) => ({ ...d, ...u }))
  const count = (s: LeadStatus) => rows.filter((r) => (r.status ?? 'new') === s).length
  const spamCount = rows.filter(isLikelySpam).length
  const selSpam = selected ? spamReasons(selected) : []
  const selRisk = selected ? (isLikelySpam(selected) ? 'high' : hasLink(selected) || selSpam.length ? 'check' : null) : null

  return (
    <>
      <PageHead sub={loading ? <Sk w={90} h={14} /> : `${rows.length} ${rows.length === 1 ? 'request' : 'requests'} · ${count('new')} new`} />

      <div className="dz-toolbar">
        <div className="dz-search">
          {I.search}
          <input className="dz-input" placeholder="Search name, phone, email or project" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search estimates" />
          {search && <button type="button" className="dz-iconbtn dz-search-clear" onClick={() => setSearch('')} aria-label="Clear search">{I.x}</button>}
        </div>
        <div className="dz-chips" role="tablist" aria-label="Filter by status">
          {([{ value: 'all', label: 'All', n: rows.length }, ...STATUS.map((st) => ({ value: st.value, label: st.label, n: count(st.value) }))] as { value: LeadStatus | 'all'; label: string; n: number }[]).map((c) => (
            <button key={c.value} type="button" role="tab" aria-selected={statusFilter === c.value}
              className={`dz-chip${statusFilter === c.value ? ' is-on' : ''}`} onClick={() => setStatusFilter(c.value)}>
              {c.label}<span className="dz-chip-n">{c.n}</span>
            </button>
          ))}
        </div>
      </div>

      {!loading && (spamCount > 0 || spamOnly) && (
        <div className="dz-warnbar is-high dz-warnbar--list" role="status">
          <span className="dz-warnbar-ic" aria-hidden="true">{I.shield}</span>
          <p>{spamOnly ? spamCount === 1 ? 'Showing the one that looks like spam.' : `Showing the ${spamCount} that look like spam.` : `${spamCount} of these ${spamCount === 1 ? 'looks' : 'look'} like spam.`}</p>
          <button type="button" className="dz-warnbar-btn" onClick={() => setSpamOnly((v) => !v)}>{spamOnly ? 'Show all' : 'Review'}</button>
        </div>
      )}

      <div className="dz-card dz-et">
        <div className="dz-et-head" aria-hidden="true">
          <span>Client</span><span>Project</span><span>Status</span><span className="num">Quote</span><span>Next step</span><span className="num">Received</span>
        </div>
        {error ? <p className="dz-empty" style={{ color: 'var(--error)' }}>{error}</p>
          : loading ? (
            <div role="status" aria-label="Loading">
              {Array.from({ length: 7 }, (_, i) => (
                <div key={i} className="dz-et-row is-sk">
                  <span className="dz-et-client"><Sk w={36} h={36} r={18} /><span style={{ display: 'flex', flexDirection: 'column', gap: 7, flex: 1 }}><Sk w="70%" h={12} /><Sk w="45%" h={10} /></span></span>
                  <Sk w="70%" h={12} /><Sk w={70} h={22} r={4} /><Sk w={60} h={12} /><Sk w={60} h={12} /><Sk w={40} h={12} />
                </div>
              ))}
            </div>
          )
          : filtered.length === 0 ? <p className="dz-empty">{search || statusFilter !== 'all' ? 'No matches.' : 'No estimate requests yet.'}</p>
          : filtered.map((row, i) => {
            const on = selected?.id === row.id
            const amount = Number(row.quote_amount) || 0
            return (
              <button key={row.id ?? i} type="button" className={`dz-et-row${on ? ' is-on' : ''}`} onClick={() => setSelected(on ? null : row)}>
                <span className="dz-et-client">
                  <SourceIcon row={row} />
                  <span className="dz-et-who">
                    <span className="dz-et-name">{fullName(row)}</span>
                    <span className="dz-et-contact">{row.source === 'voice' ? 'Receptionist · ' : ''}{prettyPhone(row.phone) || row.email}</span>
                  </span>
                </span>
                <span className="dz-et-project">{row.project_type ?? 'General'}</span>
                <span><Pill status={row.status} /></span>
                <span className="num dz-et-amount">{amount ? money(amount) : <span className="dz-muted">—</span>}</span>
                <span className="dz-et-next">{(() => {
                  const n = nextStep(row)
                  if (!n) return <span className="dz-muted">{row.status === 'won' ? 'Job won' : '—'}</span>
                  return <><StepIcon tone={n.tone} /><span><span className="dz-et-next-verb">{n.verb.replace(/ (to|with|on)$/, '')}</span><span className={`dz-et-next-when is-${n.tone}`}>{n.when}</span></span></>
                })()}</span>
                <span className="num dz-muted">{timeAgo(row.created_at)}</span>
              </button>
            )
          })}
      </div>

      {selected && (
        <>
          <div className="dz-drawer-backdrop" onClick={() => setSelected(null)} aria-hidden="true" />
          <aside className="dz-drawer dz-drawer--page" role="dialog" aria-label={`Estimate from ${fullName(selected)}`}>
            <header className="dz-drawer-head rq-bar">
              <button type="button" className="dz-page-back" onClick={() => setSelected(null)}><span aria-hidden="true">‹</span> Estimates</button>
              {selRisk !== 'high' && (
                <div className="rq-contact">
                  {selected.phone && <a href={`tel:${selected.phone}`} className="rq-cbtn">{I.phone}<span>Call</span></a>}
                  {selected.phone && <a href={`sms:${selected.phone}`} className="rq-cbtn">{I.chat ?? I.mail}<span>Text</span></a>}
                  {selected.email && <a href={`mailto:${selected.email}`} className="rq-cbtn">{I.mail}<span>Email</span></a>}
                </div>
              )}
            </header>

            <div className="dz-drawer-body rq">
              <section className="rq-hero">
                <SourceIcon row={selected} size={60} />
                <div className="rq-hero-t">
                  <h2 className="rq-name">{fullName(selected)}</h2>
                  <p className="rq-sub">{selected.project_type?.trim() && selected.project_type.trim().length <= 60 ? selected.project_type.trim() : 'General'} · {sourceLabel(selected.source)} · {fmtDate(selected.created_at)}</p>
                </div>
                <div className="rq-hero-tags">
                  <Pill status={draft.status} />
                  {(() => {
                    const n = nextStep({ ...selected, ...draft } as EstimateRow)
                    return n ? <span className={`rq-next is-${n.tone}`}><StepIcon tone={n.tone} />{n.verb.replace(/ (to|with|on)$/, '')} · {n.when}</span> : null
                  })()}
                </div>
              </section>

              {selRisk && (
                <div className={`dz-warnbar rq-span${selRisk === 'high' ? ' is-high' : ''}`} role="note">
                  <span className="dz-warnbar-ic" aria-hidden="true">{I.shield}</span>
                  <p>{spamSentence(selSpam, selRisk === 'high')}</p>
                  {selRisk === 'high' && (confirmDelete
                    ? <span className="dz-warnbar-confirm">
                        <button type="button" className="dz-warnbar-btn is-del" onClick={() => void handleDelete()} disabled={deleting}>{deleting ? 'Deleting…' : 'Delete for good'}</button>
                        <button type="button" className="dz-warnbar-btn" onClick={() => setConfirmDelete(false)}>Keep</button>
                      </span>
                    : <button type="button" className="dz-warnbar-btn is-del" onClick={() => setConfirmDelete(true)}>Delete</button>)}
                </div>
              )}

              <div className="rq-col">
                <section className="rq-card">
                  <h3 className="rq-label">Their message</h3>
                  {(() => {
                    const msg = selected.message?.trim() || (selected.project_type && selected.project_type.trim().length > 60 ? selected.project_type.trim() : '')
                    return msg ? <p className="rq-msg">{msg}</p> : <p className="rq-msg is-empty">No message left.</p>
                  })()}
                  <dl className="rq-facts">
                    {selected.phone && <div><dt>{I.phone}</dt><dd>{selRisk === 'high' ? <span className="dz-sec-inert">{prettyPhone(selected.phone)}</span> : <a href={`tel:${selected.phone}`}>{prettyPhone(selected.phone)}</a>}</dd></div>}
                    {selected.email && <div><dt>{I.mail}</dt><dd>{selRisk === 'high' ? <span className="dz-sec-inert">{selected.email}</span> : <a href={`mailto:${selected.email}`}>{selected.email}</a>}</dd></div>}
                    <div><dt>{I.clock}</dt><dd>{fmtDate(selected.created_at)} · {fmtTime(selected.created_at)}</dd></div>
                  </dl>
                </section>

                <section className="rq-card">
                  <h3 className="rq-label">Quote</h3>
                  {(() => {
                    const qi = parseQuote(draft.quote_items)
                    const t = qi ? totals(qi) : null
                    return (
                      <button type="button" className={`dz-qb-open${qi ? ' has-quote' : ''}`} onClick={() => setBuilding(true)}>
                        <span className="dz-qb-open-ic" aria-hidden="true">{I.dollar}</span>
                        <span className="dz-qb-open-t">
                          <span>{qi ? 'Quote breakdown' : 'Build a quote'}</span>
                          <small>{qi && t ? `${qi.lines.length} items · ${qi.hours ? `${qi.hours} hrs · ` : ''}you keep ${money(t.keep)}` : 'Materials, shop time, delivery → one price'}</small>
                        </span>
                        <span className="dz-qb-open-go" aria-hidden="true">›</span>
                      </button>
                    )
                  })()}
                  <div className="dz-two">
                    <label className="dz-field"><span className="dz-label">Amount</span>
                      <span className="dz-prefix"><span>$</span>
                        <input className="dz-input" type="number" min="0" step="0.01" placeholder="0"
                          value={draft.quote_amount ?? ''}
                          onChange={(e) => pd({ quote_amount: e.target.value ? parseFloat(e.target.value) : undefined })} />
                      </span>
                    </label>
                    <label className="dz-field"><span className="dz-label">Sent on</span>
                      <input className="dz-input" type="date" value={draft.quote_sent_at?.slice(0, 10) ?? ''}
                        onChange={(e) => pd({ quote_sent_at: e.target.value || undefined })} />
                    </label>
                  </div>
                  <div className="dz-field">
                    <span className="dz-label">Client’s answer</span>
                    <Segmented<boolean | undefined> value={draft.quote_accepted ?? undefined} onChange={(v) => pd({ quote_accepted: v })}
                      options={[{ value: undefined, label: 'No answer yet' }, { value: true, label: 'Accepted' }, { value: false, label: 'Declined' }]} />
                  </div>
                </section>
              </div>

              <div className="rq-col">
                <section className="rq-card">
                  <h3 className="rq-label">Stage</h3>
                  <div className="rq-stages" role="radiogroup" aria-label="Stage">
                    {STATUS.map((st, i) => {
                      const cur = draft.status ?? 'new'
                      const order = ['new', 'contacted', 'quoted', 'won']
                      const done = cur !== 'lost' && order.indexOf(st.value) < order.indexOf(cur) && st.value !== 'lost'
                      const on = cur === st.value
                      return (
                        <button key={st.value} type="button" role="radio" aria-checked={on}
                          className={`rq-stage${on ? ' is-on' : ''}${done ? ' is-done' : ''}${st.value === 'lost' ? ' is-lost' : ''}`}
                          style={{ ['--c' as string]: st.color }} onClick={() => pd({ status: st.value })}>
                          <span className="rq-stage-mark">{st.value === 'lost' ? (on ? I.x : <span className="rq-stage-n">✕</span>) : done || on ? I.checkMark : <span className="rq-stage-n">{i + 1}</span>}</span>
                          <span>{st.label}</span>
                        </button>
                      )
                    })}
                  </div>
                  {draft.status === 'won' && !Number(draft.quote_amount) && (
                    <p className="dz-won-hint">Add the job amount under Quote, so it counts toward money won.</p>
                  )}
                </section>

                <section className="rq-card">
                  <h3 className="rq-label">Meeting</h3>
                  {draft.consult_at && (() => {
                    const d = new Date(draft.consult_at)
                    const past = d.getTime() < Date.now() - 45 * 60_000
                    return (
                      <div className={`rq-meet${past ? ' is-past' : ''}`}>
                        <div className="rq-meet-when">
                          <span className="rq-meet-ic" aria-hidden="true">{I.calendar}</span>
                          <span>
                            <strong>{d.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}</strong>
                            <small>{d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })} · 30 min video call{past ? ' · done' : ''}</small>
                          </span>
                        </div>
                        <div className="rq-meet-actions">
                          {draft.consult_link
                            ? <a className="rq-meet-join" href={draft.consult_link} target="_blank" rel="noreferrer">{I.external} Join video call</a>
                            : <span className="rq-meet-nolink">Video link is in the booking email</span>}
                          {selected.phone && <a className="rq-meet-call" href={`tel:${selected.phone}`}>{I.phone} {prettyPhone(selected.phone)}</a>}
                        </div>
                        {selected.phone && <p className="rq-meet-tip">If the video doesn&rsquo;t connect, call them at {prettyPhone(selected.phone)}.</p>}
                      </div>
                    )
                  })()}
                  <label className="dz-field"><span className="dz-label">Date &amp; time</span>
                    <input className="dz-input" type="datetime-local" aria-label="Meeting date and time"
                      value={draft.consult_at ? toLocalInput(draft.consult_at) : ''}
                      onChange={(e) => pd({ consult_at: e.target.value ? new Date(e.target.value).toISOString() : null })} />
                  </label>
                  <label className="dz-field"><span className="dz-label">Video link</span>
                    <input className="dz-input" type="url" placeholder="https://app.cal.com/video/…" aria-label="Video link"
                      value={draft.consult_link ?? ''} onChange={(e) => pd({ consult_link: e.target.value.trim() || null })} />
                  </label>
                  <p className="rq-hint">{draft.consult_at ? 'Shows on your Calendar.' : 'The receptionist fills this in when it books. You can also add one yourself.'}</p>
                  <h3 className="rq-label" style={{ marginTop: 18 }}>Follow up</h3>
                  <input className="dz-input" type="date" aria-label="Follow-up date"
                    value={draft.follow_up_at ?? ''} onChange={(e) => pd({ follow_up_at: e.target.value || undefined })} />
                  <h3 className="rq-label" style={{ marginTop: 18 }}>Notes</h3>
                  <textarea className="dz-textarea" rows={5} placeholder="Called back, waiting on floor plan…"
                    value={draft.notes ?? ''} onChange={(e) => pd({ notes: e.target.value })} />
                </section>

                <div className="rq-delete">
                  {confirmDelete && selRisk !== 'high' ? (
                    <div className="dz-danger-confirm" role="alertdialog" aria-label="Delete this request">
                      <p>Delete this request from {fullName(selected)}? This can’t be undone.</p>
                      <div className="dz-danger-btns">
                        <button type="button" className="dz-btn dz-btn--grey" onClick={() => setConfirmDelete(false)} disabled={deleting}>Cancel</button>
                        <button type="button" className="dz-btn dz-btn--delete" onClick={() => void handleDelete()} disabled={deleting}>{deleting ? 'Deleting…' : 'Delete'}</button>
                      </div>
                    </div>
                  ) : (
                    <button type="button" className="dz-danger-link" onClick={() => setConfirmDelete(true)}>{I.trash} Delete request</button>
                  )}
                </div>
              </div>
            </div>

            {building && (
              <QuoteBuilder clientName={fullName(selected)} initial={parseQuote(draft.quote_items)} onClose={() => setBuilding(false)}
                onUse={(q, total) => { pd({ quote_items: q, quote_amount: total }); setBuilding(false) }} />
            )}

            <footer className="dz-drawer-foot">
              {saveMsg ? <span className={saveMsg.ok ? 'dz-ok' : 'dz-err'} role="status">{saveMsg.text}</span> : <span />}
              <div style={{ display: 'flex', gap: 10 }}>
                <button type="button" className="dz-btn dz-btn--main" onClick={handleSave} disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button>
              </div>
            </footer>
          </aside>
        </>
      )}
    </>
  )
}
