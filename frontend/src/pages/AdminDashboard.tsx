import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { fetchEstimates, patchEstimate, type EstimateRow, type LeadStatus } from '../api/estimates'
import { Avatar, PageHead, Segmented } from '../admin/ui'
import { I } from '../admin/icons'
import { STATUS, fullName, money, moneyShort, statusOf } from '../admin/lead'

const DAY = 24 * 60 * 60 * 1000
type Period = 'all' | '30'

/** Half-circle of rounded ticks filled up to `pct`, like a speedometer */
function Gauge({ pct }: { pct: number }) {
  const N = 26, cx = 150, cy = 150, r1 = 104, r2 = 136
  const on = Math.round((pct / 100) * N)
  return (
    <svg viewBox="0 0 300 170" role="img" aria-label={`Win rate ${pct}%`}>
      {Array.from({ length: N }, (_, i) => {
        const a = Math.PI - (i / (N - 1)) * Math.PI
        const x1 = cx + r1 * Math.cos(a), y1 = cy - r1 * Math.sin(a)
        const x2 = cx + r2 * Math.cos(a), y2 = cy - r2 * Math.sin(a)
        return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth="11" strokeLinecap="round"
          stroke={i < on ? '#ff9500' : '#e5e5ea'} />
      })}
      {[0, 25, 50, 75, 100].map((t) => {
        const a = Math.PI - (t / 100) * Math.PI
        return <text key={t} x={cx + 88 * Math.cos(a)} y={cy - 88 * Math.sin(a) + 4} textAnchor="middle" fontSize="11" fill="rgba(60,60,67,0.6)">{t}</text>
      })}
    </svg>
  )
}

