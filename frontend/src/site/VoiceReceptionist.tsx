// "Talk to us": a browser voice call with the studio's virtual receptionist (Retell AI).
// A small orb button opens a dark full-screen view with a large iridescent orb. The orb turns slowly while it
// listens, then spins faster and swells with the receptionist's voice while it talks.
// The call token comes from our own server (POST /api/voice/web-call), so the Retell key stays private.
import { useEffect, useRef, useState } from 'react'
import { RetellWebClient } from 'retell-client-js-sdk'
import { apiBase } from '../api/base'

type Phase = 'idle' | 'connecting' | 'listening' | 'speaking' | 'ended' | 'error'

const WORDS: Record<Phase, string> = {
  idle: '',
  connecting: 'Connecting…',
  listening: 'Listening',
  speaking: 'Speaking',
  ended: 'Call ended. Thank you!',
  error: '',
}

function Orb({ size, orbRef }: { size: 'sm' | 'md' | 'lg'; orbRef?: React.Ref<HTMLDivElement> }) {
  // The wrapper carries the glow (and the animation variables); the orb inside is clipped to a true circle
  return (
    <div className={`vr-orb-wrap vr-orb-wrap--${size}`} ref={orbRef} aria-hidden="true">
      <div className={`vr-orb vr-orb--${size}`}>
        <span className="vr-l vr-l1" />
        <span className="vr-l vr-l2" />
        <span className="vr-l vr-l3" />
        <span className="vr-l vr-l4" />
        <span className="vr-l vr-shine" />
      </div>
    </div>
  )
}

