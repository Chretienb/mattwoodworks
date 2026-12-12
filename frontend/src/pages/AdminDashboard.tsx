import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { fetchEstimates, type EstimateRow, type LeadStatus } from '../api/estimates'
import { PageHead, Segmented, Sk, SkRows, SourceIcon, StepIcon } from '../admin/ui'
import { I } from '../admin/icons'
import { STATUS, contactOf, fullName, isLikelySpam, money, moneyShort, nextStep, statusOf } from '../admin/lead'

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
  // Win rate = jobs won ÷ jobs decided. "Decided" means marked Won (client said yes) or Lost (client said no).
  const decided = won.count + lost.count
  const winRate = decided ? Math.round((won.count / decided) * 100) : 0
  const openQuoted = open.filter((l) => amt(l) > 0).length
  const wonNoAmount = leads.filter((l) => st(l) === 'won' && !amt(l)).length
  const jobs = (n: number) => `${n} ${n === 1 ? 'job' : 'jobs'}`

  // Next steps: every open request's one action, most urgent first
  const steps = all
    .map((row) => ({ row, step: nextStep(row, now) }))
    .filter((x): x is { row: EstimateRow; step: NonNullable<ReturnType<typeof nextStep>> } => !!x.step)
    .sort((a, b) => a.step.rank - b.step.rank || (a.row.created_at ?? '').localeCompare(b.row.created_at ?? ''))
  const todo = steps.filter((x) => x.step.tone === 'late' || x.step.tone === 'today')
  const lateCount = steps.filter((x) => x.step.tone === 'late').length

  const top = [...leads]
    .filter((l) => !['lost'].includes(st(l)) && !isLikelySpam(l))
    .sort((a, b) => amt(b) - amt(a) || (b.created_at ?? '').localeCompare(a.created_at ?? ''))
    .slice(0, 5)

  const hour = new Date(now).getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening'
  const name = user?.email?.split('@')[0] ?? 'there'
  const summary = [
    todo.length ? `${todo.length} thing${todo.length === 1 ? '' : 's'} to do today` : null,
  ].filter(Boolean).join(' and ')

  const chartMax = Math.max(...byStage.map((b) => (chartBy === 'value' ? b.sum : b.count)), 1)
  // Four even steps on round numbers: 1, 2, 2.5 or 5 × a power of ten ($1.5k steps are confusing; $2k aren't)
  const niceStep = (raw: number) => {
    const p = 10 ** Math.floor(Math.log10(raw)), f = raw / p
    return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p
  }
  const niceMax = chartBy === 'value' ? niceStep(Math.max(chartMax, 400) / 4) * 4 : Math.max(4, Math.ceil(chartMax / 4) * 4)
  const dash = (n: number | string) => (loaded ? n : <Sk w={120} h={34} />)

  return (
    <div className="dz-fit">
      <PageHead
        title={`${greeting}, ${name}`}
        sub={loaded ? (summary ? `You have ${summary}.` : 'You’re all caught up.') : <Sk w={260} h={14} />}
        action={
          <div className={`dz-period is-${period}`} role="tablist" aria-label="Time period">
            <span className="dz-period-ic" aria-hidden="true">{I.calendar}</span>
            <span className="dz-period-track">
              <span className="dz-period-pill" aria-hidden="true" />
              <button type="button" role="tab" aria-selected={period === 'all'} onClick={() => setPeriod('all')}>All time</button>
              <button type="button" role="tab" aria-selected={period === '30'} onClick={() => setPeriod('30')}>Last 30 days</button>
            </span>
          </div>
        }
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
          <p className="dz-stat-n">{dash(decided ? `${winRate}%` : '—')}</p>
          <p className="dz-stat-foot"><span className="dz-up">{won.count} won</span> · {lost.count} lost</p>
        </div>
        <div className="dz-card dz-stat">
          <p className="dz-stat-label">To do today</p>
          <span className="dz-stat-icon">{I.check}</span>
          <p className="dz-stat-n">{dash(todo.length)}</p>
          <p className="dz-stat-foot">{lateCount ? <span className="dz-warn">{lateCount} overdue</span> : <span className="dz-up">Nothing overdue</span>}</p>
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
                <div className="dz-gauge-n">{decided ? `${winRate}%` : '—'}</div>
              </div>
              <p className="dz-gauge-cap">
                {decided
                  ? <>Won <strong>{won.count}</strong> of <strong>{decided}</strong> decided {decided === 1 ? 'job' : 'jobs'}</>
                  : 'No jobs decided yet'}
              </p>
              <p className="dz-gauge-def">Decided = marked Won or Lost</p>
            </div>
            <dl className="dz-gauge-kv">
              <div className="dz-kv"><dt>Won<small>{jobs(won.count)}{wonNoAmount ? ` · ${wonNoAmount === won.count ? 'no amount yet' : `${wonNoAmount} without amount`}` : ''}</small></dt><dd className="dz-up">{money(won.sum)}</dd></div>
              <div className="dz-kv"><dt>Still open<small>{jobs(openQuoted)} quoted</small></dt><dd>{money(openValue)}</dd></div>
              <div className="dz-kv"><dt>Lost<small>{jobs(lost.count)}</small></dt><dd>{money(lost.sum)}</dd></div>
              <div className="dz-kv dz-kv--total"><dt>Total quoted</dt><dd>{money(quotedValue)}</dd></div>
            </dl>
          </div>
        </section>
      </div>

      <div className="dz-grid-low">
        <section className="dz-card">
          <div className="dz-card-head">
            <h2 className="dz-card-title">Next steps</h2>
            <Link to="/admin/leads" className="dz-link">View all</Link>
          </div>
          <div className="dz-steps dz-fill">
            {!loaded ? <SkRows n={4} />
              : steps.length === 0 ? <p className="dz-empty">Nothing waiting on you. Nice.</p>
              : steps.slice(0, 6).map(({ row, step }, i) => (
                <button key={row.id ?? i} type="button" className="dz-step"
                  onClick={() => navigate(row.id ? `/admin/leads?open=${encodeURIComponent(row.id)}` : `/admin/leads?q=${encodeURIComponent(contactOf(row))}`)}>
                  <StepIcon tone={step.tone} />
                  <span className="dz-step-body">
                    <span className="dz-step-title">{step.verb} <strong>{fullName(row)}</strong></span>
                    <span className="dz-step-sub">{row.project_type?.trim() || 'General'} · {step.why}</span>
                  </span>
                  <span className={`dz-step-when is-${step.tone}`}>{step.when}</span>
                </button>
              ))}
          </div>
        </section>

        <section className="dz-card">
          <div className="dz-card-head">
            <h2 className="dz-card-title">Top estimates</h2>
            <Link to="/admin/leads" className="dz-link">Open estimates</Link>
          </div>
          {!loaded ? <SkRows n={5} /> : top.length === 0 ? <p className="dz-empty">No estimate requests yet.</p> : (
            <div className="dz-fill dz-toplist">
              {top.map((row, i) => {
                const s = statusOf(row.status)
                const v = amt(row)
                const day = row.created_at ? new Date(row.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : ''
                return (
                  <button key={row.id ?? i} type="button" className="dz-top-row"
                    onClick={() => navigate(row.id ? `/admin/leads?open=${encodeURIComponent(row.id)}` : `/admin/leads?q=${encodeURIComponent(contactOf(row))}`)}>
                    <span className="dz-top-rank">{i + 1}</span>
                    <SourceIcon row={row} size={38} />
                    <span className="dz-top-who">
                      <span className="dz-top-name">{fullName(row)}</span>
                      <span className="dz-top-project">{row.project_type?.trim() || 'General'}</span>
                    </span>
                    <span className="dz-top-right">
                      <span className={`dz-top-value${v ? '' : ' is-none'}`}>{v ? money(v) : 'No quote yet'}</span>
                      <span className="dz-top-meta"><span style={{ color: s.color, fontWeight: 500 }}>{s.label}</span>{day ? ` · ${day}` : ''}</span>
                    </span>
                  </button>
                )
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
