import { useState, useEffect, useRef } from 'react'
import {
  X,
  Mail,
  Lock,
  User,
  Phone,
  ArrowRight,
  ShieldCheck,
  Loader2,
  CheckCircle2,
} from 'lucide-react'
import {
  googleAuthApi,
  loginUserApi,
  mapBackendUser,
  registerUserApi,
} from '../utils/authApi'

const GOOGLE_CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim()
const GSI_SCRIPT_SRC = 'https://accounts.google.com/gsi/client'

function loadGoogleScript() {
  return new Promise((resolve, reject) => {
    if (window.google?.accounts?.id) {
      resolve()
      return
    }

    const existing = document.querySelector(`script[src="${GSI_SCRIPT_SRC}"]`)
    if (existing) {
      if (existing.dataset.loaded === 'true') {
        resolve()
        return
      }
      existing.addEventListener('load', () => resolve(), { once: true })
      existing.addEventListener(
        'error',
        () => reject(new Error('Failed to load Google Sign-In script.')),
        { once: true }
      )
      return
    }

    const script = document.createElement('script')
    script.src = GSI_SCRIPT_SRC
    script.async = true
    script.defer = true
    script.onload = () => {
      script.dataset.loaded = 'true'
      resolve()
    }
    script.onerror = () => reject(new Error('Failed to load Google Sign-In script.'))
    document.head.appendChild(script)
  })
}

