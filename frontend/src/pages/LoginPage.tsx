import { type FormEvent, useEffect, useRef, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { I } from '../admin/icons'
import '../admin/dz-admin.css'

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
    <main className="dz-login">
      <div className="dz-login-card">
        <span className="dz-brand-mark">MHW</span>
        <h1 className="dz-login-title">Staff sign in</h1>
        <p className="dz-login-sub">Harder Woodworks admin</p>

        <form onSubmit={onSubmit}>
          <div className="dz-pw">
            <input
              ref={inputRef}
              className="dz-input"
              type={showPassword ? 'text' : 'password'}
              name="password"
              autoComplete="current-password"
              placeholder="Password"
              aria-label="Password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoFocus
            />
            <button type="button" className="dz-iconbtn" onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}>
              {showPassword ? I.eyeOff : I.eye}
            </button>
          </div>

          {error ? <p className="dz-login-err" role="alert">{error}</p> : null}

          <button className="dz-btn dz-btn--main dz-btn--block" type="submit" disabled={submitting || !password}>
            {submitting ? 'Signing in…' : 'Sign in'}
          </button>
        </form>

        <Link to="/" className="dz-login-back">Back to the website</Link>
      </div>
    </main>
  )
}
