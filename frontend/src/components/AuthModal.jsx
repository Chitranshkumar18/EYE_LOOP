import { useState, useEffect } from 'react'
import { X, Mail, Lock, User, Phone, ArrowRight, ShieldCheck } from 'lucide-react'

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

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode)
      setError('')
    }
  }, [isOpen, initialMode])

  if (!isOpen) return null

  const resetFields = () => {
    setName('')
    setEmail('')
    setPhone('')
    setPassword('')
    setError('')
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
              }}
              className={`rounded-full py-2 text-xs font-semibold transition cursor-pointer ${
                mode === 'register' ? 'bg-white text-[#171614] shadow-sm' : 'text-[#6C665E]'
              }`}
            >
              Register
            </button>
          </div>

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
