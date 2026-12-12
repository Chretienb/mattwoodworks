// Full-screen loader for the staff area: the round logo breathing, a thin walnut line,
// and an honest note if the server is taking a while to wake up.
import { useEffect, useState } from 'react'
import '../../site/loader.css'

export function BrandLoader({ label = 'Opening your workspace' }: { label?: string }) {
  const [slow, setSlow] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setSlow(true), 4000)
    return () => clearTimeout(t)
  }, [])

  return (
    <div className="bl" role="status" aria-live="polite" aria-busy="true">
      <div className="bl-mark">
        <span className="bl-ring" aria-hidden="true" />
        <img src="/favicon-512.png" alt="" width={72} height={72} />
      </div>
      <p className="bl-name">Harder <span>Custom Woodworks</span></p>
      <div className="bl-line" aria-hidden="true"><span /></div>
      <p className="bl-label">{label}</p>
      <p className={`bl-slow${slow ? ' is-on' : ''}`}>Waking up the server. This can take a few seconds.</p>
    </div>
  )
}
