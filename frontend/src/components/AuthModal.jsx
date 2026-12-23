import { useState, useEffect } from 'react'
import { X, Mail, Lock, User, Phone, ArrowRight, ShieldCheck, Loader2 } from 'lucide-react'

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || ''

function GoogleLogo() {
  return (
    <svg viewBox="0 0 24 24" className="h-4.5 w-4.5 shrink-0" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
      />
      <path
        fill="#34A853"
        d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 0 0 0 10.76l3.98-3.09z"
      />
      <path
        fill="#EA4335"
        d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
      />
    </svg>
  )
}

function loadGoogleScript() {
  return new Promise((resolve, reject) => {
    if (window.google?.accounts?.oauth2) {
      resolve()
      return
    }
    const existing = document.querySelector('script[src="https://accounts.google.com/gsi/client"]')
    if (existing) {
      existing.addEventListener('load', resolve, { once: true })
      existing.addEventListener('error', reject, { once: true })
      return
    }
    const script = document.createElement('script')
    script.src = 'https://accounts.google.com/gsi/client'
    script.async = true
    script.defer = true
    script.onload = resolve
    script.onerror = reject
    document.head.appendChild(script)
  })
}

function getInitials(fullName) {
  return fullName
    .trim()
    .split(/\s+/)
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
}

