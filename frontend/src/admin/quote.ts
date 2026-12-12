// Quote builder: Matt's costs in, a client price out. Money stays with Matt; this only does the math.

export type LineKind = 'lumber' | 'sheet' | 'hardware' | 'finish' | 'other'
export type QuoteLine = { id: string; kind: LineKind; label: string; qty: number | null; unitCost: number | null }

export type QuoteItems = {
  v: 1
  template?: string
  lines: QuoteLine[]       // materials, at Matt's cost
  markupPct: number        // added on top of material cost
  hours: number | null     // shop hours
  rate: number | null      // Matt's hourly rate
  delivery: number | null
  install: number | null
}

export const UNIT: Record<LineKind, string> = { lumber: 'bd ft', sheet: 'sheet', hardware: 'each', finish: 'each', other: 'each' }
export const KIND_LABEL: Record<LineKind, string> = { lumber: 'Lumber', sheet: 'Sheet goods', hardware: 'Hardware', finish: 'Finish', other: 'Other' }

const uid = () => Math.random().toString(36).slice(2, 9)
const line = (kind: LineKind, label: string): QuoteLine => ({ id: uid(), kind, label, qty: null, unitCost: null })

/** Starting points: just the usual line items, with no made-up quantities or prices */
export const TEMPLATES: { key: string; name: string; lines: () => QuoteLine[] }[] = [
  { key: 'table', name: 'Dining table', lines: () => [line('lumber', 'Top slab or boards'), line('lumber', 'Base / legs'), line('hardware', 'Fasteners & table hardware'), line('finish', 'Finish')] },
  { key: 'builtin', name: 'Built-in', lines: () => [line('sheet', 'Plywood (boxes)'), line('lumber', 'Face frames & trim'), line('hardware', 'Hinges & slides'), line('finish', 'Paint or finish')] },
  { key: 'cabinets', name: 'Cabinets', lines: () => [line('sheet', 'Plywood (boxes)'), line('lumber', 'Doors & drawer fronts'), line('hardware', 'Hinges'), line('hardware', 'Drawer slides'), line('hardware', 'Pulls'), line('finish', 'Finish')] },
  { key: 'guitar', name: 'Guitar', lines: () => [line('lumber', 'Top'), line('lumber', 'Back & sides'), line('lumber', 'Neck & fretboard'), line('hardware', 'Tuners, frets, bridge pins'), line('finish', 'Finish')] },
  { key: 'blank', name: 'Blank', lines: () => [line('lumber', '')] },
]

export function emptyQuote(templateKey = 'blank'): QuoteItems {
  const t = TEMPLATES.find((x) => x.key === templateKey) ?? TEMPLATES[TEMPLATES.length - 1]
  const last = readDefaults()
  return { v: 1, template: t.key, lines: t.lines(), markupPct: last.markupPct, hours: null, rate: last.rate, delivery: null, install: null }
}

export const newLine = (kind: LineKind = 'lumber') => line(kind, '')

const n = (v: number | null | undefined) => (typeof v === 'number' && isFinite(v) ? v : 0)
const round2 = (v: number) => Math.round(v * 100) / 100

export function totals(q: QuoteItems) {
  const materialCost = round2(q.lines.reduce((t, l) => t + n(l.qty) * n(l.unitCost), 0))
  const materialPrice = round2(materialCost * (1 + n(q.markupPct) / 100))
  const labor = round2(n(q.hours) * n(q.rate))
  const extras = round2(n(q.delivery) + n(q.install))
  const total = round2(materialPrice + labor + extras)
  const keep = round2(total - materialCost)                 // what's left after buying materials
  const keepPct = total > 0 ? Math.round((keep / total) * 100) : 0
  return { materialCost, materialPrice, labor, extras, total, keep, keepPct }
}

/** Remembers Matt's last rate and markup, so the next quote starts with them */
const KEY = 'mhw-quote-defaults'
export function readDefaults(): { rate: number | null; markupPct: number } {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '{}')
    return { rate: typeof v.rate === 'number' ? v.rate : null, markupPct: typeof v.markupPct === 'number' ? v.markupPct : 0 }
  } catch { return { rate: null, markupPct: 0 } }
}
export function saveDefaults(q: QuoteItems) {
  try { localStorage.setItem(KEY, JSON.stringify({ rate: q.rate, markupPct: q.markupPct })) } catch { /* private mode */ }
}

export function parseQuote(v: unknown): QuoteItems | null {
  if (!v || typeof v !== 'object') return null
  const q = v as Partial<QuoteItems>
  if (q.v !== 1 || !Array.isArray(q.lines)) return null
  return { v: 1, template: q.template, lines: q.lines, markupPct: n(q.markupPct), hours: q.hours ?? null, rate: q.rate ?? null, delivery: q.delivery ?? null, install: q.install ?? null }
}
