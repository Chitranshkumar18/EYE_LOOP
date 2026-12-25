import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { SearchX, Plus, Loader2, Trash2, CheckCircle2 } from 'lucide-react'
import { calculateDistanceKm, formatDiopter, reverseGeocode } from './utils/geo'
import { getCurrentUserApi, logoutUserApi, mapBackendUser } from './utils/authApi'
import {
  getAllListingsApi,
  getListingByIdApi,
  getMyListingsApi,
  createListingApi,
  updateListingApi,
  deleteListingApi,
  mapBackendListing,
} from './utils/listingApi'
import {
  createOrGetChatApi,
  getMyChatsApi,
  getMessagesApi,
  sendMessageApi,
  markMessagesReadApi,
  deleteMessageApi,
} from './utils/chatApi'
import { getMyOrdersApi, markListingSoldApi } from './utils/orderApi'
import { updateProfileImageApi, updateUserProfileApi } from './utils/userApi'
import { getSavedListingsApi, toggleSavedListingApi } from './utils/saveApi'
import { connectSocket, disconnectSocket, getSocket } from './utils/socketClient'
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
import ShareModal from './components/ShareModal'
import MyActivityDrawer from './components/MyActivityDrawer'
import ChatsDrawer from './components/ChatsDrawer'
import UserProfileView from './components/UserProfileView'
import Footer from './components/Footer'
import Toast from './components/Toast'

const STORAGE_KEYS = {
  saved: 'ew_saved_v1',
  theme: 'ew_theme_v1',
}

const DEFAULT_LOCATION = {
  id: 'default',
  area: 'Neighborhood Glasses Location',
  city: '',
  lat: null,
  lng: null,
  isDefault: true,
}

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw ? JSON.parse(raw) : fallback
  } catch {
    return fallback
  }
}

function mergeMessages(existing, incoming) {
  const seen = new Set()
  const merged = []

  for (const msg of [...existing, ...incoming]) {
    const key = String(msg?._id || msg?.id || '')
    if (!key) continue
    if (seen.has(key)) continue
    seen.add(key)
    merged.push(msg)
  }

  return merged
}

