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
  return parts.length ? parts.join(' ') : row.email || prettyPhone(row.phone) || '—'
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
/** $5.5k, $12k, $1.2M: one decimal under 10, so small amounts don't round away */
export const moneyShort = (n: number) => {
  const f = (v: number, u: string) => `$${v < 10 ? Number(v.toFixed(1)) : Math.round(v)}${u}`
  return n >= 1e6 ? f(n / 1e6, 'M') : n >= 1000 ? f(n / 1000, 'k') : `$${Math.round(n)}`
}

/** (801) 555-0100 for 10-digit US numbers; anything else as given */
export function prettyPhone(p?: string | null) {
  if (!p) return ''
  const d = p.replace(/\D/g, '')
  const ten = d.length === 11 && d.startsWith('1') ? d.slice(1) : d
  return ten.length === 10 ? `(${ten.slice(0, 3)}) ${ten.slice(3, 6)}-${ten.slice(6)}` : p
}

/** How the request came in */
export const sourceLabel = (s?: string | null) => (s === 'voice' ? 'Voice receptionist' : s ? s.charAt(0).toUpperCase() + s.slice(1) : 'Website')

/** The best way to reach them, for search links and labels */
export const contactOf = (row: EstimateRow) => row.email || row.phone || ''

/* ── Spam check: signs a request was sent by a bot, not a person. Flags only; nothing is deleted on its own. ── */

// A "word" of random letters: long, no spaces, and the case keeps flipping (IIbTFqKIcTRTyvGhqyRyBO)
function isGibberish(text?: string | null): boolean {
  const t = (text ?? '').trim()
  if (!t) return false
  // Check each run of letters on its own: "it?Thanks,Charles" is three real words, not one jumbled one
  return t.split(/[^A-Za-z]+/).some((letters) => {
    if (letters.length < 10) return false
    let flips = 0
    for (let i = 1; i < letters.length; i++) {
      if ((letters[i] === letters[i].toUpperCase()) !== (letters[i - 1] === letters[i - 1].toUpperCase())) flips++
    }
    const vowels = (letters.match(/[aeiou]/gi) ?? []).length / letters.length
    return flips >= 4 || vowels < 0.15
  })
}

// Names like "Utwl Ovvnuztid": several consonants in a row, or capitals in the middle of a name
function oddName(name?: string | null): boolean {
  const n = (name ?? '').trim()
  if (n.length < 3) return false
  return /[bcdfghjklmnpqrstvwxz]{5,}/i.test(n) || /[a-z][A-Z]{2,}/.test(n) || /[a-z][A-Z][a-z]+[A-Z]/.test(n)
}

export function spamReasons(row: EstimateRow): string[] {
  const out: string[] = []
  if (isGibberish(row.project_type) || isGibberish(row.message)) out.push('Random letters')
  if (isGibberish(row.first_name) || isGibberish(row.last_name) || oddName(row.first_name) || oddName(row.last_name)) out.push('Made-up name')
  const [local, domain] = (row.email ?? '').toLowerCase().split('@')
  if (domain === 'gmail.com' && (local.match(/\./g) ?? []).length >= 3) out.push('Dotted Gmail')
  if (/(https?:\/\/|www\.|\b[a-z0-9-]+\.(ru|xyz|top|click|link|cn|tk|info|biz)\b|bit\.ly|t\.me\/)/i.test(`${row.message ?? ''} ${row.project_type ?? ''}`)) out.push('Has a link')
  const digits = (row.phone ?? '').replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '')
  if (digits.length === 10 && (/^[01]/.test(digits) || digits[1] === '9')) out.push(`Fake area code ${digits.slice(0, 3)}`)
  return out
}

/** Two or more signs, or random letters in the request itself → most likely a bot. */
export function isLikelySpam(row: EstimateRow): boolean {
  const r = spamReasons(row)
  return r.length >= 2 || r[0] === 'Random letters'
}

