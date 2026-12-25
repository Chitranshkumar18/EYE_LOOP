import { X, MessageCircle } from 'lucide-react'
import EyewearArt from './EyewearArt'
import { formatPrice } from '../utils/geo'

const INTENT_LABELS = {
  sell: 'For Sale',
  exchange: 'Exchange',
  donate: 'Donation',
}

function getInitials(name) {
  if (!name || typeof name !== 'string') return 'U'
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map((part) => part[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() || 'U'
  )
}

function formatDate(iso) {
  try {
    return new Date(iso).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
    })
  } catch {
    return ''
  }
}

export default function ChatsDrawer({
  isOpen,
  user,
  chatHistory = [],
  onlineUserIds = new Set(),
  typingByChat = {},
  onClose,
  onOpenChat,
  onExplore,
}) {
  if (!isOpen || !user) return null

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#171614]/45 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Your chats"
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-in flex h-full w-full max-w-md flex-col overflow-clip border-l border-[#E6E1D8] bg-[#FAF8F5] shadow-2xl"
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-[#E6E1D8] bg-white px-5 py-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#22443A]">
              {user.name}
            </p>
            <h2 className="font-display text-2xl text-[#171614]">
              Chats ({chatHistory.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close chats"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E2DCD1] bg-[#FAF8F5] text-[#171614] transition hover:bg-[#EFECE5] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Conversations List */}
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:p-5">
          {chatHistory.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#D7CFC1] bg-white/70 p-8 text-center">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#F3F0EA] text-[#22443A]">
                <MessageCircle className="h-5 w-5" />
              </span>
              <p className="mt-3 text-sm font-semibold text-[#171614]">No chats yet</p>
              <p className="mt-1 text-xs leading-relaxed text-[#6C665E]">
                When someone messages you about a listing, or you contact a seller, all your conversations will appear here.
              </p>
              {onExplore && (
                <button
                  type="button"
                  onClick={() => {
                    onClose()
                    onExplore()
                  }}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#22443A] px-4 py-2 text-xs font-medium text-white transition hover:bg-[#18322B] cursor-pointer"
                >
                  Explore Glasses
                </button>
              )}
            </div>
          ) : (
            chatHistory.map((entry) => {
              const otherName =
                entry.otherParticipant?.fullname ||
                entry.otherParticipant?.fullName ||
                entry.otherParticipant?.name ||
                entry.item.seller?.name ||
                'Member'
              const otherAvatar =
                entry.otherParticipant?.avatar ||
                entry.otherParticipant?.avatarUrl ||
                ''
              const otherId = String(
                entry.otherParticipant?._id ||
                  entry.otherParticipant?.id ||
                  entry.item.seller?.id ||
                  ''
              )
              const isOnline = otherId ? onlineUserIds.has(otherId) : false
              const isTyping = Boolean(typingByChat[entry.chatKey])

              return (
                <button
                  key={entry.chatKey}
                  type="button"
                  onClick={() => {
                    onClose()
                    onOpenChat(entry)
                  }}
                  className="flex w-full items-start gap-3 rounded-2xl border border-[#E6E1D8] bg-white p-3.5 text-left transition hover:border-[#22443A]/40 hover:bg-[#FAF8F5] cursor-pointer"
                >
                  <EyewearArt
                    frameStyle={entry.item.frameStyle}
                    imageUrl={entry.item.imageUrl}
                    alt={entry.item.title}
                    className="h-16 w-20 shrink-0 rounded-xl"
                  />

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-1.5">
                        <span className="relative flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#22443A] text-[9px] font-semibold text-white">
                          {otherAvatar ? (
                            <img src={otherAvatar} alt={otherName} className="h-full w-full rounded-full object-cover" />
                          ) : (
                            getInitials(otherName)
                          )}
                          <span
                            title={isOnline ? 'Online' : 'Offline'}
                            className={`absolute -bottom-0.5 -right-0.5 h-2 w-2 rounded-full ring-1 ring-white ${
                              isOnline ? 'bg-[#2E9E6B]' : 'bg-[#B8B0A3]'
                            }`}
                          />
                        </span>
                        <span className="truncate text-sm font-semibold text-[#171614]">
                          {otherName}
                        </span>
                      </div>
                      <span className="shrink-0 text-[11px] text-[#8C857B]">
                        {formatDate(entry.lastMessage?.createdAt)}
                      </span>
                    </div>

                    <p className="mt-1 truncate text-xs text-[#6C665E]">
                      {entry.item.title} · {INTENT_LABELS[entry.item.intent] || 'Listing'} ·{' '}
                      <span className="font-semibold text-[#22443A]">
                        {formatPrice(entry.item.price, entry.item.intent)}
                      </span>
                    </p>

                    <div className="mt-1.5 flex items-center justify-between gap-2">
                      {isTyping ? (
                        <p className="text-xs font-medium italic text-[#22443A]">
                          Typing...
                        </p>
                      ) : (
                        <p className="line-clamp-1 text-xs text-[#4F4A43]">
                          {entry.lastMessage?.text || 'No messages yet'}
                        </p>
                      )}
                      {entry.unreadCount > 0 && (
                        <span className="flex h-5 min-w-[20px] shrink-0 items-center justify-center rounded-full bg-[#22443A] px-1.5 text-[10px] font-semibold text-white">
                          {entry.unreadCount}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}
