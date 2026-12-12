// Quote builder sheet: materials at cost, markup, shop hours, delivery and install → one client price.
import { useEffect, useState } from 'react'
import { I } from './icons'
import { money } from './lead'
import { KIND_LABEL, TEMPLATES, UNIT, emptyQuote, newLine, saveDefaults, totals, type LineKind, type QuoteItems, type QuoteLine } from './quote'

const ic = (d: React.ReactNode) => <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">{d}</svg>
const TPL_ICON: Record<string, React.ReactNode> = {
  table: ic(<><path d="M3 9h18" /><path d="M5 9v10M19 9v10M8 9v5M16 9v5" /></>),
  builtin: ic(<><rect x="4" y="3" width="16" height="18" rx="1.5" /><path d="M4 9h16M4 15h16" /></>),
  cabinets: ic(<><rect x="3" y="5" width="18" height="15" rx="1.5" /><path d="M12 5v15M10 12h-1M15 12h-1" /></>),
  guitar: ic(<><circle cx="9" cy="16" r="4.5" /><path d="m12.5 12.5 7-7M18 4l2 2" /><circle cx="9" cy="16" r="1.2" /></>),
  blank: ic(<path d="M12 5v14M5 12h14" />),
}

const TPL_SUMMARY: Record<string, string> = {
  table: 'Top, base, hardware, finish',
  builtin: 'Plywood boxes, face frames, hinges & slides, finish',
  cabinets: 'Plywood boxes, doors & fronts, hinges, slides, pulls, finish',
  guitar: 'Top, back & sides, neck, hardware, finish',
  blank: 'Start from nothing',
}

const num = (s: string) => (s.trim() === '' ? null : Math.max(0, parseFloat(s) || 0))
const show = (v: number | null) => (v == null ? '' : String(v))