export default function AuthModal({
  isOpen,
  initialMode = 'login',
  reason = '',
  onClose,
  onAuthSuccess,
}) {
  const [mode, setMode] = useState(initialMode)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [googleError, setGoogleError] = useState('')

  const googleButtonRef = useRef(null)
  const busyRef = useRef(false)
  const onAuthSuccessRef = useRef(onAuthSuccess)

  useEffect(() => {
    onAuthSuccessRef.current = onAuthSuccess
  }, [onAuthSuccess])

  const resetFields = () => {
    setName('')
    setEmail('')
    setPhone('')
    setPassword('')
    setError('')
    setSuccessMessage('')
    setGoogleError('')
  }

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode)
      setError('')
      setSuccessMessage('')
      setGoogleError('')
      setIsSubmitting(false)
      setGoogleLoading(false)
      busyRef.current = false
    }
  }, [isOpen, initialMode])

  useEffect(() => {
    if (!isOpen) return

    if (!GOOGLE_CLIENT_ID) {
      setGoogleError(
        'Google Sign-In is not configured. Missing VITE_GOOGLE_CLIENT_ID.'
      )
      return
    }

    let cancelled = false

    const setupGoogleButton = async () => {
      try {
        await loadGoogleScript()
        if (cancelled || !window.google?.accounts?.id || !googleButtonRef.current) {
          return
        }

        setGoogleError('')

        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: async (response) => {
            if (busyRef.current) return

            const credential = response?.credential
            if (!credential || typeof credential !== 'string') {
              setError('Google did not return a valid ID token. Please try again.')
              return
            }

            busyRef.current = true
            setGoogleLoading(true)
            setError('')
            setSuccessMessage('')

            try {
              const payload = await googleAuthApi(credential)
              const rawUser = payload?.data?.user ?? payload?.data
              const mappedUser = mapBackendUser(rawUser)

              if (!mappedUser) {
                throw new Error(
                  'Authentication succeeded, but valid user details were not returned.'
                )
              }

              resetFields()
              onAuthSuccessRef.current(mappedUser, 'google')
            } catch (err) {
              setError(err?.message || 'Google authentication failed.')
            } finally {
              busyRef.current = false
              setGoogleLoading(false)
            }
          },
        })

        const container = googleButtonRef.current
        container.innerHTML = ''
        const buttonWidth = Math.min(
          Math.max(container.offsetWidth || 320, 220),
          400
        )

        window.google.accounts.id.renderButton(container, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          shape: 'pill',
          text: mode === 'register' ? 'signup_with' : 'continue_with',
          width: buttonWidth,
          logo_alignment: 'center',
        })
      } catch {
        if (!cancelled) {
          setGoogleError(
            'Could not load Google Sign-In. Please check your connection.'
          )
        }
      }
    }

    setupGoogleButton()

    return () => {
      cancelled = true
    }
  }, [isOpen, mode])

  if (!isOpen) return null

  const isBusy = isSubmitting || googleLoading

  const handleClose = () => {
    if (isBusy) return
    onClose()
  }

  const handleSwitchMode = (nextMode) => {
    if (isBusy) return
    setMode(nextMode)
    setError('')
    setSuccessMessage('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (busyRef.current || isBusy) return

    setError('')
    setSuccessMessage('')

    const cleanEmail = email.trim().toLowerCase()
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

    if (!emailRegex.test(cleanEmail)) {
      setError('Please enter a valid email address.')
      return
    }

    if (mode === 'register') {
      const cleanName = name.trim()
      const cleanPhone = phone.trim()

      if (cleanName.length < 2) {
        setError('Please enter your full name.')
        return
      }
      if (password.length < 8) {
        setError('Password must be at least 8 characters.')
        return
      }
      if (cleanPhone && !/^\d{10}$/.test(cleanPhone)) {
        setError('Phone number must be exactly 10 digits.')
        return
      }

      busyRef.current = true
      setIsSubmitting(true)

      try {
        await registerUserApi({
          fullname: cleanName,
          email: cleanEmail,
          password,
          phone: cleanPhone || undefined,
        })

        // Backend register endpoint does not create an authenticated session cookie.
        setName('')
        setPhone('')
        setPassword('')
        setMode('login')
        setSuccessMessage(
          'Account created successfully! Please sign in with your email and password.'
        )
      } catch (err) {
        setError(err?.message || 'Registration failed. Please try again.')
      } finally {
        busyRef.current = false
        setIsSubmitting(false)
      }
      return
    }

    if (!password) {
      setError('Please enter your password.')
      return
    }

    busyRef.current = true
    setIsSubmitting(true)

    try {
      const payload = await loginUserApi({
        email: cleanEmail,
        password,
      })

      const rawUser = payload?.data?.user ?? payload?.data
      const mappedUser = mapBackendUser(rawUser)

      if (!mappedUser) {
        throw new Error(
          'Login succeeded, but valid user details were not returned.'
        )
      }

      resetFields()
      onAuthSuccess(mappedUser, 'login')
    } catch (err) {
      setError(err?.message || 'Sign in failed. Please try again.')
    } finally {
      busyRef.current = false
      setIsSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#171614]/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={handleClose}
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
          onClick={handleClose}
          disabled={isBusy}
          aria-label="Close authentication modal"
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full border border-[#E2DCD1] bg-white text-[#171614] transition hover:bg-[#F3F0EA] disabled:opacity-50 cursor-pointer"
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
              disabled={isBusy}
              onClick={() => handleSwitchMode('login')}
              className={`rounded-full py-2 text-xs font-semibold transition cursor-pointer disabled:opacity-60 ${
                mode === 'login' ? 'bg-white text-[#171614] shadow-sm' : 'text-[#6C665E]'
              }`}
            >
              Sign in
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => handleSwitchMode('register')}
              className={`rounded-full py-2 text-xs font-semibold transition cursor-pointer disabled:opacity-60 ${
                mode === 'register' ? 'bg-white text-[#171614] shadow-sm' : 'text-[#6C665E]'
              }`}
            >
              Register
            </button>
          </div>

          {/* Google Sign-In (GIS ID Token flow) */}
          <div className="mt-4">
            <div className="relative flex min-h-[44px] w-full items-center justify-center">
              <div
                ref={googleButtonRef}
                className={`flex w-full justify-center ${
                  googleLoading ? 'pointer-events-none opacity-50' : ''
                }`}
              />
              {googleLoading && (
                <div className="absolute inset-0 flex items-center justify-center gap-2 rounded-full bg-white/85 text-xs font-medium text-[#171614]">
                  <Loader2 className="h-4 w-4 animate-spin text-[#22443A]" />
                  <span>Signing in with Google…</span>
                </div>
              )}
            </div>

            {googleError && (
              <p className="mt-2 rounded-xl bg-[#FBF1F1] px-3 py-2 text-xs font-medium text-[#8C3B3B]">
                {googleError}
              </p>
            )}

            <div className="mt-4 flex items-center gap-3 text-[11px] text-[#8C857B]">
              <span className="h-px flex-1 bg-[#E6E1D8]" />
              <span>
                {mode === 'register' ? 'or register with email' : 'or sign in with email'}
              </span>
              <span className="h-px flex-1 bg-[#E6E1D8]" />
            </div>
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
                    disabled={isBusy}
                    required
                    className="h-11 w-full rounded-xl border border-[#DDD6C9] bg-white pl-10 pr-3.5 text-sm text-[#171614] focus:border-[#22443A] focus:outline-none disabled:opacity-60"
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
                  disabled={isBusy}
                  required
                  className="h-11 w-full rounded-xl border border-[#DDD6C9] bg-white pl-10 pr-3.5 text-sm text-[#171614] focus:border-[#22443A] focus:outline-none disabled:opacity-60"
                />
              </div>
            </div>

            {mode === 'register' && (
              <div>
                <label className="mb-1 block text-xs font-medium text-[#4F4A43]">
                  Phone <span className="text-[#8C857B]">(optional, 10 digits)</span>
                </label>
                <div className="relative">
                  <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8C857B]" />
                  <input
                    type="tel"
                    inputMode="numeric"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="9810012345"
                    disabled={isBusy}
                    className="h-11 w-full rounded-xl border border-[#DDD6C9] bg-white pl-10 pr-3.5 text-sm text-[#171614] focus:border-[#22443A] focus:outline-none disabled:opacity-60"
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
                  disabled={isBusy}
                  required
                  className="h-11 w-full rounded-xl border border-[#DDD6C9] bg-white pl-10 pr-3.5 text-sm text-[#171614] focus:border-[#22443A] focus:outline-none disabled:opacity-60"
                />
              </div>
            </div>

            {successMessage && (
              <div className="flex items-start gap-2 rounded-xl border border-[#D4E2DC] bg-[#EEF3F1] px-3 py-2 text-xs font-medium text-[#1F4A3D]">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{successMessage}</span>
              </div>
            )}

            {error && (
              <p className="rounded-xl bg-[#FBF1F1] px-3 py-2 text-xs font-medium text-[#8C3B3B]">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={isBusy}
              className="mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#22443A] text-sm font-medium text-[#FAF8F5] transition hover:bg-[#18322B] disabled:opacity-60 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>
                    {mode === 'login' ? 'Signing in…' : 'Creating account…'}
                  </span>
                </>
              ) : (
                <>
                  <span>
                    {mode === 'login' ? 'Sign in to EYE LOOP' : 'Create Free Account'}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
