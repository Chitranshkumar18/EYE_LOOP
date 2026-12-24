import { useEffect, useMemo, useState } from 'react'
import { SearchX, Plus } from 'lucide-react'
import { INITIAL_LISTINGS, PRESET_LOCATIONS } from './data/seedData'
import { calculateDistanceKm, formatDiopter, reverseGeocode } from './utils/geo'
import { getCurrentUserApi, logoutUserApi, mapBackendUser } from './utils/authApi'
import Navbar from './components/Navbar'
import Hero from './components/Hero'
import LocationBar from './components/LocationBar'
import FilterBar from './components/FilterBar'
import GlassCard from './components/GlassCard'
import RadarPreview from './components/RadarPreview'
import DetailModal from './components/DetailModal'
import AuthModal from './components/AuthModal'
import UploadModal from './components/UploadModal'
import ChatModal from './components/ChatModal'
import MyActivityDrawer from './components/MyActivityDrawer'
import UserProfileView from './components/UserProfileView'
import Footer from './components/Footer'
import Toast from './components/Toast'

const STORAGE_KEYS = {
  listings: 'ew_listings_v1',
  saved: 'ew_saved_v1',
  orders: 'ew_orders_v1',
  chats: 'ew_chats_v1',
  theme: 'ew_theme_v1',
}

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

