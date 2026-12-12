// Calendar: booked consultations and follow-up dates, as a month grid and an "Up next" list.
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { fetchEstimates, type EstimateRow } from '../api/estimates'
import { I } from '../admin/icons'
import { fullName, isLikelySpam } from '../admin/lead'
import { PageHead, Sk, SourceIcon } from '../admin/ui'
import { useAuth } from '../context/AuthContext'

type Ev = { row: EstimateRow; kind: 'consult' | 'follow'; day: string; time?: string }

const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

function eventsOf(rows: EstimateRow[]): Ev[] {
  const out: Ev[] = []
  for (const row of rows) {
    if (isLikelySpam(row)) continue
    if (row.consult_at) {
      const d = new Date(row.consult_at)
      if (!isNaN(d.getTime())) out.push({ row, kind: 'consult', day: ymd(d), time: d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) })
    }
    const done = row.status === 'won' || row.status === 'lost'
    if (row.follow_up_at && !done) out.push({ row, kind: 'follow', day: row.follow_up_at.slice(0, 10) })
  }
  return out.sort((a, b) => (a.day + (a.time ?? '')).localeCompare(b.day + (b.time ?? '')))
}

export function AdminCalendarPage() {
  const { token } = useAuth()
  const navigate = useNavigate()
  const [rows, setRows] = useState<EstimateRow[]>([])
  const [loaded, setLoaded] = useState(false)
  const [month, setMonth] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1) })
  const [picked, setPicked] = useState<string | null>(null)
  const today = ymd(new Date())

  useEffect(() => {
    if (!token) return
    fetchEstimates(token).then(setRows).catch(() => null).finally(() => setLoaded(true))
  }, [token])

  const events = useMemo(() => eventsOf(rows), [rows])
  const byDay = useMemo(() => {
    const m = new Map<string, Ev[]>()
    for (const e of events) m.set(e.day, [...(m.get(e.day) ?? []), e])
    return m
  }, [events])

  // 6-week grid starting on the Sunday before the 1st
  const cells = useMemo(() => {
    const start = new Date(month); start.setDate(1 - start.getDay())
    const all = Array.from({ length: 42 }, (_, i) => { const d = new Date(start); d.setDate(start.getDate() + i); return d })
    // drop a last week that is entirely next month
    return all[35].getMonth() !== month.getMonth() ? all.slice(0, 35) : all
  }, [month])

  const upcoming = events.filter((e) => e.day >= today).slice(0, 8)
  const overdue = events.filter((e) => e.kind === 'follow' && e.day < today)
  const list = picked ? (byDay.get(picked) ?? []) : upcoming
  const open = (row: EstimateRow) => row.id && navigate(`/admin/leads?open=${encodeURIComponent(row.id)}`)
  const label = (d: string) => new Date(d + 'T12:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
  const consultCount = events.filter((e) => e.kind === 'consult' && e.day >= today).length

  return (
    <>
      <PageHead sub={loaded ? `${consultCount} consultation${consultCount === 1 ? '' : 's'} coming up${overdue.length ? ` · ${overdue.length} overdue follow-up${overdue.length === 1 ? '' : 's'}` : ''}` : <Sk w={200} h={14} />} />

      <div className="cal">
        <section className="cal-month">
          <header className="cal-head">
            <h2>{month.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}</h2>
            <div className="cal-nav">
              <button type="button" onClick={() => { const d = new Date(); setMonth(new Date(d.getFullYear(), d.getMonth(), 1)); setPicked(null) }}>Today</button>
              <button type="button" className="cal-arrow" aria-label="Previous month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}>‹</button>
              <button type="button" className="cal-arrow" aria-label="Next month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}>›</button>
            </div>
          </header>
          <div className="cal-grid">
            {WEEK.map((w) => <span key={w} className="cal-wd">{w}</span>)}
            {cells.map((d) => {
              const key = ymd(d)
              const evs = byDay.get(key) ?? []
              const out = d.getMonth() !== month.getMonth()
              return (
                <button key={key} type="button" onClick={() => setPicked(picked === key ? null : key)}
                  className={`cal-day${out ? ' is-out' : ''}${key === today ? ' is-today' : ''}${picked === key ? ' is-picked' : ''}`}>
                  <span className="cal-num">{d.getDate()}</span>
                  <span className="cal-evs">
                    {evs.slice(0, 2).map((e, i) => (
                      <span key={i} className={`cal-ev is-${e.kind}`}>{e.time ? `${e.time.replace(':00', '').replace(' ', '').toLowerCase()} ` : ''}{e.row.first_name || fullName(e.row)}</span>
                    ))}
                    {evs.length > 2 && <span className="cal-more">+{evs.length - 2}</span>}
                  </span>
                  {evs.length > 0 && <span className="cal-dots" aria-hidden="true">{evs.slice(0, 3).map((e, i) => <i key={i} className={`is-${e.kind}`} />)}</span>}
                </button>
              )
            })}
          </div>
          <p className="cal-key"><span><i className="is-consult" /> Consultation</span><span><i className="is-follow" /> Follow-up</span></p>
        </section>

        <aside className="cal-side">
          <div className="cal-side-head">
            <h3>{picked ? label(picked) : 'Up next'}</h3>
            {picked && <button type="button" className="cal-clear" onClick={() => setPicked(null)}>Show upcoming</button>}
          </div>
          {!loaded ? <Sk w="100%" h={60} /> : list.length === 0 ? (
            <p className="cal-empty">{picked ? 'Nothing on this day.' : 'Nothing booked yet. Consultations the receptionist books show up here.'}</p>
          ) : list.map((e, i) => (
            <div key={i}>
            <button type="button" className="cal-item" onClick={() => open(e.row)}>
              <SourceIcon row={e.row} size={40} />
              <span className="cal-item-t">
                <span>{e.kind === 'consult' ? 'Consultation' : 'Follow up'} · {fullName(e.row)}</span>
                <small>{!picked && `${e.day === today ? 'Today' : label(e.day)}${e.time ? ', ' : ''}`}{e.time ?? (picked ? 'Any time' : '')}{e.row.project_type && e.row.project_type.length < 50 ? ` · ${e.row.project_type}` : ''}</small>
              </span>
              <span className={`cal-tag is-${e.kind}`}>{e.kind === 'consult' ? I.calendar : I.clock}</span>
            </button>
            {e.kind === 'consult' && (e.row.consult_link || e.row.phone) && (
              <div className="cal-item-links">
                {e.row.consult_link && <a href={e.row.consult_link} target="_blank" rel="noreferrer">{I.external} Join video</a>}
                {e.row.phone && <a href={`tel:${e.row.phone}`}>{I.phone} Call instead</a>}
              </div>
            )}
            </div>
          ))}
        </aside>
      </div>
    </>
  )
}