export default function AuthModal({
  isOpen,
  initialMode = 'login',
  reason = '',
  users,
  onClose,
  onAuthSuccess,
}) {
  const [mode, setMode] = useState(initialMode)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [googleLoading, setGoogleLoading] = useState(false)
  const [showGoogleFallback, setShowGoogleFallback] = useState(false)
  const [googleName, setGoogleName] = useState('')
  const [googleEmail, setGoogleEmail] = useState('')

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode)
      setError('')
      setGoogleLoading(false)
      setShowGoogleFallback(false)
    }
  }, [isOpen, initialMode])

  if (!isOpen) return null

  const resetFields = () => {
    setName('')
    setEmail('')
    setPhone('')
    setPassword('')
    setError('')
    setGoogleName('')
    setGoogleEmail('')
    setShowGoogleFallback(false)
  }

  const finishGoogleAuth = ({ fullName, userEmail, picture = null }) => {
    const cleanEmail = userEmail.trim().toLowerCase()
    const existing = users.find((u) => u.email.toLowerCase() === cleanEmail)
    if (existing) {
      resetFields()
      onAuthSuccess(existing, false)
      return
    }
    const safeName = fullName.trim() || cleanEmail.split('@')[0]
    const newUser = {
      id: `u-google-${Date.now()}`,
      name: safeName,
      email: cleanEmail,
      phone: '',
      password: '',
      initials: getInitials(safeName),
      avatarUrl: picture,
      authProvider: 'google',
      verified: true,
      rating: 5.0,
    }
    resetFields()
    onAuthSuccess(newUser, true)
  }

  const handleContinueWithGoogle = async () => {
    setError('')
    if (!GOOGLE_CLIENT_ID) {
      setShowGoogleFallback((prev) => !prev)
      return
    }
    setGoogleLoading(true)
    try {
      await loadGoogleScript()
      const client = window.google.accounts.oauth2.initTokenClient({
        client_id: GOOGLE_CLIENT_ID,
        scope: 'openid email profile',
        callback: async (tokenResponse) => {
          if (tokenResponse?.error) {
            setGoogleLoading(false)
            setError('Google sign-up was cancelled. Please try again.')
            return
          }
          try {
            const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
              headers: { Authorization: `Bearer ${tokenResponse.access_token}` },
            })
            if (!res.ok) throw new Error('Failed to fetch Google profile')
            const profile = await res.json()
            finishGoogleAuth({
              fullName: profile.name || '',
              userEmail: profile.email || '',
              picture: profile.picture || null,
            })
          } catch {
            setError('Unable to read your Google profile. Please try again.')
          } finally {
            setGoogleLoading(false)
          }
        },
        error_callback: () => {
          setGoogleLoading(false)
          setError('Google popup could not be opened. Check popup blockers and try again.')
        },
      })
      client.requestAccessToken()
    } catch {
      setGoogleLoading(false)
      setError('Could not load Google Sign-In. Please check your connection.')
    }
  }

  const handleGoogleFallbackSubmit = (e) => {
    e.preventDefault()
    setError('')
    const cleanEmail = googleEmail.trim().toLowerCase()
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Please enter a valid Google email address.')
      return
    }
    if (googleName.trim().length < 2) {
      setError('Please enter your name.')
      return
    }
    finishGoogleAuth({ fullName: googleName, userEmail: cleanEmail })
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    setError('')

    const cleanEmail = email.trim().toLowerCase()
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setError('Please enter a valid email address.')
      return
    }
    if (password.length < 4) {
      setError('Password must be at least 4 characters.')
      return
    }

    if (mode === 'register') {
      if (name.trim().length < 2) {
        setError('Please enter your full name.')
        return
      }
      const exists = users.find((u) => u.email.toLowerCase() === cleanEmail)
      if (exists) {
        setError('An account with this email already exists. Please sign in.')
        return
      }
      const initials = name
        .trim()
        .split(/\s+/)
        .map((p) => p[0])
        .slice(0, 2)
        .join('')
        .toUpperCase()
      const newUser = {
        id: `u-${Date.now()}`,
        name: name.trim(),
        email: cleanEmail,
        phone: phone.trim(),
        password,
        initials,
        verified: true,
        rating: 5.0,
      }
      resetFields()
      onAuthSuccess(newUser, true)
      return
    }

    // Login flow
    const existing = users.find((u) => u.email.toLowerCase() === cleanEmail)
    if (!existing) {
      setError('No account found with this email. Try registering or use the demo account below.')
      return
    }
    if (existing.password !== password) {
      setError('Incorrect password. Please try again.')
      return
    }
    resetFields()
    onAuthSuccess(existing, false)
  }

  const handleDemoLogin = () => {
    const demoUser =
      users.find((u) => u.email === 'demo@eyewallah.in') || {
        id: 'u-demo',
        name: 'Aarav Sharma',
        email: 'demo@eyewallah.in',
        phone: '+91 98100 12345',
        password: 'demo',
        initials: 'AS',
        verified: true,
        rating: 4.9,
      }
    resetFields()
    onAuthSuccess(demoUser, false, true)
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#171614]/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={mode === 'login' ? 'Sign in' : 'Create account'}
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-in relative w-full max-w-md overflow-hidden rounded-t-[28px] border border-[#E6E1D8] bg-[#FAF8F5] shadow-2xl sm:rounded-[28px]"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close authentication modal"
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full border border-[#E2DCD1] bg-white text-[#171614] transition hover:bg-[#F3F0EA] cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="p-6 sm:p-8">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#22443A]">
            EYE LOOP
          </p>
          <h2 className="mt-1 font-display text-3xl text-[#171614]">
            {mode === 'login' ? 'Welcome back' : 'Create your account'}
          </h2>

          {reason && (
            <div className="mt-3 flex items-start gap-2 rounded-xl border border-[#D4E2DC] bg-[#EEF3F1] px-3.5 py-2.5 text-xs text-[#1F4A3D]">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{reason}</span>
            </div>
          )}

          {/* Mode Toggle */}
          <div className="mt-5 grid grid-cols-2 rounded-full border border-[#E6E1D8] bg-[#F1EDE5] p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login')
                setError('')
                setShowGoogleFallback(false)
              }}
              className={`rounded-full py-2 text-xs font-semibold transition cursor-pointer ${
                mode === 'login' ? 'bg-white text-[#171614] shadow-sm' : 'text-[#6C665E]'
              }`}
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register')
                setError('')
                setShowGoogleFallback(false)
              }}
              className={`rounded-full py-2 text-xs font-semibold transition cursor-pointer ${
                mode === 'register' ? 'bg-white text-[#171614] shadow-sm' : 'text-[#6C665E]'
              }`}
            >
              Register
            </button>
          </div>

          {/* Continue with Google (Registration) */}
          {mode === 'register' && (
            <div className="mt-4">
              <button
                type="button"
                onClick={handleContinueWithGoogle}
                disabled={googleLoading}
                className="flex h-11 w-full items-center justify-center gap-2.5 rounded-full border border-[#D8D1C4] bg-white text-sm font-medium text-[#171614] transition hover:border-[#171614]/40 hover:bg-[#FAF8F5] disabled:opacity-60 cursor-pointer"
              >
                {googleLoading ? (
                  <Loader2 className="h-4.5 w-4.5 animate-spin text-[#22443A]" />
                ) : (
                  <GoogleLogo />
                )}
                <span>{googleLoading ? 'Connecting to Google…' : 'Continue with Google'}</span>
              </button>

              {showGoogleFallback && !GOOGLE_CLIENT_ID && (
                <form
                  onSubmit={handleGoogleFallbackSubmit}
                  className="mt-3 space-y-2.5 rounded-2xl border border-[#DFD8CB] bg-white p-3.5"
                >
                  <p className="text-[11px] leading-relaxed text-[#6C665E]">
                    Preview Google registration (add <code className="font-mono text-[#22443A]">VITE_GOOGLE_CLIENT_ID</code> in <code className="font-mono text-[#22443A]">frontend/.env</code> for live OAuth popup).
                  </p>
                  <input
                    type="text"
                    value={googleName}
                    onChange={(e) => setGoogleName(e.target.value)}
                    placeholder="Google Full Name"
                    required
                    className="h-9 w-full rounded-lg border border-[#DDD6C9] bg-[#FAF8F5] px-3 text-xs text-[#171614] focus:border-[#22443A] focus:outline-none"
                  />
                  <input
                    type="email"
                    value={googleEmail}
                    onChange={(e) => setGoogleEmail(e.target.value)}
                    placeholder="you@gmail.com"
                    required
                    className="h-9 w-full rounded-lg border border-[#DDD6C9] bg-[#FAF8F5] px-3 text-xs text-[#171614] focus:border-[#22443A] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="flex h-9 w-full items-center justify-center rounded-full bg-[#22443A] text-xs font-medium text-[#FAF8F5] transition hover:bg-[#18322B] cursor-pointer"
                  >
                    Continue as Google User
                  </button>
                </form>
              )}

              <div className="mt-4 flex items-center gap-3 text-[11px] text-[#8C857B]">
                <span className="h-px flex-1 bg-[#E6E1D8]" />
                <span>or register with email</span>
                <span className="h-px flex-1 bg-[#E6E1D8]" />
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
            {mode === 'register' && (
              <div>
                <label className="mb-1 block text-xs font-medium text-[#4F4A43]">Full Name</label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8C857B]" />
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Chitransh Kumar"
                    required
                    className="h-11 w-full rounded-xl border border-[#DDD6C9] bg-white pl-10 pr-3.5 text-sm text-[#171614] focus:border-[#22443A] focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-medium text-[#4F4A43]">Email Address</label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8C857B]" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  className="h-11 w-full rounded-xl border border-[#DDD6C9] bg-white pl-10 pr-3.5 text-sm text-[#171614] focus:border-[#22443A] focus:outline-none"
                />
              </div>
            </div>

            {mode === 'register' && (
              <div>
                <label className="mb-1 block text-xs font-medium text-[#4F4A43]">
                  Phone <span className="text-[#8C857B]">(optional for local pickup)</span>
                </label>
                <div className="relative">
                  <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8C857B]" />
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98100 XXXXX"
                    className="h-11 w-full rounded-xl border border-[#DDD6C9] bg-white pl-10 pr-3.5 text-sm text-[#171614] focus:border-[#22443A] focus:outline-none"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="mb-1 block text-xs font-medium text-[#4F4A43]">Password</label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8C857B]" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="h-11 w-full rounded-xl border border-[#DDD6C9] bg-white pl-10 pr-3.5 text-sm text-[#171614] focus:border-[#22443A] focus:outline-none"
                />
              </div>
            </div>

            {error && (
              <p className="rounded-xl bg-[#FBF1F1] px-3 py-2 text-xs font-medium text-[#8C3B3B]">
                {error}
              </p>
            )}

            <button
              type="submit"
              className="mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#22443A] text-sm font-medium text-[#FAF8F5] transition hover:bg-[#18322B] cursor-pointer"
            >
              {mode === 'login' ? 'Sign in to EYE LOOP' : 'Create Free Account'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-4 flex items-center gap-3 text-[11px] text-[#8C857B]">
            <span className="h-px flex-1 bg-[#E6E1D8]" />
            <span>or quick preview</span>
            <span className="h-px flex-1 bg-[#E6E1D8]" />
          </div>

          <button
            type="button"
            onClick={handleDemoLogin}
            className="mt-3 flex h-10 w-full items-center justify-center rounded-full border border-[#D8D1C4] bg-white text-xs font-medium text-[#171614] transition hover:border-[#171614] cursor-pointer"
          >
            Continue as Demo Member (Aarav Sharma)
          </button>
        </div>
      </div>
    </div>
  )
}