export default function App() {
  // Backend-backed listings & user state
  const [listings, setListings] = useState([])
  const [listingsLoading, setListingsLoading] = useState(true)
  const [listingsError, setListingsError] = useState('')
  const [myListings, setMyListings] = useState([])
  const [user, setUser] = useState(null)
  const [authLoading, setAuthLoading] = useState(true)

  // Backend-backed saved items & local theme preference
  const [savedIds, setSavedIds] = useState([])
  const [savedItemsDb, setSavedItemsDb] = useState([])
  const [orders, setOrders] = useState([])
  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.theme) === 'dark' ? 'dark' : 'light'
    } catch {
      return 'light'
    }
  })

  // Backend-backed chat state
  const [chats, setChats] = useState([])
  const [activeChatId, setActiveChatId] = useState(null)
  const [activeChatListing, setActiveChatListing] = useState(null)
  const [activeChatPartner, setActiveChatPartner] = useState(null)
  const [activeChatMessages, setActiveChatMessages] = useState([])
  const [chatLoading, setChatLoading] = useState(false)
  const [chatSending, setChatSending] = useState(false)
  const [onlineUserIds, setOnlineUserIds] = useState(() => new Set())
  const [typingByChat, setTypingByChat] = useState({})

  // Location & filters (default shows all listings until user clicks "Use my location")
  const [activeLocation, setActiveLocation] = useState(DEFAULT_LOCATION)
  const [radiusKm, setRadiusKm] = useState(100)
  const [isLocating, setIsLocating] = useState(false)
  const [category, setCategory] = useState('all')
  const [intent, setIntent] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState('nearest')

  // Modals & UI state
  const [selectedListingId, setSelectedListingId] = useState(null)
  const [selectedListingDetail, setSelectedListingDetail] = useState(null)
  const [authModal, setAuthModal] = useState({ open: false, mode: 'login', reason: '' })
  const [uploadOpen, setUploadOpen] = useState(false)
  const [editingListing, setEditingListing] = useState(null)
  const [shareTarget, setShareTarget] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [isDeletingListing, setIsDeletingListing] = useState(false)
  const [soldTarget, setSoldTarget] = useState(null)
  const [isMarkingSold, setIsMarkingSold] = useState(false)
  const [activityDrawer, setActivityDrawer] = useState({ open: false, tab: 'saved' })
  const [chatsDrawerOpen, setChatsDrawerOpen] = useState(false)
  const [profileView, setProfileView] = useState({ open: false, tab: 'listings' })
  const [activeNav, setActiveNav] = useState('home')
  const [pendingAction, setPendingAction] = useState(null)
  const [toast, setToast] = useState(null)

  // Request guards to prevent race conditions
  const chatRequestRef = useRef(0)
  const activeChatIdRef = useRef(null)
  const detailRequestRef = useRef(0)
  const typingClearTimersRef = useRef({})

  useEffect(() => {
    activeChatIdRef.current = activeChatId
  }, [activeChatId])

  const showToast = useCallback((message, tone = 'success') => {
    setToast({ message, tone })
    window.clearTimeout(window.__ewToastTimer)
    window.__ewToastTimer = window.setTimeout(() => setToast(null), 3200)
  }, [])

  const handleCloseChat = useCallback(() => {
    chatRequestRef.current += 1
    setActiveChatId(null)
    setActiveChatListing(null)
    setActiveChatPartner(null)
    setActiveChatMessages([])
    setChatLoading(false)
    setChatSending(false)
  }, [])

  // Restore URL route once session check completes, and handle Browser Back/Forward
  useEffect(() => {
    if (authLoading) return

    const applyRouteFromUrl = () => {
      const path = window.location.pathname.replace(/\/+$/, '') || '/'
      const hash = window.location.hash

      if (path.startsWith('/profile')) {
        if (!user) {
          window.history.replaceState({}, '', '/')
          setProfileView({ open: false, tab: 'listings' })
          setActiveNav('home')
          return
        }
        const tabSegment = path.split('/')[2]
        const tab = ['listings', 'saved', 'orders'].includes(tabSegment)
          ? tabSegment
          : 'listings'
        setChatsDrawerOpen(false)
        setActivityDrawer((prev) => ({ ...prev, open: false }))
        setProfileView({ open: true, tab })
        setActiveNav('profile')
        window.scrollTo({ top: 0 })
        return
      }

      setProfileView((prev) => (prev.open ? { ...prev, open: false } : prev))

      if (hash === '#donate') {
        setIntent('donate')
        setCategory('all')
        setActiveNav('donate-filter')
        setTimeout(() => {
          document.getElementById('Home')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
        }, 60)
      } else if (hash === '#nearby-radar') {
        setActiveNav('nearby-radar')
        setTimeout(() => {
          document.getElementById('nearby-radar')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
        }, 60)
      } else if (hash === '#Home') {
        setIntent('all')
        setActiveNav('Home')
        setTimeout(() => {
          document.getElementById('Home')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
        }, 60)
      } else {
        setActiveNav('home')
      }
    }

    applyRouteFromUrl()
    window.addEventListener('popstate', applyRouteFromUrl)
    return () => window.removeEventListener('popstate', applyRouteFromUrl)
  }, [authLoading, user?.id])

  // Close open modals on Escape key
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key !== 'Escape') return
      if (shareTarget) {
        setShareTarget(null)
      } else if (soldTarget) {
        if (!isMarkingSold) setSoldTarget(null)
      } else if (deleteTarget) {
        if (!isDeletingListing) setDeleteTarget(null)
      } else if (authModal.open) {
        setAuthModal({ open: false, mode: 'login', reason: '' })
        setPendingAction(null)
      } else if (uploadOpen) {
        setUploadOpen(false)
        setEditingListing(null)
      } else if (activeChatListing) {
        handleCloseChat()
      } else if (selectedListingId) {
        setSelectedListingId(null)
        setSelectedListingDetail(null)
      } else if (activityDrawer.open) {
        setActivityDrawer((prev) => ({ ...prev, open: false }))
      } else if (chatsDrawerOpen) {
        setChatsDrawerOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [
    shareTarget,
    soldTarget,
    isMarkingSold,
    deleteTarget,
    isDeletingListing,
    authModal.open,
    uploadOpen,
    activeChatListing,
    selectedListingId,
    activityDrawer.open,
    chatsDrawerOpen,
    handleCloseChat,
  ])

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

  // Fetch all available listings from backend
  const fetchListings = useCallback(async () => {
    setListingsLoading(true)
    setListingsError('')

    try {
      const data = await getAllListingsApi({ limit: 50 })
      setListings(data)
    } catch (error) {
      console.error('Fetch listings error:', error)
      setListingsError(error?.message || 'Could not load listings from server.')
    } finally {
      setListingsLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchListings()
  }, [fetchListings])

  // Fetch logged-in user's own listings from backend
  const fetchMyListings = useCallback(async () => {
    if (!user?.id) {
      setMyListings([])
      return
    }

    try {
      const data = await getMyListingsApi()
      setMyListings(data)
    } catch (error) {
      console.error('Fetch my listings error:', error)
    }
  }, [user?.id])

  useEffect(() => {
    fetchMyListings()
  }, [fetchMyListings])

  // Fetch logged-in user's orders from MongoDB
  const fetchMyOrders = useCallback(async () => {
    if (!user?.id) {
      setOrders([])
      return
    }

    try {
      const data = await getMyOrdersApi()
      setOrders(data)
    } catch (error) {
      console.error('Fetch orders error:', error)
    }
  }, [user?.id])

  useEffect(() => {
    fetchMyOrders()
  }, [fetchMyOrders])

  // Fetch logged-in user's conversations from backend
  const fetchMyChats = useCallback(async () => {
    if (!user?.id) {
      setChats([])
      return
    }

    try {
      const data = await getMyChatsApi()
      setChats(data)
    } catch (error) {
      console.error('Fetch chats error:', error)
    }
  }, [user?.id])

  useEffect(() => {
    fetchMyChats()
  }, [fetchMyChats])

  // Connect Socket.IO for real-time messaging, presence, typing, read receipts & unread counts
  useEffect(() => {
    if (!user?.id) {
      disconnectSocket()
      setOnlineUserIds(new Set())
      setTypingByChat({})
      return
    }

    const socket = connectSocket()
    if (!socket) return

    const handleConnect = () => {
      // Re-join active chat room & resync after reconnect
      if (activeChatIdRef.current) {
        socket.emit('chat:join', activeChatIdRef.current)
      }
      fetchMyChats()
    }

    const handlePresenceList = (ids = []) => {
      setOnlineUserIds(new Set(ids.map(String)))
    }

    const handlePresenceUpdate = ({ userId: targetUserId, isOnline }) => {
      if (!targetUserId) return
      const key = String(targetUserId)
      setOnlineUserIds((prev) => {
        const next = new Set(prev)
        if (isOnline) next.add(key)
        else next.delete(key)
        return next
      })
    }

    const handleTypingUpdate = ({ chatId, userId: typerId, isTyping }) => {
      if (!chatId || String(typerId) === String(user.id)) return
      const key = String(chatId)

      if (typingClearTimersRef.current[key]) {
        window.clearTimeout(typingClearTimersRef.current[key])
        delete typingClearTimersRef.current[key]
      }

      setTypingByChat((prev) => {
        if (Boolean(prev[key]) === Boolean(isTyping)) return prev
        return { ...prev, [key]: Boolean(isTyping) }
      })

      // Auto-clear dangling typing state after 4 seconds
      if (isTyping) {
        typingClearTimersRef.current[key] = window.setTimeout(() => {
          setTypingByChat((prev) => ({ ...prev, [key]: false }))
          delete typingClearTimersRef.current[key]
        }, 4000)
      }
    }

    const handleNewMessage = ({ chatId, message }) => {
      if (!chatId || !message) return
      const targetChatId = String(chatId)

      if (activeChatIdRef.current !== targetChatId) return

      setActiveChatMessages((prev) => mergeMessages(prev, [message]))

      const senderId = message.sender?._id || message.sender?.id || message.sender
      if (String(senderId) !== String(user.id)) {
        markMessagesReadApi(targetChatId).catch(() => {})
      }
    }

    const handleMessagesRead = ({ chatId, readerId, readAt }) => {
      if (!chatId || String(readerId) === String(user.id)) return
      if (activeChatIdRef.current !== String(chatId)) return

      setActiveChatMessages((prev) =>
        prev.map((msg) => {
          const senderId = msg.sender?._id || msg.sender?.id || msg.sender
          if (String(senderId) === String(user.id) && !msg.isRead) {
            return { ...msg, isRead: true, readAt: readAt || new Date().toISOString() }
          }
          return msg
        })
      )
    }

    const handleMessageDeleted = ({ chatId, messageId }) => {
      if (!chatId || !messageId) return
      if (activeChatIdRef.current !== String(chatId)) return

      setActiveChatMessages((prev) =>
        prev.filter((msg) => String(msg._id || msg.id) !== String(messageId))
      )
    }

    const handleChatCreated = ({ chat }) => {
      if (!chat?._id) return
      setChats((prev) => {
        if (prev.some((c) => String(c._id) === String(chat._id))) return prev
        return [chat, ...prev]
      })
    }

    const handleChatUpdated = ({
      chatId,
      lastMessage,
      lastMessageAt,
      incrementUnread,
    }) => {
      if (!chatId) return
      const key = String(chatId)
      const isViewingChat = activeChatIdRef.current === key

      setChats((prev) => {
        const index = prev.findIndex((c) => String(c._id) === key)
        if (index === -1) {
          fetchMyChats()
          return prev
        }

        const existing = prev[index]
        const nextUnread =
          incrementUnread && !isViewingChat
            ? Number(existing.unreadCount || 0) + 1
            : isViewingChat
              ? 0
              : Number(existing.unreadCount || 0)

        const updated = {
          ...existing,
          lastMessage: lastMessage ?? existing.lastMessage,
          lastMessageAt: lastMessageAt || existing.lastMessageAt,
          unreadCount: nextUnread,
        }

        const rest = prev.filter((c) => String(c._id) !== key)
        return [updated, ...rest]
      })
    }

    const handleChatRead = ({ chatId }) => {
      if (!chatId) return
      const key = String(chatId)
      setChats((prev) =>
        prev.map((c) =>
          String(c._id) === key ? { ...c, unreadCount: 0 } : c
        )
      )
    }

    socket.on('connect', handleConnect)
    socket.on('presence:list', handlePresenceList)
    socket.on('presence:update', handlePresenceUpdate)
    socket.on('typing:update', handleTypingUpdate)
    socket.on('message:new', handleNewMessage)
    socket.on('messages:read', handleMessagesRead)
    socket.on('message:deleted', handleMessageDeleted)
    socket.on('chat:created', handleChatCreated)
    socket.on('chat:updated', handleChatUpdated)
    socket.on('chat:read', handleChatRead)

    const timers = typingClearTimersRef.current

    return () => {
      socket.off('connect', handleConnect)
      socket.off('presence:list', handlePresenceList)
      socket.off('presence:update', handlePresenceUpdate)
      socket.off('typing:update', handleTypingUpdate)
      socket.off('message:new', handleNewMessage)
      socket.off('messages:read', handleMessagesRead)
      socket.off('message:deleted', handleMessageDeleted)
      socket.off('chat:created', handleChatCreated)
      socket.off('chat:updated', handleChatUpdated)
      socket.off('chat:read', handleChatRead)
      Object.values(timers).forEach((t) => window.clearTimeout(t))
      typingClearTimersRef.current = {}
    }
  }, [user?.id, fetchMyChats])

  // Join / leave the active Socket.IO chat room
  useEffect(() => {
    if (!activeChatId || !user?.id) return
    const socket = getSocket()
    if (!socket) return

    socket.emit('chat:join', activeChatId)
    return () => {
      socket.emit('chat:leave', activeChatId)
    }
  }, [activeChatId, user?.id])

  // Fetch logged-in user's saved listings from MongoDB
  const fetchSavedListings = useCallback(async () => {
    try {
      localStorage.removeItem(STORAGE_KEYS.saved)
      if (user?.id) {
        localStorage.removeItem(`${STORAGE_KEYS.saved}_${user.id}`)
      }
    } catch {
      // Ignore storage errors
    }

    if (!user?.id) {
      setSavedIds([])
      setSavedItemsDb([])
      return
    }

    try {
      const data = await getSavedListingsApi()
      setSavedItemsDb(data)
      setSavedIds(data.map((item) => item.id))
    } catch (error) {
      console.error('Fetch saved listings error:', error)
    }
  }, [user?.id])

  useEffect(() => {
    fetchSavedListings()
  }, [fetchSavedListings])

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

  // Enrich listings with real Haversine distance when user has selected GPS location
  const hasLocation = activeLocation.lat != null && activeLocation.lng != null

  const listingsWithDistance = useMemo(() => {
    return listings.map((item) => ({
      item,
      distanceKm:
        hasLocation && item.location?.lat != null && item.location?.lng != null
          ? calculateDistanceKm(
              activeLocation.lat,
              activeLocation.lng,
              item.location.lat,
              item.location.lng
            )
          : null,
    }))
  }, [listings, activeLocation, hasLocation])

  const inRangeListings = useMemo(() => {
    if (!hasLocation || radiusKm === 100) return listingsWithDistance
    return listingsWithDistance.filter(
      (entry) => entry.distanceKm != null && entry.distanceKm <= radiusKm
    )
  }, [listingsWithDistance, radiusKm, hasLocation])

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
        const hay = `${item.title} ${item.company} ${item.description} ${item.location?.area || ''} ${item.location?.city || ''} ${item.condition} ${rxString}`.toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    return [...list].sort((a, b) => {
      if (sortBy === 'nearest') {
        if (a.distanceKm == null && b.distanceKm == null) {
          return new Date(b.item.createdAt) - new Date(a.item.createdAt)
        }
        if (a.distanceKm == null) return 1
        if (b.distanceKm == null) return -1
        return a.distanceKm - b.distanceKm
      }
      if (sortBy === 'newest') return new Date(b.item.createdAt) - new Date(a.item.createdAt)
      if (sortBy === 'price-low') return a.item.price - b.item.price
      if (sortBy === 'price-high') return b.item.price - a.item.price
      return 0
    })
  }, [inRangeListings, category, intent, searchQuery, sortBy])

  const stats = useMemo(() => {
    const donateCount = inRangeListings.filter(
      (e) =>
        (e.item.intents?.length ? e.item.intents : [e.item.intent]).includes('donate') &&
        e.item.status === 'available'
    ).length
    const exchangeCount = inRangeListings.filter(
      (e) =>
        (e.item.intents?.length ? e.item.intents : [e.item.intent]).includes('exchange') &&
        e.item.status === 'available'
    ).length
    return { donateCount, exchangeCount }
  }, [inRangeListings])

  // Open a listing by ID (used for shared ?listing=<id> links and chat links)
  const handleOpenSharedListing = useCallback(async (listingId) => {
    const id = String(listingId || '').trim()
    if (!id) return

    const requestId = ++detailRequestRef.current
    const cached =
      listings.find((l) => l.id === id) ||
      myListings.find((l) => l.id === id) ||
      savedItemsDb.find((l) => l.id === id) ||
      null

    if (cached) {
      setSelectedListingId(cached.id)
      setSelectedListingDetail(cached)
    }

    try {
      const freshListing = await getListingByIdApi(id)
      if (detailRequestRef.current === requestId && freshListing) {
        setSelectedListingId(freshListing.id)
        setSelectedListingDetail(freshListing)
      }
    } catch (error) {
      console.error('Open shared listing error:', error)
      if (!cached) {
        showToast('Shared listing not found or no longer available.', 'error')
      }
    }
  }, [listings, myListings, savedItemsDb, showToast])

  // Open shared listing automatically when URL contains ?listing=<id>
  useEffect(() => {
    const checkSharedListingParam = () => {
      const params = new URLSearchParams(window.location.search)
      const sharedId = params.get('listing')
      if (sharedId) {
        handleOpenSharedListing(sharedId)
      }
    }

    checkSharedListingParam()
    window.addEventListener('popstate', checkSharedListingParam)
    return () => window.removeEventListener('popstate', checkSharedListingParam)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleCloseDetailModal = useCallback(() => {
    setSelectedListingId(null)
    setSelectedListingDetail(null)
    const params = new URLSearchParams(window.location.search)
    if (params.has('listing')) {
      params.delete('listing')
      const search = params.toString()
      const nextUrl = `${window.location.pathname}${search ? `?${search}` : ''}${window.location.hash}`
      window.history.replaceState({}, '', nextUrl)
    }
  }, [])

  // Select listing and enrich with latest backend details
  const handleSelectListing = useCallback(async (item) => {
    if (!item?.id) return
    const requestId = ++detailRequestRef.current
    setSelectedListingId(item.id)
    setSelectedListingDetail(item)

    try {
      const freshListing = await getListingByIdApi(item.id)
      if (detailRequestRef.current === requestId && freshListing) {
        setSelectedListingDetail(freshListing)
      }
    } catch (error) {
      console.error('Fetch listing detail error:', error)
    }
  }, [])

  const selectedListing = useMemo(() => {
    if (!selectedListingId) return null
    if (selectedListingDetail?.id === selectedListingId) return selectedListingDetail
    return (
      listings.find((l) => l.id === selectedListingId) ||
      myListings.find((l) => l.id === selectedListingId) ||
      null
    )
  }, [selectedListingId, selectedListingDetail, listings, myListings])

  const selectedDistanceKm = useMemo(() => {
    if (!hasLocation || !selectedListing?.location) return null
    return calculateDistanceKm(
      activeLocation.lat,
      activeLocation.lng,
      selectedListing.location.lat,
      selectedListing.location.lng
    )
  }, [selectedListing, activeLocation, hasLocation])

  const savedListings = useMemo(() => {
    const map = new Map()
    for (const item of [...savedItemsDb, ...listings, ...myListings]) {
      map.set(item.id, item)
    }
    return savedIds.map((id) => map.get(id)).filter(Boolean)
  }, [savedItemsDb, listings, myListings, savedIds])

  const myOrders = useMemo(
    () => (user ? orders : []),
    [orders, user]
  )

  const myChatHistory = useMemo(() => {
    if (!user) return []
    return chats
      .map((chat) => {
        if (!chat?.listing) return null
        const mappedItem = mapBackendListing(chat.listing)
        if (!mappedItem) return null

        const otherParticipant =
          chat.participants?.find(
            (participant) => String(participant?._id || participant) !== String(user.id)
          ) || null

        return {
          id: String(chat._id),
          chatKey: String(chat._id),
          item: mappedItem,
          otherParticipant,
          lastMessage: {
            text: chat.lastMessage || '',
            createdAt: chat.lastMessageAt || chat.updatedAt,
          },
          unreadCount: Number(chat.unreadCount || 0),
        }
      })
      .filter(Boolean)
  }, [chats, user])

  const unreadChatCount = useMemo(
    () => myChatHistory.reduce((sum, entry) => sum + (entry.unreadCount || 0), 0),
    [myChatHistory]
  )

  const handleTypingChange = useCallback((isTyping) => {
    const chatId = activeChatIdRef.current
    const socket = getSocket()
    if (!chatId || !socket || !socket.connected) return
    socket.emit(isTyping ? 'typing:start' : 'typing:stop', { chatId })
  }, [])

  const activePartnerId = String(
    activeChatPartner?._id ||
      activeChatPartner?.id ||
      activeChatListing?.seller?.id ||
      ''
  )
  const isPartnerOnline = activePartnerId ? onlineUserIds.has(activePartnerId) : false
  const isPartnerTyping = activeChatId ? Boolean(typingByChat[activeChatId]) : false

  const activeChatDistanceKm = useMemo(() => {
    if (!hasLocation || !activeChatListing?.location) return null
    return calculateDistanceKm(
      activeLocation.lat,
      activeLocation.lng,
      activeChatListing.location.lat,
      activeChatListing.location.lng
    )
  }, [activeChatListing, activeLocation, hasLocation])

  const hasActiveFilters =
    category !== 'all' || intent !== 'all' || searchQuery.trim() !== '' || sortBy !== 'nearest'

  const resetFilters = () => {
    setCategory('all')
    setIntent('all')
    setSearchQuery('')
    setSortBy('nearest')
  }

  // Navigate cleanly to Home (resets profile/drawers & updates browser URL)
  const handleGoHome = () => {
    setProfileView({ open: false, tab: 'listings' })
    setChatsDrawerOpen(false)
    setActivityDrawer((prev) => ({ ...prev, open: false }))
    setIntent('all')
    setCategory('all')
    setActiveNav('home')
    if (window.location.pathname !== '/' || window.location.hash) {
      window.history.pushState({}, '', '/')
    }
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // Smooth jump helper synced with browser URL & history
  const handleJumpTo = (targetId) => {
    const hash = targetId === 'donate-filter' ? '#donate' : `#${targetId}`
    const targetUrl = `/${hash}`

    setChatsDrawerOpen(false)
    setActivityDrawer((prev) => ({ ...prev, open: false }))

    if (window.location.pathname + window.location.hash !== targetUrl) {
      window.history.pushState({}, '', targetUrl)
    }

    const scrollNow = () => {
      if (targetId === 'donate-filter') {
        setIntent('donate')
        setCategory('all')
        setActiveNav('donate-filter')
        document.getElementById('Home')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
        return
      }
      if (targetId === 'Home') {
        setIntent('all')
        setActiveNav('Home')
      } else if (targetId === 'nearby-radar') {
        setActiveNav('nearby-radar')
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

  // Open or create a chat for a listing (buyer contacting seller)
  const handleOpenChat = async (item) => {
    if (!item?.id) return

    if (!user) {
      setPendingAction({ type: 'transaction', listingId: item.id })
      setAuthModal({
        open: true,
        mode: 'login',
        reason: 'Please login to chat with the seller.',
      })
      return
    }

    const requestId = ++chatRequestRef.current
    setChatLoading(true)
    setActiveChatMessages([])
    setActiveChatListing(item)
    setActiveChatPartner(null)
    setActiveChatId(null)

    try {
      const chat = await createOrGetChatApi(item.id)
      if (chatRequestRef.current !== requestId) return
      if (!chat?._id) throw new Error('Could not open conversation.')

      const partner =
        chat.participants?.find(
          (participant) => String(participant?._id || participant) !== String(user.id)
        ) || null

      const chatId = String(chat._id)
      setActiveChatId(chatId)
      setActiveChatPartner(partner)
      if (chat.listing) {
        setActiveChatListing(mapBackendListing(chat.listing) || item)
      }

      const messages = await getMessagesApi(chatId)
      if (chatRequestRef.current !== requestId) return
      setActiveChatMessages(messages)

      try {
        await markMessagesReadApi(chatId)
      } catch {
        // Non-fatal
      }

      fetchMyChats()
    } catch (error) {
      if (chatRequestRef.current !== requestId) return
      console.error('Open chat error:', error)
      handleCloseChat()
      showToast(error?.message || 'Could not open chat', 'error')
    } finally {
      if (chatRequestRef.current === requestId) {
        setChatLoading(false)
      }
    }
  }

  // Open an existing conversation from Profile / Chat History
  const handleOpenExistingChat = async (entry) => {
    if (!entry?.id || !entry?.item) return

    const requestId = ++chatRequestRef.current
    const chatId = String(entry.id)

    setChatLoading(true)
    setActiveChatMessages([])
    setActiveChatId(chatId)
    setActiveChatListing(entry.item)
    setActiveChatPartner(entry.otherParticipant || null)

    try {
      const messages = await getMessagesApi(chatId)
      if (chatRequestRef.current !== requestId) return
      setActiveChatMessages(messages)

      try {
        await markMessagesReadApi(chatId)
      } catch {
        // Non-fatal
      }

      fetchMyChats()
    } catch (error) {
      if (chatRequestRef.current !== requestId) return
      console.error('Open existing chat error:', error)
      showToast(error?.message || 'Could not load conversation', 'error')
    } finally {
      if (chatRequestRef.current === requestId) {
        setChatLoading(false)
      }
    }
  }

  const handleSendChatMessage = async (text) => {
    const trimmed = typeof text === 'string' ? text.trim() : ''
    const currentChatId = activeChatIdRef.current
    if (!currentChatId || !trimmed || chatSending) return false

    setChatSending(true)
    try {
      const savedMessage = await sendMessageApi(currentChatId, trimmed)
      if (activeChatIdRef.current === currentChatId && savedMessage) {
        setActiveChatMessages((prev) => mergeMessages(prev, [savedMessage]))
      }
      fetchMyChats()
      return true
    } catch (error) {
      console.error('Send message error:', error)
      showToast(error?.message || 'Message could not be sent', 'error')
      return false
    } finally {
      setChatSending(false)
    }
  }

  const handleDeleteChatMessage = async (messageId) => {
    if (!messageId) return
    const currentChatId = activeChatIdRef.current

    try {
      await deleteMessageApi(messageId)
      if (activeChatIdRef.current === currentChatId) {
        setActiveChatMessages((prev) =>
          prev.filter((msg) => String(msg._id || msg.id) !== String(messageId))
        )
      }
      fetchMyChats()
      showToast('Message deleted.', 'info')
    } catch (error) {
      console.error('Delete message error:', error)
      showToast(error?.message || 'Could not delete message', 'error')
    }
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
          isDefault: false,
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

  // Auth-gated Buy / Exchange / Donate Claim -> Opens chat with seller
  const handlePrimaryAction = (item) => {
    if (item.status !== 'available') return
    if (!user) {
      setPendingAction({ type: 'transaction', listingId: item.id })
      setSelectedListingId(null)
      setSelectedListingDetail(null)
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
    setSelectedListingDetail(null)
    handleOpenChat(item)
  }

  // Auth success handler — automatically resumes pending action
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
    } else if (pendingAction?.type === 'profile') {
      const tab = pendingAction.tab || 'listings'
      setPendingAction(null)
      fetchMyListings()
      fetchMyChats()
      fetchMyOrders()
      window.history.pushState({}, '', `/profile/${tab}`)
      setProfileView({ open: true, tab })
      setActiveNav('profile')
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } else if (pendingAction?.type === 'chats') {
      setPendingAction(null)
      fetchMyChats()
      setChatsDrawerOpen(true)
    } else if (pendingAction?.type === 'transaction') {
      const targetId = pendingAction.listingId
      setPendingAction(null)
      const targetListing = listings.find((item) => item.id === targetId)
      if (targetListing) {
        handleOpenChat(targetListing)
      }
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

    handleCloseChat()
    disconnectSocket()
    setOnlineUserIds(new Set())
    setTypingByChat({})
    setUser(null)
    setSavedIds([])
    setSavedItemsDb([])
    setOrders([])
    setChats([])
    setMyListings([])
    setPendingAction(null)
    setUploadOpen(false)
    setEditingListing(null)
    setDeleteTarget(null)
    setSoldTarget(null)
    setChatsDrawerOpen(false)
    setActivityDrawer((prev) => ({ ...prev, open: false }))
    setProfileView({ open: false, tab: 'listings' })
    setActiveNav('home')
    if (window.location.pathname !== '/' || window.location.hash) {
      window.history.replaceState({}, '', '/')
    }
    showToast('You have signed out.', 'info')
  }

  const handleOpenChats = () => {
    if (!user) {
      setPendingAction({ type: 'chats' })
      setAuthModal({
        open: true,
        mode: 'login',
        reason: 'Sign in to view your chats and messages.',
      })
      return
    }
    fetchMyChats()
    setChatsDrawerOpen(true)
  }

  const handleOpenProfile = (tab = 'listings') => {
    const validTab = ['listings', 'saved', 'orders'].includes(tab) ? tab : 'listings'
    if (!user) {
      setPendingAction({ type: 'profile', tab: validTab })
      setAuthModal({
        open: true,
        mode: 'login',
        reason: 'Sign in to view your profile, listings, saved frames, and order history.',
      })
      return
    }
    setChatsDrawerOpen(false)
    setActivityDrawer((prev) => ({ ...prev, open: false }))
    fetchMyListings()
    fetchMyChats()
    fetchMyOrders()
    const targetUrl = `/profile/${validTab}`
    if (window.location.pathname !== targetUrl) {
      window.history.pushState({}, '', targetUrl)
    }
    setProfileView({ open: true, tab: validTab })
    setActiveNav('profile')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleProfileTabChange = (tab) => {
    const validTab = ['listings', 'saved', 'orders'].includes(tab) ? tab : 'listings'
    setProfileView((prev) => ({ ...prev, tab: validTab }))
    const targetUrl = `/profile/${validTab}`
    if (window.location.pathname !== targetUrl) {
      window.history.pushState({}, '', targetUrl)
    }
  }

  const handleUpdateProfile = async (updates) => {
    if (!user) return

    try {
      let updatedUser = null

      if (Object.prototype.hasOwnProperty.call(updates, 'avatarUrl')) {
        updatedUser = await updateProfileImageApi(updates.avatarUrl || '')
      } else {
        const payload = {}
        if (updates.name !== undefined) payload.fullname = updates.name
        if (updates.email !== undefined) payload.email = updates.email
        if (updates.phone !== undefined) payload.phone = updates.phone
        updatedUser = await updateUserProfileApi(payload)
      }

      if (!updatedUser) {
        throw new Error('Could not update profile.')
      }

      setUser(updatedUser)
      setListings((prev) =>
        prev.map((item) =>
          String(item.seller?.id) === String(user.id)
            ? {
                ...item,
                seller: {
                  ...item.seller,
                  name: updatedUser.name,
                  initials: updatedUser.initials,
                  avatarUrl: updatedUser.avatarUrl,
                },
              }
            : item
        )
      )
      setMyListings((prev) =>
        prev.map((item) => ({
          ...item,
          seller: {
            ...item.seller,
            name: updatedUser.name,
            initials: updatedUser.initials,
            avatarUrl: updatedUser.avatarUrl,
          },
        }))
      )
      showToast(
        Object.prototype.hasOwnProperty.call(updates, 'avatarUrl')
          ? updates.avatarUrl
            ? 'Profile photo updated!'
            : 'Profile photo removed!'
          : 'Profile updated!'
      )
    } catch (error) {
      console.error('Update profile error:', error)
      showToast(error?.message || 'Could not update profile', 'error')
    }
  }

  const handleToggleSave = async (id) => {
    if (!user?.id) {
      setAuthModal({
        open: true,
        mode: 'login',
        reason: 'Sign in to save frames to your account.',
      })
      return
    }

    const wasSaved = savedIds.includes(id)

    // Optimistic UI update
    setSavedIds((prev) =>
      wasSaved ? prev.filter((x) => x !== id) : [...prev, id]
    )
    if (wasSaved) {
      setSavedItemsDb((prev) => prev.filter((item) => item.id !== id))
    } else {
      const targetItem =
        listings.find((item) => item.id === id) ||
        myListings.find((item) => item.id === id)
      if (targetItem) {
        setSavedItemsDb((prev) =>
          prev.some((item) => item.id === id) ? prev : [targetItem, ...prev]
        )
      }
    }

    try {
      const result = await toggleSavedListingApi(id)
      const nowSaved = Boolean(result?.isSaved)
      setSavedIds((prev) => {
        const has = prev.includes(id)
        if (nowSaved && !has) return [...prev, id]
        if (!nowSaved && has) return prev.filter((x) => x !== id)
        return prev
      })
      if (!nowSaved) {
        setSavedItemsDb((prev) => prev.filter((item) => item.id !== id))
      }
      showToast(
        nowSaved ? 'Saved to your shortlist.' : 'Removed from saved frames.',
        nowSaved ? 'success' : 'info'
      )
    } catch (error) {
      // Revert optimistic state on failure
      console.error('Toggle save error:', error)
      fetchSavedListings()
      showToast(error?.message || 'Could not update saved frames', 'error')
    }
  }

  const handleShareListing = useCallback((item) => {
    if (!item?.id) return
    setShareTarget(item)
  }, [])

  const handleSendListingToChat = useCallback(async (recipient, item, shareUrl) => {
    if (!user?.id || !recipient?.chatId || !item) return
    const label = [item.company, item.title].filter(Boolean).join(' ')
    const priceLabel = item.intent === 'donate' ? 'Free Donation' : `₹${Number(item.price || 0).toLocaleString('en-IN')}`
    const text = `Check out this eyewear: ${label} (${priceLabel})\n${shareUrl}`

    try {
      const sent = await sendMessageApi(recipient.chatId, text)
      if (sent && String(activeChatIdRef.current) === String(recipient.chatId)) {
        setActiveChatMessages((prev) => mergeMessages(prev, [sent]))
      }
      setChats((prev) =>
        prev.map((chat) =>
          String(chat._id) === String(recipient.chatId)
            ? {
                ...chat,
                lastMessage: text,
                lastMessageAt: sent?.createdAt || new Date().toISOString(),
                updatedAt: sent?.createdAt || new Date().toISOString(),
              }
            : chat
        )
      )
      showToast(`Sent to ${recipient.name}!`, 'success')
    } catch (error) {
      console.error('Share to chat error:', error)
      showToast(error?.message || 'Could not send listing in chat.', 'error')
      throw error
    }
  }, [user?.id, showToast])

  const handleEditListing = (item) => {
    setSelectedListingId(null)
    setSelectedListingDetail(null)
    setEditingListing(item)
    setUploadOpen(true)
  }

  const handleSaveListing = async (savedListing) => {
    if (!user) {
      showToast('Please login first.', 'error')
      return false
    }

    const payload = {
      title: savedListing.title,
      company: savedListing.company,
      category: savedListing.category,
      intent: savedListing.intent,
      intents: savedListing.intents,
      price: savedListing.price,
      condition: savedListing.condition,
      frameStyle: savedListing.frameStyle,
      description: savedListing.description,
      images: Array.isArray(savedListing.images)
        ? savedListing.images
        : savedListing.imageUrl
          ? [savedListing.imageUrl]
          : [],
      imageUrl: savedListing.images?.[0] || savedListing.imageUrl || null,
      location: savedListing.location,
      ...(savedListing.category === 'prescription'
        ? {
            saleType: savedListing.saleType,
            prescription: savedListing.prescription,
          }
        : {}),
    }

    try {
      if (editingListing) {
        const updated = await updateListingApi(editingListing.id, payload)
        if (!updated) throw new Error('Could not update listing.')

        setListings((prev) =>
          prev.map((item) => (item.id === updated.id ? updated : item))
        )
        setMyListings((prev) =>
          prev.map((item) => (item.id === updated.id ? updated : item))
        )
        if (selectedListingDetail?.id === updated.id) {
          setSelectedListingDetail(updated)
        }
        showToast('Listing updated successfully!')
      } else {
        const created = await createListingApi(payload)
        if (!created) throw new Error('Could not publish listing.')

        setListings((prev) => [created, ...prev])
        setMyListings((prev) => [created, ...prev])
        setRadiusKm((r) => (r < 15 ? 15 : r))
        setCategory('all')
        setIntent('all')
        showToast('Listing published successfully!')
        setTimeout(() => {
          document.getElementById('Home')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
        }, 150)
      }

      setEditingListing(null)
      setUploadOpen(false)
      return true
    } catch (error) {
      console.error('Save listing error:', error)
      showToast(error?.message || 'Could not save listing', 'error')
      return false
    }
  }

  const handleMarkSold = (item) => {
    if (!item?.id || item.status !== 'available') return
    setSoldTarget(item)
  }

  const handleConfirmMarkSold = async () => {
    const id = soldTarget?.id
    if (!id || isMarkingSold) return

    setIsMarkingSold(true)
    try {
      const { order, listingId } = await markListingSoldApi(id)
      const removedId = listingId || id

      setListings((prev) => prev.filter((item) => item.id !== removedId))
      setMyListings((prev) => prev.filter((item) => item.id !== removedId))
      setSavedIds((prev) => prev.filter((itemId) => itemId !== removedId))
      setSavedItemsDb((prev) => prev.filter((item) => item.id !== removedId))
      if (order) {
        setOrders((prev) => [order, ...prev.filter((o) => o.id !== order.id)])
      }
      if (selectedListingId === removedId) {
        setSelectedListingId(null)
        setSelectedListingDetail(null)
      }
      setSoldTarget(null)
      showToast('Item marked as sold and moved to Order History!')
    } catch (error) {
      console.error('Mark sold error:', error)
      showToast(error?.message || 'Could not mark listing as sold', 'error')
    } finally {
      setIsMarkingSold(false)
    }
  }

  const handleDeleteListing = (id) => {
    const item =
      myListings.find((entry) => entry.id === id) ||
      listings.find((entry) => entry.id === id) ||
      { id }
    setDeleteTarget(item)
  }

  const handleConfirmDeleteListing = async () => {
    const id = deleteTarget?.id
    if (!id || isDeletingListing) return

    setIsDeletingListing(true)
    try {
      await deleteListingApi(id)
      setListings((prev) => prev.filter((item) => item.id !== id))
      setMyListings((prev) => prev.filter((item) => item.id !== id))
      setSavedIds((prev) => prev.filter((itemId) => itemId !== id))
      setSavedItemsDb((prev) => prev.filter((item) => item.id !== id))
      if (selectedListingId === id) {
        setSelectedListingId(null)
        setSelectedListingDetail(null)
      }
      setDeleteTarget(null)
      showToast('Listing deleted successfully.', 'info')
    } catch (error) {
      console.error('Delete listing error:', error)
      showToast(error?.message || 'Could not delete listing', 'error')
    } finally {
      setIsDeletingListing(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#171614]">
      <Navbar
        user={user}
        authLoading={authLoading}
        activeLocation={activeLocation}
        radiusKm={radiusKm}
        savedCount={savedIds.length}
        myActivityCount={myListings.length + myOrders.length}
        unreadChatCount={unreadChatCount}
        activeNav={chatsDrawerOpen ? 'chats' : activeNav}
        onGoHome={handleGoHome}
        onOpenAuth={(mode, reason) => setAuthModal({ open: true, mode, reason })}
        onLogout={handleLogout}
        onOpenUpload={handleOpenUpload}
        onOpenActivity={(tab) => setActivityDrawer({ open: true, tab })}
        onOpenProfile={handleOpenProfile}
        onOpenChats={handleOpenChats}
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
            onBack={handleGoHome}
            onTabChange={handleProfileTabChange}
            onUpdateProfile={handleUpdateProfile}
            onOpenUpload={handleOpenUpload}
            onEditListing={handleEditListing}
            onDeleteListing={handleDeleteListing}
            onMarkSold={handleMarkSold}
            onSelectListing={handleSelectListing}
            onToggleSave={handleToggleSave}
            onOpenChat={handleOpenExistingChat}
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
              onSelectListing={handleSelectListing}
              onUseMyLocation={handleUseMyLocation}
              isLocating={isLocating}
              onExplore={() => handleJumpTo('Home')}
              onOpenUpload={handleOpenUpload}
            />

            <LocationBar
              activeLocation={activeLocation}
              radiusKm={radiusKm}
              isLocating={isLocating}
              inRangeCount={inRangeListings.length}
              totalCount={listings.length}
              onUseMyLocation={handleUseMyLocation}
              onChangeRadius={(nextRadius) => {
                setRadiusKm(nextRadius)
                if (!hasLocation && nextRadius !== 100) {
                  showToast('Click "Use my location" to filter glasses by distance.', 'info')
                }
              }}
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

              {listingsLoading ? (
                <div className="flex flex-col items-center justify-center rounded-[24px] border border-[#E6E1D8] bg-white/70 px-6 py-16 text-center">
                  <Loader2 className="h-6 w-6 animate-spin text-[#22443A]" />
                  <p className="mt-3 text-sm text-[#6C665E]">Loading glasses nearby…</p>
                </div>
              ) : listingsError ? (
                <div className="rounded-[24px] border border-dashed border-[#D7CFC1] bg-white/70 px-6 py-16 text-center">
                  <h3 className="font-display text-2xl text-[#171614]">
                    Could not load listings
                  </h3>
                  <p className="mx-auto mt-1.5 max-w-md text-sm text-[#8C3B3B]">
                    {listingsError}
                  </p>
                  <button
                    type="button"
                    onClick={fetchListings}
                    className="mt-5 rounded-full bg-[#22443A] px-5 py-2 text-xs font-medium text-white cursor-pointer"
                  >
                    Try Again
                  </button>
                </div>
              ) : filteredListings.length === 0 ? (
                <div className="rounded-[24px] border border-dashed border-[#D7CFC1] bg-white/70 px-6 py-16 text-center">
                  <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#F3F0EA] text-[#6C665E]">
                    <SearchX className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 font-display text-2xl text-[#171614]">
                    No glasses match this filter nearby
                  </h3>
                  <p className="mx-auto mt-1.5 max-w-md text-sm text-[#6C665E]">
                    Try expanding your search radius beyond {radiusKm} km, clearing filters, or be the
                    first {hasLocation ? `in ${activeLocation.area} ` : ''}to list a pair.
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
                      isOwner={Boolean(user && String(user.id) === String(item.seller?.id))}
                      onToggleSave={handleToggleSave}
                      onShare={handleShareListing}
                      onSelect={handleSelectListing}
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
              onSelectListing={handleSelectListing}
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
        item={selectedListing}
        distanceKm={selectedDistanceKm}
        isSaved={selectedListing ? savedIds.includes(selectedListing.id) : false}
        isOwner={Boolean(selectedListing && user && String(user.id) === String(selectedListing.seller?.id))}
        user={user}
        onClose={handleCloseDetailModal}
        onToggleSave={handleToggleSave}
        onShare={handleShareListing}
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
        item={user ? activeChatListing : null}
        distanceKm={activeChatDistanceKm}
        user={user}
        otherParticipant={activeChatPartner}
        messages={activeChatMessages}
        isLoading={chatLoading}
        isSending={chatSending}
        isPartnerOnline={isPartnerOnline}
        isPartnerTyping={isPartnerTyping}
        onTypingChange={handleTypingChange}
        onClose={handleCloseChat}
        onSendMessage={handleSendChatMessage}
        onDeleteMessage={handleDeleteChatMessage}
        onOpenSharedListing={(sharedId) => {
          handleCloseChat()
          handleOpenSharedListing(sharedId)
        }}
      />

      <ShareModal
        item={shareTarget}
        user={user}
        chatHistory={myChatHistory}
        onClose={() => setShareTarget(null)}
        onSendToChat={handleSendListingToChat}
        onNotify={showToast}
      />

      <ChatsDrawer
        isOpen={Boolean(chatsDrawerOpen && user)}
        user={user}
        chatHistory={myChatHistory}
        onlineUserIds={onlineUserIds}
        typingByChat={typingByChat}
        onClose={() => setChatsDrawerOpen(false)}
        onOpenChat={handleOpenExistingChat}
        onExplore={() => handleJumpTo('Home')}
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
        onSelectListing={handleSelectListing}
        onToggleSave={handleToggleSave}
        onOpenUpload={handleOpenUpload}
      />

      {soldTarget && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-[#171614]/55 p-4 backdrop-blur-sm"
          onClick={() => {
            if (!isMarkingSold) setSoldTarget(null)
          }}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="mark-sold-title"
            onClick={(e) => e.stopPropagation()}
            className="animate-modal-in w-full max-w-sm overflow-clip rounded-[24px] border border-[#E6E1D8] bg-[#FAF8F5] p-6 text-center shadow-2xl"
          >
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#FBF3E8] text-[#8A5420]">
              <CheckCircle2 className="h-5 w-5" />
            </span>
            <h3
              id="mark-sold-title"
              className="mt-4 font-display text-2xl text-[#171614]"
            >
              Mark as Sold Out?
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[#6C665E]">
              <strong className="font-semibold text-[#171614]">
                {soldTarget.company ? `${soldTarget.company} · ` : ''}
                {soldTarget.title}
              </strong>{' '}
              will be removed from your listings and saved to your Order History.
            </p>
            <div className="mt-6 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={isMarkingSold}
                onClick={() => setSoldTarget(null)}
                className="h-11 rounded-full border border-[#D8D1C4] bg-white text-sm font-medium text-[#171614] transition hover:bg-[#F3F0EA] disabled:opacity-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isMarkingSold}
                onClick={handleConfirmMarkSold}
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-full bg-[#22443A] text-sm font-medium text-white transition hover:bg-[#18322B] disabled:opacity-60 cursor-pointer"
              >
                {isMarkingSold && <Loader2 className="h-4 w-4 animate-spin" />}
                {isMarkingSold ? 'Updating…' : 'Confirm Sold'}
              </button>
            </div>
          </div>
        </div>
      )}

      {deleteTarget && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-[#171614]/55 p-4 backdrop-blur-sm"
          onClick={() => {
            if (!isDeletingListing) setDeleteTarget(null)
          }}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-listing-title"
            onClick={(e) => e.stopPropagation()}
            className="animate-modal-in w-full max-w-sm overflow-clip rounded-[24px] border border-[#E6E1D8] bg-[#FAF8F5] p-6 text-center shadow-2xl"
          >
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#FBF1F1] text-[#8C3B3B]">
              <Trash2 className="h-5 w-5" />
            </span>
            <h3
              id="delete-listing-title"
              className="mt-4 font-display text-2xl text-[#171614]"
            >
              Delete this listing?
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[#6C665E]">
              {deleteTarget.title ? (
                <>
                  Are you sure you want to permanently delete{' '}
                  <strong className="font-semibold text-[#171614]">
                    {deleteTarget.company ? `${deleteTarget.company} · ` : ''}
                    {deleteTarget.title}
                  </strong>
                  ? This action cannot be undone.
                </>
              ) : (
                'Are you sure you want to permanently delete this listing? This action cannot be undone.'
              )}
            </p>
            <div className="mt-6 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={isDeletingListing}
                onClick={() => setDeleteTarget(null)}
                className="h-11 rounded-full border border-[#D8D1C4] bg-white text-sm font-medium text-[#171614] transition hover:bg-[#F3F0EA] disabled:opacity-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeletingListing}
                onClick={handleConfirmDeleteListing}
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-full bg-[#8C3B3B] text-sm font-medium text-white transition hover:bg-[#732F2F] disabled:opacity-60 cursor-pointer"
              >
                {isDeletingListing && <Loader2 className="h-4 w-4 animate-spin" />}
                {isDeletingListing ? 'Deleting…' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      <Toast toast={toast} />
    </div>
  )
}
