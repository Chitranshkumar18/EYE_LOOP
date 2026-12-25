import { useState } from 'react'
import { MapPin, Plus, Heart, Menu, X, User, LogOut, Package, Sparkles, Sun, Moon, ShoppingBag, Loader2, MessageCircle } from 'lucide-react'

export default function Navbar({
  user,
  authLoading = false,
  activeLocation,
  radiusKm,
  savedCount,
  myActivityCount,
  unreadChatCount = 0,
  activeNav = 'home',
  onGoHome,
  onOpenAuth,
  onLogout,
  onOpenUpload,
  onOpenActivity,
  onOpenProfile,
  onOpenChats,
  onJumpTo,
  theme = 'light',
  onToggleTheme,
}) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)

  const navLinks = [
    { label: 'Explore', id: 'Home' },
    { label: 'Nearby Radar', id: 'nearby-radar' },
    { label: 'Donate', id: 'donate-filter' },
  ]

  return (
    <header className="sticky top-0 z-40 border-b border-[#E6E1D8]/80 bg-[#FAF8F5]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:h-[72px] sm:gap-3 sm:px-6 lg:px-8">
        {/* Brand */}
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault()
            setMobileOpen(false)
            setUserMenuOpen(false)
            if (onGoHome) onGoHome()
            else window.scrollTo({ top: 0, behavior: 'smooth' })
          }}
          className="flex items-center gap-2 sm:gap-2.5 shrink-0"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#171614] text-[#FAF8F5] shadow-sm sm:h-9 sm:w-9">
            {/* Minimalist eyeglasses brand mark */}
            <svg viewBox="0 0 28 14" className="h-3 w-5 sm:h-3.5 sm:w-6" fill="none" stroke="currentColor" strokeWidth="1.9">
              <circle cx="7" cy="7" r="4.5" />
              <circle cx="21" cy="7" r="4.5" />
              <path d="M11.5 6.8 Q14 4.8 16.5 6.8" strokeLinecap="round" />
            </svg>
          </span>
          <div className="flex flex-col leading-none">
            <span className="whitespace-nowrap text-sm font-semibold tracking-[0.14em] text-[#171614] sm:text-[15px]">
              EYE LOOP
            </span>
            <span className="mt-0.5 hidden whitespace-nowrap text-[10px] tracking-[0.12em] uppercase text-[#6C665E] sm:block">
              Optical Exchange
            </span>
          </div>
        </a>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary navigation">
          {navLinks.map((item) => {
            const isActive = activeNav === item.id
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onJumpTo(item.id)}
                className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#EEF3F1] text-[#22443A]'
                    : 'text-[#56514A] hover:bg-[#F3F0EA] hover:text-[#171614]'
                }`}
              >
                {item.label}
              </button>
            )
          })}
        </nav>

        {/* Right Actions */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2 lg:gap-2.5">
          {/* Chat button (between Donate and theme toggle icon) */}
          <button
            type="button"
            onClick={onOpenChats}
            aria-label="Chats"
            aria-current={activeNav === 'chats' ? 'page' : undefined}
            title="Chats"
            className={`relative flex h-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 text-sm font-medium transition sm:px-3 cursor-pointer ${
              activeNav === 'chats'
                ? 'border-[#22443A] bg-[#EEF3F1] text-[#22443A]'
                : 'border-[#E2DCD1] bg-white text-[#3C3833] hover:border-[#22443A]/40 hover:text-[#171614]'
            }`}
          >
            <MessageCircle className="h-4 w-4 text-[#22443A]" />
            <span className="hidden sm:inline">Chat</span>
            {user && unreadChatCount > 0 && (
              <span className="flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#22443A] px-1 text-[10px] font-semibold text-white">
                {unreadChatCount}
              </span>
            )}
          </button>

          {/* Theme toggle button (placed between Donate and location badge) */}
          <button
            type="button"
            onClick={onToggleTheme}
            title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E2DCD1] bg-white text-[#3C3833] transition hover:border-[#22443A]/40 hover:text-[#171614] cursor-pointer"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 text-[#E2B078]" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>

          {/* Location badge */}
          <button
            type="button"
            onClick={() => onJumpTo('location-bar')}
            className="hidden shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[#E2DCD1] bg-white px-3 py-1.5 text-xs font-medium text-[#3C3833] transition hover:border-[#22443A]/40 xl:flex cursor-pointer"
            title="Change location & distance radius"
          >
            <MapPin className="h-3.5 w-3.5 text-[#22443A]" />
            <span className="max-w-[115px] truncate">
              {activeLocation.isDefault ? 'All Locations' : activeLocation.area}
            </span>
            <span className="text-[#B8B0A3]">·</span>
            <span className="font-mono text-[11px] text-[#22443A]">
              {radiusKm === 100 ? 'All' : `${radiusKm} km`}
            </span>
          </button>

          {/* Saved button */}
          <button
            type="button"
            onClick={() => onOpenActivity('saved')}
            className="relative hidden h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E2DCD1] bg-white text-[#3C3833] transition hover:border-[#171614]/30 hover:text-[#171614] sm:flex cursor-pointer"
            aria-label="Saved glasses"
          >
            <Heart className="h-4 w-4" />
            {savedCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#22443A] px-1 text-[10px] font-semibold text-white">
                {savedCount}
              </span>
            )}
          </button>

          {/* Auth / User dropdown */}
          {authLoading ? (
            <div className="hidden items-center gap-1.5 rounded-full border border-[#E2DCD1] bg-white px-3.5 py-2 text-xs font-medium text-[#6C665E] sm:inline-flex">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#22443A]" />
              <span>Checking…</span>
            </div>
          ) : user ? (
            <div className="relative hidden sm:block">
              <button
                type="button"
                onClick={() => setUserMenuOpen((prev) => !prev)}
                className={`flex items-center gap-2 rounded-full border py-1 pl-1.5 pr-3 text-sm font-medium transition cursor-pointer ${
                  activeNav === 'profile'
                    ? 'border-[#22443A] bg-[#EEF3F1] text-[#22443A]'
                    : 'border-[#E2DCD1] bg-white text-[#171614] hover:border-[#171614]/30'
                }`}
              >
                <span className="flex h-7 w-7 items-center justify-center overflow-hidden rounded-full bg-[#22443A] text-xs font-semibold text-[#FAF8F5]">
                  {user.avatarUrl ? (
                    <img src={user.avatarUrl} alt={user.name} className="h-full w-full object-cover" />
                  ) : (
                    user.initials
                  )}
                </span>
                <span className="max-w-[96px] truncate">{user.name.split(' ')[0]}</span>
              </button>

              {userMenuOpen && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setUserMenuOpen(false)}
                  />
                  <div className="animate-modal-in absolute right-0 z-20 mt-2 w-56 rounded-2xl border border-[#E6E1D8] bg-white p-2 shadow-xl shadow-[#171614]/8">
                    <div className="border-b border-[#EFEBE4] px-3 py-2.5">
                      <p className="text-sm font-semibold text-[#171614] truncate">{user.name}</p>
                      <p className="text-xs text-[#6C665E] truncate">{user.email}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false)
                        onOpenProfile?.('listings')
                      }}
                      className="mt-1 flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm text-[#3C3833] transition hover:bg-[#F5F2EC] cursor-pointer"
                    >
                      <User className="h-4 w-4 text-[#22443A]" />
                      My Profile
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false)
                        onOpenProfile?.('listings')
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm text-[#3C3833] transition hover:bg-[#F5F2EC] cursor-pointer"
                    >
                      <Package className="h-4 w-4 text-[#22443A]" />
                      My Listings
                      {myActivityCount > 0 && (
                        <span className="ml-auto rounded-full bg-[#F3F0EA] px-2 py-0.5 text-[11px] font-medium text-[#171614]">
                          {myActivityCount}
                        </span>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false)
                        onOpenProfile?.('saved')
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm text-[#3C3833] transition hover:bg-[#F5F2EC] cursor-pointer"
                    >
                      <Heart className="h-4 w-4 text-[#A66E38]" />
                      Saved Frames
                      <span className="ml-auto text-xs text-[#6C665E]">{savedCount}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false)
                        onOpenProfile?.('orders')
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm text-[#3C3833] transition hover:bg-[#F5F2EC] cursor-pointer"
                    >
                      <ShoppingBag className="h-4 w-4 text-[#22443A]" />
                      Order History
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false)
                        onLogout()
                      }}
                      className="mt-1 flex w-full items-center gap-2.5 rounded-xl border-t border-[#EFEBE4] px-3 py-2 pt-2.5 text-left text-sm text-[#8C3B3B] transition hover:bg-[#FBF3F3] cursor-pointer"
                    >
                      <LogOut className="h-4 w-4" />
                      Sign out
                    </button>
                  </div>
                </>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onOpenAuth('login', 'Sign in to buy, exchange, claim donations, or upload your eyewear.')}
              className="hidden items-center gap-1.5 rounded-full border border-[#D8D1C4] bg-white px-4 py-2 text-sm font-medium text-[#171614] transition hover:border-[#171614] sm:inline-flex cursor-pointer"
            >
              <User className="h-3.5 w-3.5" />
              Sign in
            </button>
          )}

          {/* Primary Upload CTA */}
          <button
            type="button"
            onClick={onOpenUpload}
            aria-label="List Glasses"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-[#22443A] text-sm font-medium text-[#FAF8F5] shadow-sm transition hover:bg-[#18322B] sm:w-auto sm:px-4 cursor-pointer"
          >
            <Plus className="h-4 w-4 shrink-0" />
            <span className="hidden sm:inline">List Glasses</span>
          </button>

          {/* Mobile / Tablet Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E2DCD1] bg-white text-[#171614] lg:hidden cursor-pointer"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile / Tablet Dropdown */}
      {mobileOpen && (
        <div className="border-t border-[#E6E1D8] bg-[#FAF8F5] px-4 py-4 lg:hidden">
          <div className="flex flex-col gap-1">
            {navLinks.map((item) => {
              const isActive = activeNav === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => {
                    setMobileOpen(false)
                    onJumpTo(item.id)
                  }}
                  className={`rounded-xl px-3 py-2.5 text-left text-sm font-medium transition ${
                    isActive
                      ? 'bg-[#EEF3F1] text-[#22443A]'
                      : 'text-[#171614] hover:bg-[#EFECE5]'
                  }`}
                >
                  {item.label}
                </button>
              )
            })}
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false)
                onJumpTo('location-bar')
              }}
              className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[#22443A] hover:bg-[#EFECE5]"
            >
              <MapPin className="h-4 w-4" />
              {activeLocation.isDefault
                ? activeLocation.area
                : `${activeLocation.area} · Within ${radiusKm === 100 ? 'All' : `${radiusKm} km`}`}
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false)
                onOpenActivity('saved')
              }}
              className="flex items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm font-medium text-[#171614] hover:bg-[#EFECE5] sm:hidden"
            >
              <span className="flex items-center gap-2">
                <Heart className="h-4 w-4 text-[#A66E38]" />
                Saved Frames
              </span>
              <span className="text-xs text-[#6C665E]">{savedCount}</span>
            </button>
          </div>

          <div className="mt-3 border-t border-[#E6E1D8] pt-3">
            {authLoading ? (
              <div className="flex items-center justify-center gap-2 rounded-full border border-[#E2DCD1] bg-white py-2.5 text-xs font-medium text-[#6C665E]">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#22443A]" />
                <span>Checking session…</span>
              </div>
            ) : user ? (
              <div className="flex flex-col gap-2">
                <div className="flex items-center gap-2.5 px-3 py-1">
                  <span className="flex h-8 w-8 items-center justify-center overflow-hidden rounded-full bg-[#22443A] text-xs font-semibold text-white">
                    {user.avatarUrl ? (
                      <img src={user.avatarUrl} alt={user.name} className="h-full w-full object-cover" />
                    ) : (
                      user.initials
                    )}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#171614]">{user.name}</p>
                    <p className="truncate text-xs text-[#6C665E]">{user.email}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false)
                    onOpenChats?.()
                  }}
                  className="flex items-center justify-between rounded-xl bg-white px-3 py-2.5 text-sm font-medium text-[#171614] border border-[#E6E1D8]"
                >
                  <span className="flex items-center gap-2">
                    <MessageCircle className="h-4 w-4 text-[#22443A]" />
                    Chats
                  </span>
                  {unreadChatCount > 0 && (
                    <span className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#22443A] px-1.5 text-[10px] font-semibold text-white">
                      {unreadChatCount}
                    </span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false)
                    onOpenProfile?.('listings')
                  }}
                  className="flex items-center gap-2 rounded-xl bg-white px-3 py-2.5 text-sm font-medium text-[#171614] border border-[#E6E1D8]"
                >
                  <Sparkles className="h-4 w-4 text-[#22443A]" />
                  My Profile (Listings, Saved & Orders)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false)
                    onLogout()
                  }}
                  className="flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-[#8C3B3B] hover:bg-[#FBF3F3]"
                >
                  <LogOut className="h-4 w-4" />
                  Sign out
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false)
                    onOpenAuth('login', 'Sign in to buy, exchange, donate, or list your glasses.')
                  }}
                  className="rounded-full border border-[#D8D1C4] bg-white py-2.5 text-sm font-medium text-[#171614]"
                >
                  Sign in
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false)
                    onOpenAuth('register', 'Create your free EYE LOOP account to get started.')
                  }}
                  className="rounded-full bg-[#171614] py-2.5 text-sm font-medium text-[#FAF8F5]"
                >
                  Register
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  )
}
