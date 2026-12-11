// Shared pieces for the admin portal (dizko look: black page, dark grouped cards, coloured icon
// tiles, Apple's system colours, one red main action per screen).
import type { ReactNode } from 'react'
import type { LeadStatus } from '../api/estimates'
import { statusOf } from './lead'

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
  return <span className="dz-pill" style={{ color: m.color, background: `${m.color}1f` }}><span className="dz-dot" style={{ background: m.color }} />{m.label}</span>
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