/** `feature`: the big "Talk to us" section on the home page; otherwise a pill button */
export function VoiceReceptionist({ feature = false }: { feature?: boolean }) {
  const [open, setOpen] = useState(false)
  const [phase, setPhase] = useState<Phase>('idle')
  const [error, setError] = useState('')
  const [muted, setMuted] = useState(false)
  const client = useRef<RetellWebClient | null>(null)
  const orb = useRef<HTMLDivElement>(null)
  const talking = useRef(false)

  // One animation loop drives the orb: rotation speed and size follow the receptionist's voice
  useEffect(() => {
    if (!open) return
    let raf = 0, last = performance.now(), a1 = 0, a2 = 0, lvl = 0
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const tick = (now: number) => {
      const dt = Math.min(64, now - last) / 1000; last = now
      const vol = (() => { try { return talking.current ? client.current?.analyzerComponent?.calculateVolume() ?? 0 : 0 } catch { return 0 } })()
      const target = talking.current ? Math.min(1, 0.25 + vol * 4) : 0
      lvl += (target - lvl) * Math.min(1, dt * 8)
      const speed = reduce ? 0 : 14 + lvl * 120 // degrees per second
      a1 = (a1 + speed * dt) % 360
      a2 = (a2 - speed * 0.7 * dt + 360) % 360
      const el = orb.current
      if (el) {
        el.style.setProperty('--a1', `${a1}deg`)
        el.style.setProperty('--a2', `${a2}deg`)
        el.style.setProperty('--lvl', lvl.toFixed(3))
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [open])

  // Hang up if the page goes away mid-call
  useEffect(() => () => { try { client.current?.stopCall() } catch { /* already ended */ } }, [])

  async function start() {
    setOpen(true); setError(''); setMuted(false); setPhase('connecting')
    try {
      const res = await fetch(`${apiBase()}/api/voice/web-call`, { method: 'POST' })
      if (!res.ok) throw new Error((await res.text().catch(() => '')) || 'The receptionist is unavailable right now.')
      const { access_token, call_id, transport, ice_servers } = (await res.json()) as {
        access_token: string; call_id: string; transport?: 'gateway' | null; ice_servers?: RTCIceServer[] | null
      }
      const c = new RetellWebClient()
      client.current = c
      c.on('call_started', () => setPhase('listening'))
      c.on('agent_start_talking', () => { talking.current = true; setPhase('speaking') })
      c.on('agent_stop_talking', () => { talking.current = false; setPhase('listening') })
      c.on('call_ended', () => { talking.current = false; setPhase('ended') })
      c.on('error', () => { talking.current = false; setPhase('error'); setError('The call dropped. Please try again.'); try { c.stopCall() } catch { /* gone */ } })
      await c.startCall({ accessToken: access_token, callId: call_id, transport: transport ?? 'gateway', ...(ice_servers ? { iceServers: ice_servers } : {}) })
    } catch (e) {
      setPhase('error')
      const msg = e instanceof Error ? e.message : ''
      setError(/permission|NotAllowed/i.test(msg) ? 'Allow microphone access to talk with the receptionist.' : msg || 'Couldn’t start the call.')
    }
  }

  function hangUp() {
    try { client.current?.stopCall() } catch { /* already ended */ }
    talking.current = false
    setPhase('ended')
  }

  function close() {
    hangUp()
    setOpen(false)
    setPhase('idle')
  }

  function toggleMute() {
    const c = client.current
    if (!c) return
    if (muted) c.unmute(); else c.mute()
    setMuted(!muted)
  }

  const live = phase === 'connecting' || phase === 'listening' || phase === 'speaking'
  const talking_ = phase === 'listening' || phase === 'speaking'
  // Call timer: starts when the receptionist picks up
  const [secs, setSecs] = useState(0)
  useEffect(() => {
    if (!talking_) return
    const t = setInterval(() => setSecs((s) => s + 1), 1000)
    return () => clearInterval(t)
  }, [talking_])
  useEffect(() => { if (phase === 'connecting') setSecs(0) }, [phase])
  const clock = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`

  return (
    <>
      {feature ? (
        <section className="vr-feature" aria-label="Talk to our virtual receptionist">
          <button type="button" className="vr-feature-orb" onClick={() => void start()} aria-label="Start a call with our virtual receptionist">
            <Orb size="md" />
          </button>
          <div className="vr-feature-text">
            <p className="vr-feature-eyebrow">Open 24/7, schedule anytime.</p>
            <h2 className="vr-feature-title">Tell us what you&rsquo;d like built.</h2>
            <p className="vr-feature-sub">Day or night, tell our receptionist about your project and book a free consultation with Matt in a few minutes, right here in your browser.</p>
            <button type="button" className="vr-feature-btn" onClick={() => void start()}>
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0" /><path d="M12 18v3" />
              </svg>
              <span>Talk to us</span>
            </button>
          </div>
        </section>
      ) : !open && (
        <button type="button" className="vr-inline" onClick={() => void start()} aria-label="Talk to our virtual receptionist">
          <Orb size="sm" />
          <span>Talk to us</span>
        </button>
      )}

      {open && (
        <div className="vr-stage" role="dialog" aria-modal="true" aria-label="Call with the virtual receptionist">

          <header className="vr-top">
            <img src="/favicon-512.png" alt="" width={44} height={44} />
            <div>
              <p className="vr-top-name">Harder Custom Woodworks</p>
              <p className="vr-top-sub">{talking_ ? <>Virtual receptionist · <span className="vr-clock">{clock}</span></> : 'Virtual receptionist'}</p>
            </div>
          </header>

          <div className={`vr-center vr-${phase}`}>
            <Orb size="lg" orbRef={orb} />
            <p className={`vr-pill vr-pill--${phase}`} role="status" aria-live="polite">
              {talking_ && <span className="vr-wave" aria-hidden="true"><i /><i /><i /><i /></span>}
              {phase === 'error' ? error : WORDS[phase]}
            </p>
          </div>

          <div className="vr-controls">
            {live ? (
              <>
                <button type="button" className={`vr-cbtn${muted ? ' is-on' : ''}`} onClick={toggleMute} aria-pressed={muted} aria-label={muted ? 'Unmute' : 'Mute'}>
                  <span className="vr-cbtn-ic">
                    {muted
                      ? <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m3 3 18 18" /><path d="M9 9v2a3 3 0 0 0 5.1 2.1M15 9.3V6a3 3 0 0 0-5.7-1.3" /><path d="M5 11a7 7 0 0 0 11.4 5.4M19 11a7 7 0 0 1-.6 2.8M12 18v3" /></svg>
                      : <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0 0 14 0" /><path d="M12 18v3" /></svg>}
                  </span>
                  <span className="vr-cbtn-t">{muted ? 'Unmute' : 'Mute'}</span>
                </button>
                <button type="button" className="vr-cbtn vr-cbtn--end" onClick={hangUp} aria-label="End call">
                  <span className="vr-cbtn-ic">
                    <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 9c-3.2 0-6.2.9-8.6 2.6a1.6 1.6 0 0 0-.6 1.9l.8 2a1.5 1.5 0 0 0 1.8.9l2.7-.8a1.5 1.5 0 0 0 1.1-1.4v-1.6c1.8-.5 3.8-.5 5.6 0v1.6a1.5 1.5 0 0 0 1.1 1.4l2.7.8a1.5 1.5 0 0 0 1.8-.9l.8-2a1.6 1.6 0 0 0-.6-1.9C18.2 9.9 15.2 9 12 9Z" /></svg>
                  </span>
                  <span className="vr-cbtn-t">End</span>
                </button>
              </>
            ) : (
              <>
                <button type="button" className="vr-cbtn vr-cbtn--go" onClick={() => void start()} aria-label={phase === 'error' ? 'Try again' : 'Call again'}>
                  <span className="vr-cbtn-ic">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2Z" /></svg>
                  </span>
                  <span className="vr-cbtn-t">{phase === 'error' ? 'Try again' : 'Call again'}</span>
                </button>
                <button type="button" className="vr-cbtn" onClick={close} aria-label="Close">
                  <span className="vr-cbtn-ic">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" /></svg>
                  </span>
                  <span className="vr-cbtn-t">Close</span>
                </button>
              </>
            )}
          </div>
          <p className="vr-note">You&rsquo;re talking with an AI receptionist. Matt follows up personally on pricing and timelines.</p>
        </div>
      )}
    </>
  )
}
