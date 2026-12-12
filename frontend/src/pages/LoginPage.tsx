import { type FormEvent, useEffect, useRef, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { I } from '../admin/icons'
import '../admin/dz-admin.css'
import '../site/login.css'

export function LoginPage() {
  const { signIn, token, hydrated } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from =
    (location.state as { from?: string } | null)?.from?.startsWith('/admin') === true
      ? (location.state as { from: string }).from
      : '/admin'

  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  // Only jump into the field on a computer. On phones it would throw the keyboard up the moment the page opens.
  const [desktop] = useState(() => typeof window !== 'undefined' && window.matchMedia('(hover: hover) and (pointer: fine)').matches)

  // Some browsers wipe the DOM value when input type changes.
  // Restore it from React state after every toggle.
  useEffect(() => {
    if (inputRef.current && inputRef.current.value !== password) {
      inputRef.current.value = password
    }
  }, [showPassword, password])

  if (hydrated && token) {
    return <Navigate to={from} replace />
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    try {
      await signIn(password)
      navigate(from, { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="lg">
      <aside className="lg-photo" aria-hidden="true">
        <picture>
          <source type="image/webp" srcSet="/images/hero-dining-table@2x.webp" />
          <img src="/images/hero-dining-table@2x.png" alt="" />
        </picture>
        <p className="lg-photo-cap">Matthew Harder Custom Woodworks · Orem, Utah</p>
      </aside>

      <section className="lg-panel">
        <Link to="/" className="lg-logo" aria-label="Back to the website">
          <img src="/favicon-512.png" alt="" width={56} height={56} />
        </Link>

        <div className="lg-form-wrap">
          <p className="lg-eyebrow">Staff only</p>
          <h1 className="lg-title">Sign in</h1>
          <p className="lg-sub">The studio admin for estimates, the website and the portfolio.</p>

          <form onSubmit={onSubmit} className="lg-form">
            {/* lets the iPhone / browser password manager know which account this password is for */}
            <input type="text" name="username" autoComplete="username" value="staff" readOnly hidden aria-hidden="true" />
            <label className="lg-label" htmlFor="pw">Password</label>
            <div className="lg-pw">
              <input
                id="pw"
                ref={inputRef}
                className="lg-input"
                type={showPassword ? 'text' : 'password'}
                name="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoFocus={desktop}
                enterKeyHint="go"
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
              />
              <button type="button" className="lg-eye" onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}>
                {showPassword ? I.eyeOff : I.eye}
              </button>
            </div>

            {error ? <p className="lg-err" role="alert">{error}</p> : null}

            <button className="lg-btn" type="submit" disabled={submitting || !password}>
              {submitting ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
        </div>

        <Link to="/" className="lg-back">← Back to the website</Link>
      </section>
    </main>
  )
}
