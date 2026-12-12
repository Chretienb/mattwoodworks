// Shared pieces for the admin portal (dizko look: black page, dark grouped cards, coloured icon
// tiles, Apple's system colours, one red main action per screen).
import type { CSSProperties, ReactNode } from 'react'
import type { EstimateRow, LeadStatus } from '../api/estimates'
import { I } from './icons'
import { isLikelySpam, statusOf } from './lead'

/* ── Building blocks ── */
export function PageHead({ title, sub, action }: { title?: string; sub?: ReactNode; action?: ReactNode }) {
  return (
    <header className="dz-head">
      <div>
        {title ? <h1 className="dz-title">{title}</h1> : null}
        {sub ? <p className="dz-sub">{sub}</p> : null}
      </div>
      {action}
    </header>
  )
}

export function Avatar({ name, color, size = 36 }: { name: string; color: string; size?: number }) {
  return (
    <span className="dz-av" style={{ width: size, height: size, fontSize: size * 0.42, color, background: `${color}21` }}>
      {(name || '?').trim()[0]?.toUpperCase() ?? '?'}
    </span>
  )
}

export function Pill({ status }: { status?: LeadStatus | null }) {
  const m = statusOf(status)
  return <span className="dz-pill" style={{ color: m.color, background: `${m.color}1a` }}>{m.label}</span>
}

/** A coloured rounded-square icon, like iPhone Settings */
export function Tile({ color, children, size = 28 }: { color: string; children: ReactNode; size?: number }) {
  return <span className="dz-tile" style={{ background: color, width: size, height: size }}>{children}</span>
}

/** Segmented control (iOS) */
export function Segmented<T extends string | number | boolean | undefined>({
  options, value, onChange,
}: { options: { value: T; label: ReactNode }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="dz-seg" role="tablist">
      {options.map((o) => (
        <button key={String(o.value)} type="button" role="tab" aria-selected={o.value === value}
          className={`dz-seg-btn${o.value === value ? ' is-on' : ''}`} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

/** Sticky glass bar at the bottom with the one main action */
export function SaveBar({ msg, busy, disabled, label, onSave }: {
  msg: { text: string; ok: boolean } | null; busy: boolean; disabled?: boolean; label: string; onSave: () => void
}) {
  return (
    <div className="dz-savebar">
      <span className={`dz-savebar-msg${msg ? (msg.ok ? ' is-ok' : ' is-err') : ''}`} role="status">{msg?.text ?? ''}</span>
      <button type="button" className="dz-btn dz-btn--main" disabled={busy || disabled} onClick={onSave}>
        {busy ? 'Saving…' : label}
      </button>
    </div>
  )
}

/* ── Loading placeholders: soft shimmering shapes in the size of the real content ── */
export function Sk({ w = '100%', h = 14, r = 6, style }: { w?: number | string; h?: number | string; r?: number; style?: CSSProperties }) {
  return <span className="dz-sk" style={{ width: w, height: h, borderRadius: r, ...style }} aria-hidden="true" />
}

/** List rows: avatar, two lines, and a tag on the right */
export function SkRows({ n = 5 }: { n?: number }) {
  return (
    <div className="dz-list" role="status" aria-label="Loading">
      {Array.from({ length: n }, (_, i) => (
        <div key={i} className="dz-row dz-row--sk">
          <Sk w={40} h={40} r={20} />
          <div className="dz-row-body" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <Sk w={`${55 - (i % 3) * 10}%`} h={13} />
            <Sk w={`${35 - (i % 2) * 8}%`} h={11} />
          </div>
          <Sk w={64} h={22} r={4} />
        </div>
      ))}
    </div>
  )
}

/** A card-shaped block for whole sections that are still loading */
export function SkCards({ n = 3, h = 120 }: { n?: number; h?: number }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }} role="status" aria-label="Loading">
      {Array.from({ length: n }, (_, i) => <Sk key={i} h={h} r={6} />)}
    </div>
  )
}

/** How a request came in, as one quiet icon: globe (website), phone (receptionist), shield (likely spam) */
export function SourceIcon({ row, size = 38 }: { row: EstimateRow; size?: number }) {
  const spam = isLikelySpam(row), voice = row.source === 'voice'
  return (
    <span className={`dz-src${spam ? ' is-spam' : voice ? ' is-voice' : ''}`} style={{ width: size, height: size, borderRadius: Math.round(size * 0.32) }}
      title={spam ? 'Likely spam' : voice ? 'Came in by phone (receptionist)' : 'Came in from the website'}>
      {spam ? I.shield : voice ? I.phone : I.globe}
    </span>
  )
}

/** Urgency of a next step as a small icon: ! overdue, clock today, calendar soon, soft clock waiting */
export function StepIcon({ tone }: { tone: 'late' | 'today' | 'soon' | 'calm' }) {
  const icon = tone === 'late' ? I.alertCircle : tone === 'soon' ? I.calendar : I.clock
  return <span className={`dz-stepic is-${tone}`} aria-hidden="true">{icon}</span>
}