export default function App() {
  // Persisted domain state
  const [listings, setListings] = useState(() => loadJson(STORAGE_KEYS.listings, INITIAL_LISTINGS))
  const [user, setUser] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [savedIds, setSavedIds] = useState(() => loadJson(STORAGE_KEYS.saved, []))
  const [orders, setOrders] = useState(() => loadJson(STORAGE_KEYS.orders, []))
  const [chats, setChats] = useState(() => loadJson(STORAGE_KEYS.chats, {}))
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.theme) === 'dark' ? 'dark' : 'light'
    } catch {
      return 'light'
    }
  })

  // Location & filters (defaults to 15 km range around Connaught Place)
  const [activeLocation, setActiveLocation] = useState(PRESET_LOCATIONS[0])
  const [radiusKm, setRadiusKm] = useState(15)
  const [isLocating, setIsLocating] = useState(false)
  const [category, setCategory] = useState('all')
  const [intent, setIntent] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState('nearest')

  // Modals & UI state
  const [selectedListingId, setSelectedListingId] = useState(null)
  const [authModal, setAuthModal] = useState({ open: false, mode: 'login', reason: '' })
  const [uploadOpen, setUploadOpen] = useState(false)
  const [editingListing, setEditingListing] = useState(null)
  const [txListingId, setTxListingId] = useState(null)
  const [activityDrawer, setActivityDrawer] = useState({ open: false, tab: 'saved' })
  const [profileView, setProfileView] = useState({ open: false, tab: 'listings' })
  const [pendingAction, setPendingAction] = useState(null)
  const [toast, setToast] = useState(null)

  // Close open modals on Escape key
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key !== 'Escape') return
      if (authModal.open) {
        setAuthModal({ open: false, mode: 'login', reason: '' })
        setPendingAction(null)
      } else if (uploadOpen) {
        setUploadOpen(false)
        setEditingListing(null)
      }
      else if (txListingId) setTxListingId(null)
      else if (selectedListingId) setSelectedListingId(null)
      else if (activityDrawer.open) setActivityDrawer((prev) => ({ ...prev, open: false }))
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [authModal.open, uploadOpen, txListingId, selectedListingId, activityDrawer.open])

  // Restore authenticated session from backend HttpOnly cookie
  useEffect(() => {
    let cancelled = false

    try {
      localStorage.removeItem('ew_users_v1')
      localStorage.removeItem('ew_current_user_v1')
    } catch {
      // Ignore storage errors
    }

    const restoreSession = async () => {
      try {
        const payload = await getCurrentUserApi()
        const rawUser = payload?.data?.user ?? payload?.data
        const mappedUser = mapBackendUser(rawUser)

        if (!cancelled) {
          setUser(mappedUser)
        }
      } catch {
        if (!cancelled) {
          setUser(null)
        }
      } finally {
        if (!cancelled) {
          setAuthLoading(false)
        }
      }
    }

    restoreSession()

    return () => {
      cancelled = true
    }
  }, [])

  // Persist changes to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.listings, JSON.stringify(listings))
    } catch {
      // Ignore quota errors for large base64 photos
    }
  }, [listings])

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.saved, JSON.stringify(savedIds))
  }, [savedIds])

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.orders, JSON.stringify(orders))
  }, [orders])

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.chats, JSON.stringify(chats))
  }, [chats])

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
    try {
      localStorage.setItem(STORAGE_KEYS.theme, theme)
    } catch {
      // Ignore storage errors
    }
  }, [theme])

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
  }

  const showToast = (message, tone = 'success') => {
    setToast({ message, tone })
    window.clearTimeout(window.__ewToastTimer)
    window.__ewToastTimer = window.setTimeout(() => setToast(null), 3200)
  }

  // Enrich listings with real Haversine distance from activeLocation
  const listingsWithDistance = useMemo(() => {
    return listings.map((item) => ({
      item,
      distanceKm: calculateDistanceKm(
        activeLocation.lat,
        activeLocation.lng,
        item.location.lat,
        item.location.lng
      ),
    }))
  }, [listings, activeLocation])

  const inRangeListings = useMemo(() => {
    if (radiusKm === 100) return listingsWithDistance
    return listingsWithDistance.filter((entry) => entry.distanceKm <= radiusKm)
  }, [listingsWithDistance, radiusKm])

  // Apply category, intent, search, and sort
  const filteredListings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const list = inRangeListings.filter(({ item }) => {
      if (category !== 'all' && item.category !== category) return false
      const itemIntents = item.intents?.length ? item.intents : [item.intent]
      if (intent !== 'all' && !itemIntents.includes(intent)) return false
      if (q) {
        const rxString = item.prescription
          ? `${formatDiopter(item.prescription.rightSph)} ${formatDiopter(item.prescription.leftSph)} ${formatDiopter(item.prescription.rightCyl)} ${formatDiopter(item.prescription.leftCyl)} ${item.prescription.pd}`
          : 'fashion non-prescription'
        const hay = `${item.title} ${item.company} ${item.description} ${item.location.area} ${item.condition} ${rxString}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    return [...list].sort((a, b) => {
      if (sortBy === 'nearest') return a.distanceKm - b.distanceKm
      if (sortBy === 'newest') return new Date(b.item.createdAt) - new Date(a.item.createdAt)
      if (sortBy === 'price-low') return a.item.price - b.item.price
      if (sortBy === 'price-high') return b.item.price - a.item.price
      return 0
    })
  }, [inRangeListings, category, intent, searchQuery, sortBy])

  const stats = useMemo(() => {
    const donateCount = inRangeListings.filter((e) => (e.item.intents?.length ? e.item.intents : [e.item.intent]).includes('donate') && e.item.status === 'available').length
    const exchangeCount = inRangeListings.filter((e) => (e.item.intents?.length ? e.item.intents : [e.item.intent]).includes('exchange') && e.item.status === 'available').length
    return { donateCount, exchangeCount }
  }, [inRangeListings])

  const selectedEntry = listingsWithDistance.find((e) => e.item.id === selectedListingId) || null
  const txEntry = listingsWithDistance.find((e) => e.item.id === txListingId) || null
  const savedListings = useMemo(
    () => listings.filter((item) => savedIds.includes(item.id)),
    [listings, savedIds]
  )
  const myListings = useMemo(
    () => (user ? listings.filter((item) => item.seller?.id === user.id) : []),
    [listings, user]
  )
  const myOrders = useMemo(
    () => (user ? orders.filter((o) => o.buyerName === user.name) : []),
    [orders, user]
  )
  const myChatHistory = useMemo(() => {
    if (!user) return []
    const suffix = `_${user.id}`
    return Object.entries(chats)
      .filter(([key, msgs]) => key.endsWith(suffix) && Array.isArray(msgs) && msgs.length > 0)
      .map(([chatKey, msgs]) => {
        const listingId = chatKey.slice(0, -suffix.length)
        const item = listings.find((l) => l.id === listingId)
        if (!item) return null
        return {
          chatKey,
          item,
          count: msgs.length,
          lastMessage: msgs[msgs.length - 1],
        }
      })
      .filter(Boolean)
      .sort(
        (a, b) =>
          new Date(b.lastMessage?.createdAt || 0) - new Date(a.lastMessage?.createdAt || 0)
      )
  }, [chats, listings, user])

  const hasActiveFilters =
    category !== 'all' || intent !== 'all' || searchQuery.trim() !== '' || sortBy !== 'nearest'

  const resetFilters = () => {
    setCategory('all')
    setIntent('all')
    setSearchQuery('')
    setSortBy('nearest')
  }

  // Smooth jump helper
  const handleJumpTo = (targetId) => {
    const scrollNow = () => {
      if (targetId === 'donate-filter') {
        setIntent('donate')
        setCategory('all')
        document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
        return
      }
      document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
    if (profileView.open) {
      setProfileView((prev) => ({ ...prev, open: false }))
      setTimeout(scrollNow, 60)
      return
    }
    scrollNow()
  }

  // Geolocation API handler
  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      showToast('Location services unavailable — pick a nearby area.', 'info')
      return
    }
    setIsLocating(true)
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude
        const lng = pos.coords.longitude
        const place = await reverseGeocode(lat, lng)
        setActiveLocation({
          id: 'gps',
          area: place.area,
          city: place.city,
          fullAddress: place.fullAddress,
          lat,
          lng,
        })
        setRadiusKm(15)
        setIsLocating(false)
        showToast(`Showing glasses within 15 km of ${place.fullAddress || place.area}.`)
      },
      () => {
        setIsLocating(false)
        showToast('Location access denied — using your selected neighborhood.', 'info')
      },
      { timeout: 6000 }
    )
  }

  // Auth-gated Upload
  const handleOpenUpload = () => {
    setEditingListing(null)
    if (!user) {
      setPendingAction({ type: 'upload' })
      setAuthModal({
        open: true,
        mode: 'register',
        reason: 'Create an account or sign in to upload your second-hand or fashion glasses.',
      })
      return
    }
    setUploadOpen(true)
  }

  // Auth-gated Buy / Exchange / Donate Claim
  const handlePrimaryAction = (item) => {
    if (item.status !== 'available') return
    if (!user) {
      setPendingAction({ type: 'transaction', listingId: item.id })
      setSelectedListingId(null)
      const verb =
        item.intent === 'donate'
          ? 'claim this free donation'
          : item.intent === 'exchange'
            ? 'propose an exchange'
            : 'buy these glasses'
      setAuthModal({
        open: true,
        mode: 'login',
        reason: `Sign in or register to ${verb} (${item.company} · ${item.title}).`,
      })
      return
    }
    setSelectedListingId(null)
    setTxListingId(item.id)
  }

  // Auth success handler — automatically resumes pending action!
  const handleAuthSuccess = (authedUser, provider = 'login') => {
    if (!authedUser) return
    setUser(authedUser)
    setAuthModal({ open: false, mode: 'login', reason: '' })
    const firstName = authedUser.name.split(' ')[0]
    showToast(
      provider === 'google'
        ? `Welcome, ${firstName}! Signed in with Google.`
        : `Signed in as ${firstName}.`
    )

    if (pendingAction?.type === 'upload') {
      setPendingAction(null)
      setUploadOpen(true)
    } else if (pendingAction?.type === 'transaction') {
      const targetId = pendingAction.listingId
      setPendingAction(null)
      setTxListingId(targetId)
    }
  }

  const handleLogout = async () => {
    try {
      await logoutUserApi()
    } catch (err) {
      if (err?.status !== 401) {
        showToast(err?.message || 'Could not sign out. Please try again.', 'error')
        return
      }
    }

    setUser(null)
    setPendingAction(null)
    setUploadOpen(false)
    setEditingListing(null)
    setTxListingId(null)
    setProfileView({ open: false, tab: 'listings' })
    showToast('You have signed out.', 'info')
  }

  const handleOpenProfile = (tab = 'listings') => {
    if (!user) {
      setAuthModal({
        open: true,
        mode: 'login',
        reason: 'Sign in to view your profile, listings, saved frames, and order history.',
      })
      return
    }
    setProfileView({ open: true, tab })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleUpdateProfile = (updates) => {
    if (!user) return
    const updatedUser = { ...user, ...updates }
    setUser(updatedUser)
    setListings((prev) =>
      prev.map((item) =>
        item.seller?.id === user.id
          ? {
              ...item,
              seller: {
                ...item.seller,
                name: updatedUser.name,
                initials: updatedUser.initials,
              },
            }
          : item
      )
    )
    showToast('Profile updated!')
  }

  const handleToggleSave = (id) => {
    setSavedIds((prev) => {
      const exists = prev.includes(id)
      showToast(exists ? 'Removed from saved frames.' : 'Saved to your shortlist.', exists ? 'info' : 'success')
      return exists ? prev.filter((x) => x !== id) : [...prev, id]
    })
  }

  const handleEditListing = (item) => {
    setSelectedListingId(null)
    setEditingListing(item)
    setUploadOpen(true)
  }

  const handleSaveListing = (savedListing) => {
    if (editingListing) {
      setListings((prev) =>
        prev.map((item) => (item.id === savedListing.id ? savedListing : item))
      )
      setEditingListing(null)
      setUploadOpen(false)
      showToast('Listing updated!')
      return
    }
    setListings((prev) => [savedListing, ...prev])
    setUploadOpen(false)
    setRadiusKm((r) => (r < 15 ? 15 : r))
    setCategory('all')
    setIntent('all')
    showToast(
      savedListing.category === 'fashion'
        ? 'Fashion glasses listed live!'
        : 'Prescription glasses listed with optical details!'
    )
    setTimeout(() => {
      document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 150)
  }

  const handleDeleteListing = (id) => {
    setListings((prev) => prev.filter((item) => item.id !== id))
    setSavedIds((prev) => prev.filter((x) => x !== id))
    showToast('Listing removed.', 'info')
  }

  const chatKey =
    txEntry && user ? `${txEntry.item.id}_${user.id}` : null

  const activeChatMessages = useMemo(() => {
    if (!txEntry || !user || !chatKey) return []
    const existing = chats[chatKey]
    if (existing && existing.length > 0) return existing
    const sellerName = txEntry.item.seller?.name || 'Seller'
    return [
      {
        id: `welcome-${txEntry.item.id}`,
        senderRole: 'seller',
        senderName: sellerName,
        text: `Hi ${user.name.split(' ')[0]}! Thanks for reaching out about my ${txEntry.item.company} ${txEntry.item.title}. Let me know if you have any questions or want to plan a meetup nearby.`,
        createdAt: new Date().toISOString(),
      },
    ]
  }, [chats, chatKey, txEntry, user])

  const handleSendChatMessage = (msg) => {
    if (!chatKey) return
    setChats((prev) => {
      const current = prev[chatKey]?.length ? prev[chatKey] : activeChatMessages
      return { ...prev, [chatKey]: [...current, msg] }
    })
  }

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#171614]">
      <Navbar
        user={user}
        authLoading={authLoading}
        activeLocation={activeLocation}
        radiusKm={radiusKm}
        savedCount={savedIds.length}
        myActivityCount={myListings.length + myOrders.length + myChatHistory.length}
        onOpenAuth={(mode, reason) => setAuthModal({ open: true, mode, reason })}
        onLogout={handleLogout}
        onOpenUpload={handleOpenUpload}
        onOpenActivity={(tab) => setActivityDrawer({ open: true, tab })}
        onOpenProfile={handleOpenProfile}
        onJumpTo={handleJumpTo}
        theme={theme}
        onToggleTheme={handleToggleTheme}
      />

      <main>
        {profileView.open && user ? (
          <UserProfileView
            user={user}
            initialTab={profileView.tab}
            myListings={myListings}
            savedListings={savedListings}
            orders={myOrders}
            chatHistory={myChatHistory}
            onBack={() => {
              setProfileView((prev) => ({ ...prev, open: false }))
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }}
            onUpdateProfile={handleUpdateProfile}
            onOpenUpload={handleOpenUpload}
            onEditListing={handleEditListing}
            onDeleteListing={handleDeleteListing}
            onSelectListing={(item) => setSelectedListingId(item.id)}
            onToggleSave={handleToggleSave}
            onOpenChat={(item) => setTxListingId(item.id)}
          />
        ) : (
          <>
        <Hero
          nearbyCount={inRangeListings.length}
          donateCount={stats.donateCount}
          exchangeCount={stats.exchangeCount}
          radiusKm={radiusKm}
          activeLocation={activeLocation}
          listingsWithDistance={listingsWithDistance}
          onSelectListing={(item) => setSelectedListingId(item.id)}
          onUseMyLocation={handleUseMyLocation}
          isLocating={isLocating}
          onExplore={() => handleJumpTo('catalog')}
          onOpenUpload={handleOpenUpload}
        />

        <LocationBar
          activeLocation={activeLocation}
          radiusKm={radiusKm}
          isLocating={isLocating}
          inRangeCount={inRangeListings.length}
          totalCount={listings.length}
          onSelectPreset={(loc) => {
            setActiveLocation(loc)
            showToast(`Location updated to ${loc.area}.`)
          }}
          onUseMyLocation={handleUseMyLocation}
          onChangeRadius={setRadiusKm}
        />

        <FilterBar
          category={category}
          intent={intent}
          searchQuery={searchQuery}
          sortBy={sortBy}
          onChangeCategory={setCategory}
          onChangeIntent={setIntent}
          onChangeSearch={setSearchQuery}
          onChangeSort={setSortBy}
          onReset={resetFilters}
          hasActiveFilters={hasActiveFilters}
        />

        {/* Listings Grid */}
        <section className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 lg:px-8">
          <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-2xl text-[#171614] sm:text-3xl">
              {category === 'prescription'
                ? 'Prescription Eyewear'
                : category === 'fashion'
                  ? 'Fashion & Sun Frames'
                  : 'Registered Glasses Nearby'}
            </h2>
            <p className="text-xs text-[#6C665E]">
              {filteredListings.length} result{filteredListings.length === 1 ? '' : 's'} · sorted by{' '}
              {sortBy === 'nearest'
                ? 'distance'
                : sortBy === 'newest'
                  ? 'newest'
                  : sortBy === 'price-low'
                    ? 'lowest price'
                    : 'highest price'}
            </p>
          </div>

          {filteredListings.length === 0 ? (
            <div className="rounded-[24px] border border-dashed border-[#D7CFC1] bg-white/70 px-6 py-16 text-center">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#F3F0EA] text-[#6C665E]">
                <SearchX className="h-5 w-5" />
              </span>
              <h3 className="mt-4 font-display text-2xl text-[#171614]">
                No glasses match this filter nearby
              </h3>
              <p className="mx-auto mt-1.5 max-w-md text-sm text-[#6C665E]">
                Try expanding your search radius beyond {radiusKm} km, clearing filters, or be the
                first in {activeLocation.area} to list a pair.
              </p>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
                {radiusKm !== 100 && (
                  <button
                    type="button"
                    onClick={() => setRadiusKm(100)}
                    className="rounded-full border border-[#CFC7B9] bg-white px-5 py-2 text-xs font-medium text-[#171614] hover:border-[#171614] cursor-pointer"
                  >
                    Show All Locations
                  </button>
                )}
                <button
                  type="button"
                  onClick={resetFilters}
                  className="rounded-full bg-[#171614] px-5 py-2 text-xs font-medium text-white cursor-pointer"
                >
                  Reset Filters
                </button>
                <button
                  type="button"
                  onClick={handleOpenUpload}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#22443A] px-5 py-2 text-xs font-medium text-white cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  List Your Glasses
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {filteredListings.map(({ item, distanceKm }) => (
                <GlassCard
                  key={item.id}
                  item={item}
                  distanceKm={distanceKm}
                  isSaved={savedIds.includes(item.id)}
                  isOwner={user?.id === item.seller?.id}
                  onToggleSave={handleToggleSave}
                  onSelect={(selected) => setSelectedListingId(selected.id)}
                  onPrimaryAction={handlePrimaryAction}
                />
              ))}
            </div>
          )}
        </section>

        {/* Interactive 10-15 km Radial Radar Section */}
        <RadarPreview
          activeLocation={activeLocation}
          radiusKm={radiusKm}
          listingsWithDistance={listingsWithDistance}
          onSelectListing={(item) => setSelectedListingId(item.id)}
        />
          </>
        )}
      </main>

      <Footer
        totalListings={listings.length}
        donateCount={listings.filter((l) => l.intent === 'donate').length}
        onOpenUpload={handleOpenUpload}
        onJumpTo={handleJumpTo}
      />

      {/* Modals & Drawers */}
      <DetailModal
        item={selectedEntry?.item || null}
        distanceKm={selectedEntry?.distanceKm ?? null}
        isSaved={selectedEntry ? savedIds.includes(selectedEntry.item.id) : false}
        isOwner={Boolean(selectedEntry && user?.id === selectedEntry.item.seller?.id)}
        user={user}
        onClose={() => setSelectedListingId(null)}
        onToggleSave={handleToggleSave}
        onPrimaryAction={handlePrimaryAction}
        onEditListing={handleEditListing}
      />

      <AuthModal
        isOpen={authModal.open}
        initialMode={authModal.mode}
        reason={authModal.reason}
        onClose={() => {
          setAuthModal({ open: false, mode: 'login', reason: '' })
          setPendingAction(null)
        }}
        onAuthSuccess={handleAuthSuccess}
      />

      <UploadModal
        isOpen={Boolean(uploadOpen && user)}
        user={user}
        activeLocation={activeLocation}
        editingListing={editingListing}
        onClose={() => {
          setUploadOpen(false)
          setEditingListing(null)
        }}
        onSubmit={handleSaveListing}
      />

      <ChatModal
        item={user ? txEntry?.item || null : null}
        distanceKm={txEntry?.distanceKm ?? null}
        user={user}
        messages={activeChatMessages}
        onClose={() => setTxListingId(null)}
        onSendMessage={handleSendChatMessage}
      />

      <MyActivityDrawer
        isOpen={activityDrawer.open}
        activeTab={activityDrawer.tab}
        user={user}
        myListings={myListings}
        savedListings={savedListings}
        orders={myOrders}
        onChangeTab={(tab) => setActivityDrawer((prev) => ({ ...prev, tab }))}
        onClose={() => setActivityDrawer((prev) => ({ ...prev, open: false }))}
        onDeleteListing={handleDeleteListing}
        onEditListing={handleEditListing}
        onSelectListing={(item) => setSelectedListingId(item.id)}
        onToggleSave={handleToggleSave}
        onOpenUpload={handleOpenUpload}
      />

      <Toast toast={toast} />
    </div>
  )
}