export function QuoteBuilder({ clientName, initial, onClose, onUse }: {
  clientName: string
  initial: QuoteItems | null
  onClose: () => void
  onUse: (q: QuoteItems, total: number) => void
}) {
  const [q, setQ] = useState<QuoteItems>(() => initial ?? emptyQuote('blank'))
  const [picked, setPicked] = useState(!!initial)
  const t = totals(q)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); onClose() } }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [onClose])

  const set = (u: Partial<QuoteItems>) => setQ((p) => ({ ...p, ...u }))
  const setLine = (id: string, u: Partial<QuoteLine>) => setQ((p) => ({ ...p, lines: p.lines.map((l) => (l.id === id ? { ...l, ...u } : l)) }))
  const removeLine = (id: string) => setQ((p) => ({ ...p, lines: p.lines.filter((l) => l.id !== id) }))
  const pick = (key: string) => { const base = emptyQuote(key); setQ((p) => ({ ...base, rate: p.rate ?? base.rate, markupPct: p.markupPct || base.markupPct })); setPicked(true) }

  function use() { saveDefaults(q); onUse(q, t.total) }

  return (
    <>
      <div className="qb-backdrop" onClick={onClose} aria-hidden="true" />
      <section className="qb" role="dialog" aria-label={`Quote for ${clientName}`}>
        <header className="qb-head">
          <div className="qb-head-l">
            {picked && (
              <button type="button" className="qb-back" onClick={() => setPicked(false)} aria-label="Back to templates"><span aria-hidden="true">‹</span></button>
            )}
            <div>
              <p className="qb-kicker">{picked ? `${TEMPLATES.find((x) => x.key === q.template)?.name ?? 'Quote'} quote` : 'Quote builder'}</p>
              <h2 className="qb-title">{clientName}</h2>
            </div>
          </div>
          <button type="button" className="dz-iconbtn" onClick={onClose} aria-label="Close">{I.x}</button>
        </header>

        <div className="qb-body">
          {!picked ? (
            <div className="qb-start">
              <h3 className="qb-q">What are you building?</h3>
              <p className="qb-hint">Pick a starting point. It only adds the usual items; you fill in the amounts.</p>
              <div className="qb-templates">
                {TEMPLATES.map((tp) => (
                  <button key={tp.key} type="button" className="qb-template" onClick={() => pick(tp.key)}>
                    <span className="qb-template-ic" aria-hidden="true">{TPL_ICON[tp.key]}</span>
                    <span className="qb-template-t">
                      <span>{tp.name}</span>
                      <small>{TPL_SUMMARY[tp.key]}</small>
                    </span>
                    <span className="qb-template-go" aria-hidden="true">›</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              <section className="qb-sec">
                <div className="qb-sec-head"><p className="qb-label">Materials <span>at your cost</span></p><span className="qb-sec-sum">{money(t.materialCost)}</span></div>
                <div className="qb-lines">
                  {q.lines.map((l) => (
                    <div key={l.id} className="qb-line">
                      <input className="qb-in qb-in--label" placeholder="Item, e.g. walnut slab" value={l.label} onChange={(e) => setLine(l.id, { label: e.target.value })} aria-label="Item" />
                      <select className="qb-in qb-in--kind" value={l.kind} onChange={(e) => setLine(l.id, { kind: e.target.value as LineKind })} aria-label="Type">
                        {(Object.keys(KIND_LABEL) as LineKind[]).map((k) => <option key={k} value={k}>{KIND_LABEL[k]}</option>)}
                      </select>
                      <label className="qb-unit">
                        <input className="qb-in" inputMode="decimal" placeholder="0" value={show(l.qty)} onChange={(e) => setLine(l.id, { qty: num(e.target.value) })} aria-label="Quantity" />
                        <span>{UNIT[l.kind]}</span>
                      </label>
                      <label className="qb-money">
                        <span>$</span>
                        <input className="qb-in" inputMode="decimal" placeholder="0" value={show(l.unitCost)} onChange={(e) => setLine(l.id, { unitCost: num(e.target.value) })} aria-label={`Cost per ${UNIT[l.kind]}`} />
                        <small>/{UNIT[l.kind]}</small>
                      </label>
                      <span className="qb-line-total">{money((l.qty ?? 0) * (l.unitCost ?? 0))}</span>
                      <button type="button" className="qb-x" onClick={() => removeLine(l.id)} aria-label="Remove item">{I.x}</button>
                    </div>
                  ))}
                </div>
                <div className="qb-row">
                  <button type="button" className="qb-add" onClick={() => set({ lines: [...q.lines, newLine()] })}>+ Add item</button>
                  <label className="qb-markup">Markup
                    <input className="qb-in" inputMode="decimal" placeholder="0" value={q.markupPct || ''} onChange={(e) => set({ markupPct: num(e.target.value) ?? 0 })} aria-label="Markup percent" />
                    <span>%</span>
                  </label>
                </div>
              </section>

              <section className="qb-sec">
                <div className="qb-sec-head"><p className="qb-label">Shop time</p><span className="qb-sec-sum">{money(t.labor)}</span></div>
                <div className="qb-pair">
                  <label className="qb-field"><span>Hours</span><input className="qb-in" inputMode="decimal" placeholder="0" value={show(q.hours)} onChange={(e) => set({ hours: num(e.target.value) })} /></label>
                  <span className="qb-times">×</span>
                  <label className="qb-field"><span>Your rate</span><span className="qb-money"><span>$</span><input className="qb-in" inputMode="decimal" placeholder="0" value={show(q.rate)} onChange={(e) => set({ rate: num(e.target.value) })} /><small>/hr</small></span></label>
                </div>
              </section>

              <section className="qb-sec">
                <div className="qb-sec-head"><p className="qb-label">Delivery & install</p><span className="qb-sec-sum">{money(t.extras)}</span></div>
                <div className="qb-pair">
                  <label className="qb-field"><span>Delivery</span><span className="qb-money"><span>$</span><input className="qb-in" inputMode="decimal" placeholder="0" value={show(q.delivery)} onChange={(e) => set({ delivery: num(e.target.value) })} /></span></label>
                  <label className="qb-field"><span>Install</span><span className="qb-money"><span>$</span><input className="qb-in" inputMode="decimal" placeholder="0" value={show(q.install)} onChange={(e) => set({ install: num(e.target.value) })} /></span></label>
                </div>
              </section>

            </>
          )}
        </div>

        {picked && <footer className="qb-foot">
          <div className="qb-total">
            <p className="qb-total-label">Client price</p>
            <p className="qb-total-n">{money(t.total)}</p>
            <p className="qb-private">{I.lock}<span>Only you see this: materials {money(t.materialCost)} · you keep <strong>{money(t.keep)}</strong>{t.total > 0 ? ` (${t.keepPct}%)` : ''}</span></p>
          </div>
          <div className="qb-actions">
            <button type="button" className="dz-btn dz-btn--main" onClick={use} disabled={!picked || t.total <= 0}>Use {money(t.total)}</button>
          </div>
        </footer>}
      </section>
    </>
  )
}
