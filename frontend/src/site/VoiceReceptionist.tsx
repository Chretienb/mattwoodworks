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
          <button type="button" className="vr-close" onClick={close} aria-label="Close">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" /></svg>
          </button>

          <div className={`vr-center vr-${phase}`}>
            <Orb size="lg" orbRef={orb} />
            <p className="vr-name">Harder Custom Woodworks</p>
            <p className="vr-status" role="status" aria-live="polite">{phase === 'error' ? error : WORDS[phase]}</p>
          </div>

          <div className="vr-controls">
            {live ? (
              <>
                <button type="button" className={`vr-btn${muted ? ' is-on' : ''}`} onClick={toggleMute} aria-pressed={muted}>
                  {muted ? 'Unmute' : 'Mute'}
                </button>
                <button type="button" className="vr-btn vr-btn--end" onClick={hangUp}>End call</button>
              </>
            ) : (
              <>
                <button type="button" className="vr-btn vr-btn--go" onClick={() => void start()}>{phase === 'error' ? 'Try again' : 'Call again'}</button>
                <button type="button" className="vr-btn" onClick={close}>Close</button>
              </>
            )}
          </div>
          <p className="vr-note">You&rsquo;re talking with an AI receptionist. Matt follows up personally on pricing and timelines.</p>
        </div>
      )}
    </>
  )
}