export function AdminDashboard() {
  const { user, token } = useAuth()
  const navigate = useNavigate()
  const [all, setAll] = useState<EstimateRow[]>([])
  const [loaded, setLoaded] = useState(false)
  const [period, setPeriod] = useState<Period>('all')
  const [chartBy, setChartBy] = useState<'value' | 'count'>('value')
  const [now] = useState(() => Date.now())

  useEffect(() => {
    if (!token) return
    const load = () => fetchEstimates(token).then(setAll).catch(() => null).finally(() => setLoaded(true))
    load()
    window.addEventListener('focus', load)
    return () => window.removeEventListener('focus', load)
  }, [token])

  const leads = period === 'all' ? all : all.filter((l) => l.created_at && now - new Date(l.created_at).getTime() < 30 * DAY)
  const st = (l: EstimateRow) => (l.status ?? 'new') as LeadStatus
  const amt = (l: EstimateRow) => Number(l.quote_amount) || 0
  const byStage = STATUS.map((s) => {
    const rows = leads.filter((l) => st(l) === s.value)
    return { ...s, count: rows.length, sum: rows.reduce((t, l) => t + amt(l), 0) }
  })
  const stage = (v: LeadStatus) => byStage.find((b) => b.value === v)!

  const quoted = leads.filter((l) => amt(l) > 0)
  const quotedValue = quoted.reduce((t, l) => t + amt(l), 0)
  const open = leads.filter((l) => !['won', 'lost'].includes(st(l)))
  const openValue = open.reduce((t, l) => t + amt(l), 0)
  const won = stage('won'), lost = stage('lost')
  const winRate = won.count + lost.count ? Math.round((won.count / (won.count + lost.count)) * 100) : 0

  const today = new Date(now).toISOString().slice(0, 10)
  const tomorrow = new Date(now + DAY).toISOString().slice(0, 10)
  const followUps = all
    .filter((l) => l.follow_up_at && l.follow_up_at <= new Date(now + 7 * DAY).toISOString().slice(0, 10) && !['won', 'lost'].includes(st(l)))
    .sort((a, b) => (a.follow_up_at! < b.follow_up_at! ? -1 : 1))
  const dueNow = followUps.filter((l) => l.follow_up_at! <= today)
  const overdue = followUps.filter((l) => l.follow_up_at! < today)
  const newOnes = all.filter((l) => st(l) === 'new').length

  const top = [...leads]
    .filter((l) => !['lost'].includes(st(l)))
    .sort((a, b) => amt(b) - amt(a) || (b.created_at ?? '').localeCompare(a.created_at ?? ''))
    .slice(0, 5)

  // Done: clears the follow-up date (the request stays as it is)
  async function markDone(row: EstimateRow) {
    if (!token || !row.id) return
    setAll((prev) => prev.map((r) => (r.id === row.id ? { ...r, follow_up_at: null } : r)))
    try { await patchEstimate(token, row.id, { follow_up_at: null }) }
    catch { setAll((prev) => prev.map((r) => (r.id === row.id ? { ...r, follow_up_at: row.follow_up_at } : r))) }
  }

  const hour = new Date(now).getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
  const name = user?.email?.split('@')[0] ?? 'there'
  const summary = [
    dueNow.length ? `${dueNow.length} follow-up${dueNow.length === 1 ? '' : 's'} due` : null,
    newOnes ? `${newOnes} new request${newOnes === 1 ? '' : 's'} to answer` : null,
  ].filter(Boolean).join(' and ')

  const chartMax = Math.max(...byStage.map((b) => (chartBy === 'value' ? b.sum : b.count)), 1)
  const niceMax = chartBy === 'value' ? Math.ceil(chartMax / 4 / 500) * 500 * 4 || 4 : Math.max(4, Math.ceil(chartMax / 4) * 4)
  const dash = (n: number | string) => (loaded ? n : '–')

  return (
    <div className="dz-fit">
      <PageHead
        title={`${greeting}, ${name}`}
        sub={loaded ? (summary ? `You have ${summary}.` : 'You’re all caught up.') : 'Loading…'}
        action={<Segmented<Period> value={period} onChange={setPeriod} options={[{ value: 'all', label: 'All time' }, { value: '30', label: 'Last 30 days' }]} />}
      />

      <div className="dz-stats">
        <div className="dz-card dz-stat">
          <p className="dz-stat-label">Quoted value</p>
          <span className="dz-stat-icon">{I.dollar}</span>
          <p className="dz-stat-n">{dash(money(quotedValue))}</p>
          <p className="dz-stat-foot">{quoted.length} quote{quoted.length === 1 ? '' : 's'} sent</p>
        </div>
        <div className="dz-card dz-stat">
          <p className="dz-stat-label">Open pipeline</p>
          <span className="dz-stat-icon">{I.bars}</span>
          <p className="dz-stat-n">{dash(money(openValue))}</p>
          <p className="dz-stat-foot">{open.length} open request{open.length === 1 ? '' : 's'}</p>
        </div>
        <div className="dz-card dz-stat">
          <p className="dz-stat-label">Win rate</p>
          <span className="dz-stat-icon">{I.target}</span>
          <p className="dz-stat-n">{dash(`${winRate}%`)}</p>
          <p className="dz-stat-foot"><span className="dz-up">{won.count} won</span> · {lost.count} lost</p>
        </div>
        <div className="dz-card dz-stat">
          <p className="dz-stat-label">Follow-ups due</p>
          <span className="dz-stat-icon">{I.check}</span>
          <p className="dz-stat-n">{dash(dueNow.length)}</p>
          <p className="dz-stat-foot">{overdue.length ? <span className="dz-warn">{overdue.length} overdue</span> : <span className="dz-up">Nothing overdue</span>}</p>
        </div>
      </div>

      <div className="dz-grid-main">
        <section className="dz-card">
          <div className="dz-card-head">
            <h2 className="dz-card-title">Pipeline by stage</h2>
            <Segmented<'value' | 'count'> value={chartBy} onChange={setChartBy} options={[{ value: 'value', label: 'Value' }, { value: 'count', label: 'Requests' }]} />
          </div>
          <div className="dz-chart dz-fill">
            <div className="dz-chart-grid">
              {[0, 1, 2, 3, 4].map((i) => {
                const v = (niceMax / 4) * i
                return <div key={i} className="dz-chart-line"><span>{chartBy === 'value' ? moneyShort(v) : Math.round(v)}</span></div>
              })}
            </div>
            <div className="dz-chart-bars">
              {byStage.map((b) => {
                const v = chartBy === 'value' ? b.sum : b.count
                const solid = b.value === 'won' || b.value === 'quoted'
                return (
                  <div key={b.value} className="dz-chart-col">
                    <div style={{ position: 'relative', flex: 1, width: '100%' }}>
                      <span className="dz-chart-val" style={{ position: 'absolute', left: 0, right: 0, textAlign: 'center', bottom: `calc(${(v / niceMax) * 100}% + 4px)` }}>
                        {chartBy === 'value' ? moneyShort(v) : v}
                      </span>
                      <div className="dz-chart-bar" style={{ position: 'absolute', bottom: 0, left: '50%', transform: 'translateX(-50%)', height: `${(v / niceMax) * 100}%`, background: solid ? b.color : `${b.color}40` }} />
                    </div>
                    <span className="dz-chart-name">{b.label}</span>
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        <section className="dz-card">
          <div className="dz-card-head">
            <h2 className="dz-card-title">Win rate</h2>
            <span className="dz-card-meta">{period === 'all' ? 'All time' : 'Last 30 days'}</span>
          </div>
          <div className="dz-gauge-wrap">
            <div>
              <div className="dz-gauge">
                <Gauge pct={winRate} />
                <div className="dz-gauge-n">{winRate}%</div>
              </div>
              <p className="dz-gauge-cap">of decided requests were won</p>
            </div>
            <dl className="dz-gauge-kv">
            <div className="dz-kv"><dt>Quoted</dt><dd>{money(quotedValue)}</dd></div>
            <div className="dz-kv"><dt>Won so far</dt><dd>{money(won.sum)}</dd></div>
            <div className="dz-kv"><dt>Still open</dt><dd>{money(openValue)}</dd></div>
            <div className="dz-kv"><dt>Lost</dt><dd>{money(lost.sum)}</dd></div>
            </dl>
          </div>
        </section>
      </div>

      <div className="dz-grid-low">
        <section className="dz-card">
          <div className="dz-card-head">
            <h2 className="dz-card-title">Follow-ups</h2>
            <Link to="/admin/leads" className="dz-link">View all</Link>
          </div>
          <div className="dz-list dz-fill">
            {!loaded ? <p className="dz-empty">Loading…</p>
              : followUps.length === 0 ? <p className="dz-empty">No follow-ups this week.</p>
              : followUps.slice(0, 6).map((row, i) => {
                const late = row.follow_up_at! < today
                const when = late ? 'Overdue' : row.follow_up_at === today ? 'Today' : row.follow_up_at === tomorrow ? 'Tomorrow'
                  : new Date(row.follow_up_at! + 'T12:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
                return (
                  <div key={row.id ?? i} className="dz-row">
                    <input type="checkbox" className="dz-check" aria-label={`Mark follow-up with ${fullName(row)} done`} onChange={() => void markDone(row)} />
                    <span className="dz-fu-icon">{row.phone ? I.phone : I.mail}</span>
                    <div className="dz-row-body">
                      <p className="dz-row-title">{row.phone ? 'Call' : 'Email'} {fullName(row)}</p>
                      <p className="dz-row-sub">{row.project_type ?? 'General'} · {statusOf(row.status).label}</p>
                    </div>
                    <span className={`dz-fu-when${late ? ' is-late' : ''}`}>{when}</span>
                  </div>
                )
              })}
          </div>
        </section>

        <section className="dz-card">
          <div className="dz-card-head">
            <h2 className="dz-card-title">Top estimates</h2>
            <Link to="/admin/leads" className="dz-link">Open estimates</Link>
          </div>
          {!loaded ? <p className="dz-empty">Loading…</p> : top.length === 0 ? <p className="dz-empty">No estimate requests yet.</p> : (
            <div className="dz-fill"><table className="dz-table">
              <thead>
                <tr><th>Client</th><th>Stage</th><th className="num">Value</th><th className="num hide-sm">Received</th></tr>
              </thead>
              <tbody>
                {top.map((row, i) => {
                  const s = statusOf(row.status)
                  return (
                    <tr key={row.id ?? i} onClick={() => navigate(`/admin/leads?q=${encodeURIComponent(row.email)}`)}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <Avatar name={row.first_name ?? row.email} color={s.color} size={30} />
                          <div style={{ minWidth: 0 }}>
                            <div className="dz-cell-name">{fullName(row)}</div>
                            <div className="dz-cell-sub">{row.project_type ?? 'General'}</div>
                          </div>
                        </div>
                      </td>
                      <td><span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}><span className="dz-dot" style={{ background: s.color }} />{s.label}</span></td>
                      <td className="num">{amt(row) ? money(amt(row)) : <span className="dz-muted">—</span>}</td>
                      <td className="num hide-sm" style={{ fontWeight: 400, color: 'var(--text-2)' }}>
                        {row.created_at ? new Date(row.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '—'}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table></div>
          )}
        </section>
      </div>
    </div>
  )
}
