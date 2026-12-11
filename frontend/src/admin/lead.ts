// Lead helpers shared by the admin screens
import type { EstimateRow, LeadStatus } from '../api/estimates'

/* ── Lead status: one table for every screen (Apple system colours) ── */
export const STATUS: { value: LeadStatus; label: string; color: string }[] = [
  { value: 'new', label: 'New', color: '#007AFF' },
  { value: 'contacted', label: 'Contacted', color: '#FF9500' },
  { value: 'quoted', label: 'Quoted', color: '#AF52DE' },
  { value: 'won', label: 'Won', color: '#34C759' },
  { value: 'lost', label: 'Lost', color: '#FF3B30' },
]
export const statusOf = (s?: LeadStatus | null) => STATUS.find((o) => o.value === (s ?? 'new')) ?? STATUS[0]

export function fullName(row: EstimateRow) {
  const parts = [row.first_name, row.last_name].filter(Boolean)
  return parts.length ? parts.join(' ') : row.email ?? '—'
}

export function timeAgo(iso?: string | null) {
  if (!iso) return '—'
  const m = Math.floor((Date.now() - new Date(iso).getTime()) / 60000)
  if (m < 1) return 'Just now'
  if (m < 60) return `${m}m`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h`
  const d = Math.floor(h / 24)
  return d < 7 ? `${d}d` : new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export function fmtDate(iso?: string | null) {
  if (!iso) return '—'
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

export const money = (n: number) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
/** $184k, $1.2M: short labels for chart axes */
export const moneyShort = (n: number) => (n >= 1e6 ? `$${(n / 1e6).toFixed(1)}M` : n >= 1000 ? `$${Math.round(n / 1000)}k` : `$${Math.round(n)}`)
