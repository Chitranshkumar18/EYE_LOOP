import { useState, useEffect, useRef } from 'react'
import {
  ArrowLeft,
  Camera,
  Check,
  CheckCircle2,
  Heart,
  Mail,
  MapPin,
  MessageCircle,
  Package,
  Pencil,
  Phone,
  Plus,
  ShoppingBag,
  Star,
  Trash2,
  X,
} from 'lucide-react'
import EyewearArt from './EyewearArt'
import { formatDiopter, formatPrice } from '../utils/geo'

const INTENT_LABELS = {
  sell: 'For Sale',
  exchange: 'Exchange',
  donate: 'Donation',
}

export default function UserProfileView({
  user,
  initialTab = 'listings',
  myListings,
  savedListings,
  orders,
  chatHistory,
  onBack,
  onUpdateProfile,
  onOpenUpload,
  onEditListing,
  onDeleteListing,
  onSelectListing,
  onToggleSave,
  onOpenChat,
}) {
  const [activeTab, setActiveTab] = useState(initialTab)
  const [editingProfile, setEditingProfile] = useState(false)
  const [editName, setEditName] = useState(user?.name || '')
  const [editPhone, setEditPhone] = useState(user?.phone || '')
  const [imageError, setImageError] = useState('')
  const fileInputRef = useRef(null)

  useEffect(() => {
    setActiveTab(initialTab)
  }, [initialTab])

  useEffect(() => {
    setEditName(user?.name || '')
    setEditPhone(user?.phone || '')
  }, [user?.name, user?.phone])

  if (!user) return null

  const totalHistoryCount = orders.length + chatHistory.length

  const handleImageChange = (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    if (!file.type.startsWith('image/')) {
      setImageError('Please choose a valid image file.')
      return
    }
    if (file.size > 2 * 1024 * 1024) {
      setImageError('Please choose an image smaller than 2 MB.')
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImageError('')
        onUpdateProfile({ avatarUrl: reader.result })
      }
    }
    reader.onerror = () => {
      setImageError('Could not read the selected image.')
    }
    reader.readAsDataURL(file)
  }

  const handleSaveProfile = (e) => {
    e.preventDefault()
    const cleanName = editName.trim()
    if (cleanName.length < 2) return
    const initials = cleanName
      .split(/\s+/)
      .map((p) => p[0])
      .slice(0, 2)
      .join('')
      .toUpperCase()
    onUpdateProfile({ name: cleanName, phone: editPhone.trim(), initials })
    setEditingProfile(false)
  }

  const formatDate = (iso) => {
    try {
      return new Date(iso).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    } catch {
      return ''
    }
  }

  return (
    <section className="mx-auto max-w-7xl px-4 pb-16 pt-6 sm:px-6 sm:pt-8 lg:px-8">
      {/* Back bar */}
      <button
        type="button"
        onClick={onBack}
        className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#E2DCD1] bg-white px-4 py-2 text-xs font-medium text-[#171614] transition hover:border-[#22443A] hover:text-[#22443A] cursor-pointer"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Explore
      </button>

      {/* Profile Header Card */}
      <div className="overflow-hidden rounded-[28px] border border-[#E6E1D8] bg-white p-5 shadow-[0_18px_44px_-26px_rgba(23,22,20,0.12)] sm:p-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
            <div className="relative h-20 w-20 shrink-0">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title={user.avatarUrl ? 'Update profile image' : 'Add profile image'}
                aria-label={user.avatarUrl ? 'Update profile image' : 'Add profile image'}
                className="group relative flex h-20 w-20 items-center justify-center overflow-hidden rounded-full cursor-pointer"
              >
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.name}
                    className="h-20 w-20 rounded-full border border-[#E2DCD1] object-cover transition group-hover:brightness-90"
                  />
                ) : (
                  <span className="flex h-20 w-20 items-center justify-center rounded-full bg-[#22443A] font-display text-3xl text-[#FAF8F5] shadow-sm transition group-hover:bg-[#18322B]">
                    {user.initials}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title={user.avatarUrl ? 'Update profile image' : 'Add profile image'}
                aria-label={user.avatarUrl ? 'Update profile image' : 'Add profile image'}
                className="absolute -bottom-0.5 -right-0.5 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-[#22443A] text-white shadow-sm transition hover:bg-[#18322B] cursor-pointer"
              >
                <Camera className="h-3.5 w-3.5" />
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageChange}
                className="hidden"
              />
            </div>

            <div className="min-w-0">
              {editingProfile ? (
                <form onSubmit={handleSaveProfile} className="space-y-2.5">
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      placeholder="Full Name"
                      required
                      className="h-9 rounded-xl border border-[#DDD6C9] bg-[#FAF8F5] px-3 text-sm text-[#171614] focus:border-[#22443A] focus:outline-none"
                    />
                    <input
                      type="tel"
                      value={editPhone}
                      onChange={(e) => setEditPhone(e.target.value)}
                      placeholder="Phone (optional)"
                      className="h-9 rounded-xl border border-[#DDD6C9] bg-[#FAF8F5] px-3 text-sm text-[#171614] focus:border-[#22443A] focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#D4E2DC] bg-[#EEF3F1] px-3.5 py-1.5 text-xs font-medium text-[#22443A] transition hover:bg-[#E1ECE7] cursor-pointer"
                    >
                      <Camera className="h-3.5 w-3.5" />
                      {user.avatarUrl ? 'Change Photo' : 'Add Photo'}
                    </button>
                    {user.avatarUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          setImageError('')
                          onUpdateProfile({ avatarUrl: null })
                        }}
                        className="inline-flex items-center gap-1 rounded-full border border-[#E6E1D8] bg-white px-3.5 py-1.5 text-xs font-medium text-[#8C3B3B] transition hover:bg-[#FBF3F3] cursor-pointer"
                      >
                        <Trash2 className="h-3 w-3" />
                        Remove Photo
                      </button>
                    )}
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#22443A] px-3.5 py-1.5 text-xs font-medium text-white hover:bg-[#18322B] cursor-pointer"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingProfile(false)
                        setImageError('')
                        setEditName(user.name)
                        setEditPhone(user.phone || '')
                      }}
                      className="inline-flex items-center gap-1 rounded-full border border-[#DFD8CB] bg-white px-3.5 py-1.5 text-xs font-medium text-[#56514A] hover:text-[#171614] cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                      Cancel
                    </button>
                  </div>
                  {imageError && (
                    <p className="text-xs font-medium text-[#8C3B3B]">{imageError}</p>
                  )}
                </form>
              ) : (
                <>
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="font-display text-3xl leading-tight text-[#171614] sm:text-4xl">
                      {user.name}
                    </h1>
                    {user.verified && (
                      <CheckCircle2 className="h-4.5 w-4.5 text-[#22443A]" title="Verified member" />
                    )}
                    {user.authProvider === 'google' && (
                      <span className="rounded-full border border-[#D4E2DC] bg-[#EEF3F1] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#22443A]">
                        Google
                      </span>
                    )}
                  </div>

                  <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#6C665E]">
                    <span className="inline-flex items-center gap-1.5">
                      <Mail className="h-3.5 w-3.5 text-[#22443A]" />
                      {user.email}
                    </span>
                    {user.phone && (
                      <span className="inline-flex items-center gap-1.5">
                        <Phone className="h-3.5 w-3.5 text-[#22443A]" />
                        {user.phone}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1">
                      <Star className="h-3.5 w-3.5 fill-[#A66E38] text-[#A66E38]" />
                      {user.rating?.toFixed(1) || '5.0'} rating
                    </span>
                  </div>
                  {imageError && (
                    <p className="mt-1.5 text-xs font-medium text-[#8C3B3B]">{imageError}</p>
                  )}
                </>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {!editingProfile && (
              <button
                type="button"
                onClick={() => setEditingProfile(true)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#D8D1C4] bg-[#FAF8F5] px-4 py-2 text-xs font-medium text-[#171614] transition hover:border-[#22443A] hover:text-[#22443A] cursor-pointer"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit Profile
              </button>
            )}
            <button
              type="button"
              onClick={onOpenUpload}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#22443A] px-4 py-2 text-xs font-medium text-white shadow-sm transition hover:bg-[#18322B] cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              List New Glasses
            </button>
          </div>
        </div>

        {/* Summary Stat Cards (click to switch tab) */}
        <div className="mt-7 grid grid-cols-3 gap-3 border-t border-[#EFEBE4] pt-6 sm:gap-4">
          {[
            { id: 'listings', label: 'My Listings', count: myListings.length, icon: Package },
            { id: 'saved', label: 'Saved Frames', count: savedListings.length, icon: Heart },
            { id: 'orders', label: 'Order History', count: totalHistoryCount, icon: ShoppingBag },
          ].map(({ id, label, count, icon: Icon }) => {
            const active = activeTab === id
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`rounded-2xl border p-3.5 text-left transition sm:p-4 cursor-pointer ${
                  active
                    ? 'border-[#22443A] bg-[#EEF3F1]'
                    : 'border-[#ECE7DE] bg-[#FAF8F5] hover:border-[#CFC7B9]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-[#5C564E] sm:text-xs">{label}</span>
                  <Icon
                    className={`h-4 w-4 ${active ? 'text-[#22443A]' : 'text-[#8C857B]'}`}
                  />
                </div>
                <p className="mt-1.5 font-mono text-xl font-semibold text-[#171614] sm:text-2xl">
                  {count}
                </p>
              </button>
            )
          })}
        </div>
      </div>

      {/* Tab Content */}
      <div className="mt-8">
        {/* Tabs Header */}
        <div className="mb-5 inline-flex w-full overflow-x-auto no-scrollbar rounded-full border border-[#E6E1D8] bg-[#F3F0EA] p-1 sm:w-auto">
          {[
            { id: 'listings', label: `My Listings (${myListings.length})` },
            { id: 'saved', label: `Saved (${savedListings.length})` },
            { id: 'orders', label: `Order History (${totalHistoryCount})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 whitespace-nowrap rounded-full px-4 py-2 text-xs font-semibold transition sm:flex-none sm:text-sm cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-white text-[#171614] shadow-sm'
                  : 'text-[#6C665E] hover:text-[#171614]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* MY LISTINGS TAB */}
        {activeTab === 'listings' &&
          (myListings.length === 0 ? (
            <EmptyPanel
              icon={Package}
              title="You haven't listed any glasses yet"
              description="Upload your second-hand prescription or fashion eyewear to sell, exchange, or donate nearby."
              actionLabel="List Your First Pair"
              onAction={onOpenUpload}
            />
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {myListings.map((item) => {
                const isRx = item.category === 'prescription' && item.prescription
                const itemIntents = item.intents?.length ? item.intents : [item.intent]
                return (
                  <article
                    key={item.id}
                    className="group flex flex-col overflow-hidden rounded-[22px] border border-[#E6E1D8] bg-white transition hover:border-[#CFC7B9]"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectListing(item)}
                      className="relative text-left cursor-pointer"
                    >
                      <EyewearArt
                        frameStyle={item.frameStyle}
                        imageUrl={item.imageUrl}
                        alt={item.title}
                        className="aspect-[16/10] w-full"
                      />
                      <span className="absolute left-3 top-3 rounded-full bg-white/92 px-2.5 py-1 text-[11px] font-medium text-[#171614]">
                        {itemIntents.map((i) => INTENT_LABELS[i]).join(' · ')}
                      </span>
                      <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-white/92 px-2.5 py-1 text-[11px] font-medium text-[#2F2C27]">
                        <MapPin className="h-3 w-3 text-[#22443A]" />
                        {item.location?.area}
                      </span>
                    </button>

                    <div className="flex flex-1 flex-col p-4">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-semibold uppercase tracking-[0.1em] text-[#6C665E]">
                          {item.company}
                        </span>
                        <span className="rounded-full bg-[#EEF3F1] px-2 py-0.5 text-[10px] font-medium capitalize text-[#22443A]">
                          {item.status}
                        </span>
                      </div>
                      <h3 className="mt-1 font-sans text-[15px] font-semibold text-[#171614]">
                        {item.title}
                      </h3>
                      <p className="mt-0.5 text-xs text-[#6C665E]">
                        {item.condition}
                        {item.saleType &&
                          ` · ${item.saleType === 'only-lens' ? 'Only Lens' : 'With Frame'}`}
                      </p>

                      {isRx && (
                        <div className="mt-3 grid grid-cols-3 gap-1.5 rounded-xl bg-[#FAF8F5] px-2.5 py-2 font-mono text-[11px]">
                          <div>
                            <span className="block text-[9px] text-[#8C857B]">R SPH</span>
                            {formatDiopter(item.prescription.rightSph)}
                          </div>
                          <div className="border-l border-[#E6E1D8] pl-2">
                            <span className="block text-[9px] text-[#8C857B]">L SPH</span>
                            {formatDiopter(item.prescription.leftSph)}
                          </div>
                          <div className="border-l border-[#E6E1D8] pl-2">
                            <span className="block text-[9px] text-[#8C857B]">PD</span>
                            {item.prescription.pd} mm
                          </div>
                        </div>
                      )}

                      <div className="mt-auto pt-4">
                        <div className="flex items-center justify-between gap-2 border-t border-[#F0ECE4] pt-3">
                          <span className="text-base font-semibold text-[#171614]">
                            {formatPrice(item.price, item.intent)}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onEditListing(item)}
                              className="inline-flex items-center gap-1 rounded-full border border-[#D4E2DC] bg-[#EEF3F1] px-3 py-1.5 text-xs font-medium text-[#22443A] transition hover:bg-[#E1ECE7] cursor-pointer"
                            >
                              <Pencil className="h-3 w-3" />
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteListing(item.id)}
                              aria-label="Delete listing"
                              className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E6E1D8] text-[#8C3B3B] transition hover:bg-[#FBF3F3] cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          ))}

        {/* SAVED TAB */}
        {activeTab === 'saved' &&
          (savedListings.length === 0 ? (
            <EmptyPanel
              icon={Heart}
              title="No saved glasses yet"
              description="Tap the heart icon on any prescription or fashion frame while browsing to keep it here."
              actionLabel="Browse Glasses"
              onAction={onBack}
            />
          ) : (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {savedListings.map((item) => {
                const itemIntents = item.intents?.length ? item.intents : [item.intent]
                return (
                  <article
                    key={item.id}
                    className="group flex flex-col overflow-hidden rounded-[22px] border border-[#E6E1D8] bg-white transition hover:border-[#CFC7B9]"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectListing(item)}
                      className="relative text-left cursor-pointer"
                    >
                      <EyewearArt
                        frameStyle={item.frameStyle}
                        imageUrl={item.imageUrl}
                        alt={item.title}
                        className="aspect-[16/10] w-full"
                      />
                      <span className="absolute left-3 top-3 rounded-full bg-white/92 px-2.5 py-1 text-[11px] font-medium text-[#171614]">
                        {itemIntents.map((i) => INTENT_LABELS[i]).join(' · ')}
                      </span>
                      <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-white/92 px-2.5 py-1 text-[11px] font-medium text-[#2F2C27]">
                        <MapPin className="h-3 w-3 text-[#22443A]" />
                        {item.location?.area}
                      </span>
                    </button>

                    <div className="flex flex-1 flex-col p-4">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-[#6C665E]">
                        {item.company} · {item.condition}
                      </p>
                      <h3 className="mt-1 font-sans text-[15px] font-semibold text-[#171614]">
                        {item.title}
                      </h3>

                      <div className="mt-auto pt-4">
                        <div className="flex items-center justify-between gap-2 border-t border-[#F0ECE4] pt-3">
                          <span className="text-base font-semibold text-[#22443A]">
                            {formatPrice(item.price, item.intent)}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onSelectListing(item)}
                              className="rounded-full bg-[#171614] px-3.5 py-1.5 text-xs font-medium text-[#FAF8F5] transition hover:bg-[#2F2C27] cursor-pointer"
                            >
                              View
                            </button>
                            <button
                              type="button"
                              onClick={() => onToggleSave(item.id)}
                              aria-label="Remove from saved"
                              className="flex h-8 w-8 items-center justify-center rounded-full border border-[#E6E1D8] text-[#8C3B3B] transition hover:bg-[#FBF3F3] cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </article>
                )
              })}
            </div>
          ))}

        {/* ORDER HISTORY TAB */}
        {activeTab === 'orders' &&
          (totalHistoryCount === 0 ? (
            <EmptyPanel
              icon={ShoppingBag}
              title="No order history yet"
              description="When you buy, exchange, donate, or start a chat with a seller, your history will appear here."
              actionLabel="Explore Nearby Glasses"
              onAction={onBack}
            />
          ) : (
            <div className="space-y-3.5">
              {/* Chat-based inquiries / conversations */}
              {chatHistory.map((entry) => (
                <div
                  key={entry.chatKey}
                  className="flex flex-col gap-4 rounded-[22px] border border-[#E6E1D8] bg-white p-4 sm:flex-row sm:items-center sm:p-5"
                >
                  <EyewearArt
                    frameStyle={entry.item.frameStyle}
                    imageUrl={entry.item.imageUrl}
                    alt={entry.item.title}
                    className="h-20 w-full shrink-0 rounded-xl sm:w-28"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF3F1] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#22443A]">
                        <MessageCircle className="h-3 w-3" />
                        {INTENT_LABELS[entry.item.intent] || 'Inquiry'} · Chat Started
                      </span>
                      <span className="text-[11px] text-[#8C857B]">
                        {formatDate(entry.lastMessage?.createdAt)}
                      </span>
                    </div>
                    <h3 className="mt-1.5 truncate text-base font-semibold text-[#171614]">
                      {entry.item.title}
                    </h3>
                    <p className="text-xs text-[#6C665E]">
                      {entry.item.company} ·{' '}
                      {entry.otherParticipant?.fullname || entry.otherParticipant?.name
                        ? `With: ${entry.otherParticipant.fullname || entry.otherParticipant.name}`
                        : `Seller: ${entry.item.seller?.name}`}{' '}
                      · {entry.item.location?.area}
                    </p>
                    {entry.lastMessage?.text && (
                      <p className="mt-2 line-clamp-1 rounded-lg bg-[#FAF8F5] px-3 py-1.5 text-xs text-[#4F4A43]">
                        {entry.lastMessage.senderName && (
                          <strong className="font-medium">{entry.lastMessage.senderName}: </strong>
                        )}
                        {entry.lastMessage.text}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end">
                    <span className="text-base font-semibold text-[#22443A]">
                      {formatPrice(entry.item.price, entry.item.intent)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenChat(entry)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#22443A] px-4 py-2 text-xs font-medium text-white transition hover:bg-[#18322B] cursor-pointer"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      {entry.unreadCount > 0 ? `Open Chat (${entry.unreadCount} new)` : 'Open Chat'}
                    </button>
                  </div>
                </div>
              ))}

              {/* Past recorded orders */}
              {orders.map((order) => (
                <div
                  key={order.id}
                  className="flex flex-col justify-between gap-3 rounded-[22px] border border-[#E6E1D8] bg-white p-4 sm:flex-row sm:items-center sm:p-5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-full bg-[#FBF3E8] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#A66E38]">
                        {order.intent === 'donate'
                          ? 'Donation Requested'
                          : order.intent === 'exchange'
                            ? 'Exchange Proposed'
                            : 'Order Placed'}
                      </span>
                      <span className="text-[11px] text-[#8C857B]">
                        {formatDate(order.createdAt)}
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-base font-semibold text-[#171614]">{order.title}</h3>
                    <p className="text-xs text-[#6C665E]">
                      {order.company} · Seller: {order.sellerName} · {order.area} ·{' '}
                      {order.fulfillment === 'pickup' ? 'Local Meetup' : 'Local Courier'}
                    </p>
                    {order.note && (
                      <p className="mt-2 rounded-lg bg-[#FAF8F5] px-3 py-1.5 text-xs text-[#4F4A43]">
                        &ldquo;{order.note}&rdquo;
                      </p>
                    )}
                  </div>
                  <span className="shrink-0 text-base font-semibold text-[#171614]">
                    {formatPrice(order.price, order.intent)}
                  </span>
                </div>
              ))}
            </div>
          ))}
      </div>
    </section>
  )
}

function EmptyPanel({ icon: Icon, title, description, actionLabel, onAction }) {
  return (
    <div className="rounded-[24px] border border-dashed border-[#D7CFC1] bg-white/70 px-6 py-14 text-center">
      <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#F3F0EA] text-[#22443A]">
        <Icon className="h-5 w-5" />
      </span>
      <h3 className="mt-4 font-display text-2xl text-[#171614]">{title}</h3>
      <p className="mx-auto mt-1.5 max-w-md text-sm text-[#6C665E]">{description}</p>
      {actionLabel && (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-[#22443A] px-5 py-2.5 text-xs font-medium text-white transition hover:bg-[#18322B] cursor-pointer"
        >
          {actionLabel}
        </button>
      )}
    </div>
  )
}
