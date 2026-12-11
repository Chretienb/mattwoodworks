import { useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { fetchEstimates, patchEstimate, type EstimatePatch, type EstimateRow, type LeadStatus } from '../api/estimates'
import { Avatar, PageHead, Pill, Segmented } from '../admin/ui'
import { I } from '../admin/icons'
import { STATUS, fmtDate, fullName, statusOf, timeAgo } from '../admin/lead'

function fmtTime(iso?: string | null) {
  return iso ? new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : ''
}

export function AdminLeadsPage() {
  const { token } = useAuth()
  const [rows, setRows] = useState<EstimateRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [params] = useSearchParams()
  const [search, setSearch] = useState(() => params.get('q') ?? '')
  const [statusFilter, setStatusFilter] = useState<LeadStatus | 'all'>('all')
  const [selected, setSelected] = useState<EstimateRow | null>(null)

  const [draft, setDraft] = useState<EstimatePatch>({})
  const [saving, setSaving] = useState(false)
  const [saveMsg, setSaveMsg] = useState<{ text: string; ok: boolean } | null>(null)
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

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
    })
    setSaveMsg(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected?.id])

  // Esc closes the open request
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setSelected(null) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const filtered = useMemo(() => {
    const q = search.toLowerCase()
    return rows.filter((r) => {
      if (statusFilter !== 'all' && (r.status ?? 'new') !== statusFilter) return false
      if (!q) return true
      return [r.first_name, r.last_name, r.email, r.phone, r.project_type, r.message].some((v) => v?.toLowerCase().includes(q))
    })
  }, [rows, search, statusFilter])

  async function handleSave() {
    if (!selected?.id || !token) return
    setSaving(true); setSaveMsg(null)
    try {
      await patchEstimate(token, selected.id, draft)
      setRows((prev) => prev.map((r) => (r.id === selected.id ? { ...r, ...draft } : r)))
      setSelected((prev) => (prev ? { ...prev, ...draft } : null))
      setSaveMsg({ text: 'Saved', ok: true })
    } catch (e) {
      setSaveMsg({ text: e instanceof Error ? e.message : 'Couldn’t save. Try again.', ok: false })
    } finally {
      setSaving(false)
      if (saveTimer.current) clearTimeout(saveTimer.current)
      saveTimer.current = setTimeout(() => setSaveMsg(null), 3000)
    }
  }

  const pd = (u: Partial<EstimatePatch>) => setDraft((d) => ({ ...d, ...u }))
  const today = new Date().toISOString().slice(0, 10)
  const count = (s: LeadStatus) => rows.filter((r) => (r.status ?? 'new') === s).length

  return (
    <>
      <PageHead sub={loading ? 'Loading…' : `${rows.length} ${rows.length === 1 ? 'request' : 'requests'}`} />

      <div className="dz-toolbar">
        <div className="dz-search">
          {I.search}
          <input className="dz-input" placeholder="Search" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Search estimates" />
          {search && <button type="button" className="dz-iconbtn dz-search-clear" onClick={() => setSearch('')} aria-label="Clear search">{I.x}</button>}
        </div>
        <Segmented<LeadStatus | 'all'>
          value={statusFilter}
          onChange={setStatusFilter}
          options={[
            { value: 'all', label: 'All' },
            ...STATUS.map((s) => ({ value: s.value, label: <>{s.label}<span className="dz-seg-count">{count(s.value)}</span></> })),
          ]}
        />
      </div>

      <div className={`dz-panes${selected ? ' has-detail' : ''}`}>
        <div className="dz-card dz-list">
          {error ? <p className="dz-empty" style={{ color: 'var(--error)' }}>{error}</p>
            : loading ? <p className="dz-empty">Loading…</p>
            : filtered.length === 0 ? <p className="dz-empty">{search || statusFilter !== 'all' ? 'No matches.' : 'No estimate requests yet.'}</p>
            : filtered.map((row, i) => {
              const on = selected?.id === row.id
              const due = row.follow_up_at && row.follow_up_at <= today
              return (
                <button key={row.id ?? i} type="button" className={`dz-row${on ? ' is-on' : ''}`} onClick={() => setSelected(on ? null : row)}>
                  <Avatar name={row.first_name ?? row.email} color={statusOf(row.status).color} size={40} />
                  <div className="dz-row-body">
                    <p className="dz-row-title">{fullName(row)}</p>
                    <p className="dz-row-sub">
                      {row.project_type ?? 'General'}
                      {row.follow_up_at ? <span style={{ color: due ? 'var(--error)' : '#FF9F0A' }}> · Follow up {row.follow_up_at}</span> : null}
                    </p>
                  </div>
                  <div className="dz-row-end">
                    <Pill status={row.status} />
                    <span className="dz-row-time">{timeAgo(row.created_at)}</span>
                  </div>
                </button>
              )
            })}
        </div>

        {selected && (
          <aside className="dz-card dz-detail" aria-label={`Estimate from ${fullName(selected)}`}>
            <div className="dz-detail-head">
              <button type="button" className="dz-iconbtn dz-detail-close" onClick={() => setSelected(null)} aria-label="Close">{I.x}</button>
              <Avatar name={selected.first_name ?? selected.email} color={statusOf(draft.status).color} size={72} />
              <h2 className="dz-detail-name">{fullName(selected)}</h2>
              <span className="dz-muted" style={{ fontSize: 15 }}>{selected.email}</span>
              <div className="dz-actions">
                <a href={`mailto:${selected.email}`} className="dz-btn dz-btn--main">{I.mail} Email</a>
                {selected.phone && <a href={`tel:${selected.phone}`} className="dz-btn dz-btn--grey">{I.phone} Call</a>}
              </div>
            </div>

            <div className="dz-detail-block">
              <dl style={{ margin: 0 }}>
                <div className="dz-kv"><dt>Project</dt><dd>{selected.project_type ?? 'General'}</dd></div>
                <div className="dz-kv"><dt>Received</dt><dd>{fmtDate(selected.created_at)} · {fmtTime(selected.created_at)}</dd></div>
                {selected.phone && <div className="dz-kv"><dt>Phone</dt><dd>{selected.phone}</dd></div>}
                <div className="dz-kv"><dt>Source</dt><dd style={{ textTransform: 'capitalize' }}>{selected.source ?? 'website'}</dd></div>
              </dl>
              {selected.message && <p className="dz-message">{selected.message}</p>}
            </div>

            <div className="dz-detail-block">
              <p className="dz-block-title">Status</p>
              <div className="dz-form-row">
                <Segmented<LeadStatus | undefined> value={draft.status} onChange={(v) => pd({ status: v })}
                  options={STATUS.map((s) => ({ value: s.value, label: s.label }))} />
              </div>

              <p className="dz-block-title">Quote</p>
              <div className="dz-form-row">
                <div className="dz-two">
                  <div className="dz-prefix">
                    <span>$</span>
                    <input className="dz-input" type="number" min="0" step="0.01" placeholder="Amount" aria-label="Quote amount"
                      value={draft.quote_amount ?? ''}
                      onChange={(e) => pd({ quote_amount: e.target.value ? parseFloat(e.target.value) : undefined })} />
                  </div>
                  <input className="dz-input" type="date" aria-label="Quote sent on"
                    value={draft.quote_sent_at?.slice(0, 10) ?? ''}
                    onChange={(e) => pd({ quote_sent_at: e.target.value || undefined })} />
                </div>
                <Segmented<boolean | undefined> value={draft.quote_accepted ?? undefined} onChange={(v) => pd({ quote_accepted: v })}
                  options={[{ value: undefined, label: 'Pending' }, { value: true, label: 'Accepted' }, { value: false, label: 'Declined' }]} />
              </div>

              <p className="dz-block-title">Follow up</p>
              <div className="dz-form-row">
                <input className="dz-input" type="date" aria-label="Follow-up date"
                  value={draft.follow_up_at ?? ''} onChange={(e) => pd({ follow_up_at: e.target.value || undefined })} />
              </div>

              <p className="dz-block-title">Notes</p>
              <div className="dz-form-row">
                <textarea className="dz-textarea" rows={3} placeholder="Called back, waiting on floor plan…"
                  value={draft.notes ?? ''} onChange={(e) => pd({ notes: e.target.value })} />
              </div>

              <div className="dz-detail-save">
                <button type="button" className="dz-btn dz-btn--main" onClick={handleSave} disabled={saving}>{saving ? 'Saving…' : 'Save'}</button>
                {saveMsg && <span className={saveMsg.ok ? 'dz-ok' : 'dz-err'} role="status">{saveMsg.text}</span>}
              </div>
            </div>
          </aside>
        )}
      </div>
    </>
  )
}