/** Any link in the request: worth a warning even when nothing else looks off. */
export function hasLink(row: EstimateRow): boolean {
  return spamReasons(row).includes('Has a link')
}

/* ── Next step: the one thing to do on a request today. Worked out from status and dates; nothing is stored. ── */
export type NextStep = {
  verb: string            // "Reply to", "Send quote to", "Check in with", "Mark as won"
  why: string             // short reason: "Waiting 3 days", "Quote sent 6 days ago"
  when: string            // "Overdue", "Today", "Fri, Dec 12", "Waiting"
  tone: 'late' | 'today' | 'soon' | 'calm'
  rank: number            // lower = more urgent
}

const DAY_MS = 86_400_000
const shortDate = (d: string) => new Date(d + 'T12:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
const daysSince = (iso?: string | null, now = Date.now()) => (iso ? Math.max(0, Math.floor((now - new Date(iso).getTime()) / DAY_MS)) : 0)
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`

export function nextStep(row: EstimateRow, now = Date.now()): NextStep | null {
  const status = row.status ?? 'new'
  if (status === 'won' || status === 'lost' || isLikelySpam(row)) return null
  const today = new Date(now).toISOString().slice(0, 10)
  const rankOf = { late: 0, today: 1, soon: 2, calm: 3 } as const
  const make = (verb: string, why: string, when: string, tone: NextStep['tone']): NextStep => ({ verb, why, when, tone, rank: rankOf[tone] })

  const verb = status === 'new' ? 'Reply to' : status === 'contacted' ? 'Send quote to' : 'Check in with'

  // Client already answered the quote: just record it
  if (status === 'quoted' && row.quote_accepted === true) return make('Mark as won', 'Client accepted the quote', 'Today', 'today')
  if (status === 'quoted' && row.quote_accepted === false) return make('Mark as lost', 'Client declined the quote', 'Today', 'today')

  // A booked consultation coming up is the next thing
  if (row.consult_at) {
    const c = new Date(row.consult_at)
    if (!isNaN(c.getTime()) && c.getTime() > now - 2 * 3_600_000) {
      const cd = `${c.getFullYear()}-${String(c.getMonth() + 1).padStart(2, '0')}-${String(c.getDate()).padStart(2, '0')}`
      const t = c.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
      const localToday = (() => { const d = new Date(now); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` })()
      return make('Consultation with', cd === localToday ? `Today at ${t}` : `${shortDate(cd)} at ${t}`, cd === localToday ? `Today ${t}` : shortDate(cd), cd === localToday ? 'today' : 'soon')
    }
  }

  // A follow-up date Matt set wins over everything else
  const fu = row.follow_up_at?.slice(0, 10)
  if (fu) {
    const tone = fu < today ? 'late' : fu === today ? 'today' : 'soon'
    return make(verb, 'Follow-up you set', tone === 'late' ? 'Overdue' : tone === 'today' ? 'Today' : shortDate(fu), tone)
  }

  if (status === 'new') {
    const d = daysSince(row.created_at, now)
    return d >= 1 ? make('Reply to', `Waiting ${plural(d, 'day')}`, 'Overdue', 'late') : make('Reply to', 'Came in today', 'Today', 'today')
  }
  if (status === 'contacted') {
    const d = daysSince(row.created_at, now)
    return make('Send quote to', d ? `Asked ${plural(d, 'day')} ago` : 'Asked today', d >= 7 ? 'Soon' : 'This week', d >= 7 ? 'soon' : 'calm')
  }
  // quoted, no answer yet
  const d = daysSince(row.quote_sent_at ?? row.created_at, now)
  return d >= 5
    ? make('Check in with', `Quote sent ${plural(d, 'day')} ago`, 'Today', 'today')
    : make('Waiting on', d ? `Quote sent ${plural(d, 'day')} ago` : 'Quote sent today', d ? `Sent ${d}d ago` : 'Sent today', 'calm')
}
