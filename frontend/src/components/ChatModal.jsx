import { useEffect, useRef, useState } from 'react'
import { X, MapPin, Send, CheckCircle2, MessageCircle, Loader2, Trash2, CheckCheck } from 'lucide-react'
import EyewearArt from './EyewearArt'
import { formatDistance, formatPrice } from '../utils/geo'
import { extractSharedListingIdFromUrl } from '../utils/shareListing'

const QUICK_REPLIES = {
  sell: [
    'Hi, is this still available?',
    'Can we meet nearby to try it on?',
    'Is the price slightly negotiable?',
  ],
  exchange: [
    'Hi, I would love to exchange frames!',
    'Are you open to meeting nearby to compare?',
    'What power or style are you looking for?',
  ],
  donate: [
    'Hi, I would be grateful to claim this pair.',
    'When is a convenient time for pickup?',
    'Thank you for donating! Is it still available?',
  ],
}

function getInitials(name) {
  if (!name || typeof name !== 'string') return 'EW'
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .map((part) => part[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() || 'EW'
  )
}

function renderMessageText(text, isMine, onOpenSharedListing) {
  if (!text || typeof text !== 'string') return text
  const urlPattern = /(https?:\/\/[^\s]+)/g
  const parts = text.split(urlPattern)

  return parts.map((part, index) => {
    if (!/^https?:\/\//.test(part)) return part
    const sharedListingId = extractSharedListingIdFromUrl(part)
    const linkClass = isMine
      ? 'underline underline-offset-2 text-[#D8EFE5] hover:text-white break-all'
      : 'underline underline-offset-2 text-[#22443A] hover:text-[#171614] break-all'

    if (sharedListingId && onOpenSharedListing) {
      return (
        <a
          key={index}
          href={part}
          onClick={(e) => {
            e.preventDefault()
            onOpenSharedListing(sharedListingId)
          }}
          className={linkClass}
        >
          View shared listing
        </a>
      )
    }

    return (
      <a
        key={index}
        href={part}
        target="_blank"
        rel="noopener noreferrer"
        className={linkClass}
      >
        {part}
      </a>
    )
  })
}

export default function ChatModal({
  item,
  distanceKm,
  user,
  otherParticipant = null,
  messages = [],
  isLoading = false,
  isSending = false,
  isPartnerOnline = false,
  isPartnerTyping = false,
  onTypingChange,
  onClose,
  onSendMessage,
  onDeleteMessage,
  onOpenSharedListing,
}) {
  const [text, setText] = useState('')
  const bottomRef = useRef(null)
  const typingTimeoutRef = useRef(null)
  const isTypingSentRef = useRef(false)

  const stopTyping = () => {
    if (typingTimeoutRef.current) {
      window.clearTimeout(typingTimeoutRef.current)
      typingTimeoutRef.current = null
    }
    if (isTypingSentRef.current) {
      isTypingSentRef.current = false
      onTypingChange?.(false)
    }
  }

  useEffect(() => {
    setText('')
    return () => {
      stopTyping()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item?.id, otherParticipant?._id, otherParticipant?.id])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length, isPartnerTyping, item?.id])

  if (!item || !user) return null

  const partnerName =
    otherParticipant?.fullname ||
    otherParticipant?.fullName ||
    otherParticipant?.name ||
    item.seller?.name ||
    'Seller'
  const partnerAvatar = otherParticipant?.avatar || otherParticipant?.avatarUrl || item.seller?.avatarUrl || ''
  const partnerInitials = getInitials(partnerName)
  const partnerVerified = Boolean(otherParticipant?.isEmailVerified ?? item.seller?.verified)

  const buyerFirst = (user.name || 'You').split(' ')[0]
  const intentKey = item.intent || 'sell'
  const itemIntents = item.intents?.length ? item.intents : [intentKey]
  const intentText = itemIntents
    .map((id) => (id === 'donate' ? 'Donation' : id === 'exchange' ? 'Exchange' : 'Buy'))
    .join(' · ')
  const quickReplies = QUICK_REPLIES[intentKey] || QUICK_REPLIES.sell

  const handleInputChange = (e) => {
    const value = e.target.value
    setText(value)

    if (!value.trim()) {
      stopTyping()
      return
    }

    if (!isTypingSentRef.current) {
      isTypingSentRef.current = true
      onTypingChange?.(true)
    }

    if (typingTimeoutRef.current) {
      window.clearTimeout(typingTimeoutRef.current)
    }
    typingTimeoutRef.current = window.setTimeout(() => {
      isTypingSentRef.current = false
      onTypingChange?.(false)
    }, 1800)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const trimmed = text.trim()
    if (!trimmed || isSending) return

    stopTyping()
    const sent = await onSendMessage(trimmed)
    if (sent !== false) {
      setText('')
    }
  }

  const handleQuickReply = async (reply) => {
    if (isSending) return
    await onSendMessage(reply)
  }

  const formatTime = (iso) => {
    try {
      return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    } catch {
      return ''
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#171614]/55 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Chat with ${partnerName}`}
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-in relative flex h-[88vh] max-h-[680px] w-full max-w-lg flex-col overflow-hidden rounded-t-[28px] border border-[#E6E1D8] bg-[#FAF8F5] shadow-2xl sm:rounded-[28px]"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[#E6E1D8] bg-white px-4 py-3.5 sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#22443A] text-xs font-semibold text-white">
              {partnerAvatar ? (
                <img src={partnerAvatar} alt={partnerName} className="h-full w-full rounded-full object-cover" />
              ) : (
                partnerInitials
              )}
              <span
                title={isPartnerOnline ? 'Online' : 'Offline'}
                className={`absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white ${
                  isPartnerOnline ? 'bg-[#2E9E6B]' : 'bg-[#B8B0A3]'
                }`}
              />
            </span>
            <div className="min-w-0">
              <p className="flex items-center gap-1 truncate text-sm font-semibold text-[#171614]">
                {partnerName}
                {partnerVerified && (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#22443A]" />
                )}
              </p>
              <p className="flex items-center gap-1 truncate text-xs text-[#6C665E]">
                {isPartnerTyping ? (
                  <span className="font-medium italic text-[#22443A]">Typing...</span>
                ) : (
                  <span
                    className={`font-medium ${
                      isPartnerOnline ? 'text-[#2E9E6B]' : 'text-[#8C857B]'
                    }`}
                  >
                    {isPartnerOnline ? 'Online' : 'Offline'}
                  </span>
                )}
                <span>·</span>
                <MessageCircle className="h-3 w-3 text-[#22443A]" />
                <span>{intentText}</span>
                {distanceKm != null && (
                  <>
                    <span>·</span>
                    <MapPin className="h-3 w-3" />
                    <span>{formatDistance(distanceKm)}</span>
                  </>
                )}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close chat"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E2DCD1] bg-[#FAF8F5] text-[#171614] transition hover:bg-[#EFECE5] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Listing context strip */}
        <div className="flex items-center gap-3 border-b border-[#ECE7DE] bg-[#F4F1EB] px-4 py-2.5 sm:px-5">
          <EyewearArt
            frameStyle={item.frameStyle}
            imageUrl={item.imageUrl}
            alt={item.title}
            className="h-11 w-16 shrink-0 rounded-lg"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-[#171614]">{item.title}</p>
            <p className="truncate text-[11px] text-[#6C665E]">
              {item.company}
              {item.location?.area ? ` · ${item.location.area}` : ''}
            </p>
          </div>
          <span className="shrink-0 text-sm font-semibold text-[#22443A]">
            {formatPrice(item.price, item.intent)}
          </span>
        </div>

        {/* Messages area */}
        <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4 sm:px-5">
          {isLoading && messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center gap-2 text-xs text-[#6C665E]">
              <Loader2 className="h-5 w-5 animate-spin text-[#22443A]" />
              <span>Loading conversation…</span>
            </div>
          ) : messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center px-4">
              <MessageCircle className="h-8 w-8 text-[#B8B0A3]" />
              <p className="mt-2 text-sm font-medium text-[#171614]">No messages yet</p>
              <p className="mt-1 text-xs text-[#6C665E]">
                Start the conversation with {partnerName} about this listing.
              </p>
            </div>
          ) : (
            messages.map((msg) => {
              const messageId = msg._id || msg.id
              const senderId = msg.sender?._id || msg.sender?.id || msg.sender
              const isMine = String(senderId) === String(user.id)
              const senderLabel = isMine
                ? `${buyerFirst} (You)`
                : msg.sender?.fullname || msg.sender?.fullName || msg.sender?.name || partnerName

              return (
                <div
                  key={messageId}
                  className={`group flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                >
                  <span className="mb-1 inline-flex items-center gap-1 px-1 text-[10px] font-medium text-[#7D766D]">
                    {senderLabel} · {formatTime(msg.createdAt)}
                    {isMine && (
                      <span
                        title={msg.isRead ? 'Seen' : 'Delivered'}
                        className={`inline-flex items-center gap-0.5 ${
                          msg.isRead ? 'text-[#22443A]' : 'text-[#9C958B]'
                        }`}
                      >
                        <CheckCheck className="h-3.5 w-3.5" />
                        {msg.isRead && <span>Seen</span>}
                      </span>
                    )}
                  </span>
                  <div className={`flex max-w-[85%] items-center gap-1.5 ${isMine ? 'flex-row-reverse' : 'flex-row'}`}>
                    <div
                      className={`rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed shadow-xs ${
                        isMine
                          ? 'rounded-br-md bg-[#22443A] text-[#FAF8F5]'
                          : 'rounded-bl-md border border-[#E6E1D8] bg-white text-[#171614]'
                      }`}
                    >
                      {renderMessageText(msg.text, isMine, onOpenSharedListing)}
                    </div>
                    {isMine && onDeleteMessage && msg._id && (
                      <button
                        type="button"
                        onClick={() => onDeleteMessage(String(msg._id))}
                        aria-label="Delete message"
                        title="Delete message"
                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[#8C857B] opacity-0 transition hover:bg-[#FBF3F3] hover:text-[#8C3B3B] group-hover:opacity-100 focus:opacity-100 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              )
            })
          )}
          {isPartnerTyping && (
            <div className="flex flex-col items-start">
              <div className="inline-flex items-center gap-1.5 rounded-2xl rounded-bl-md border border-[#E6E1D8] bg-white px-3.5 py-2.5 text-xs italic text-[#6C665E] shadow-xs">
                <span>{partnerName.split(' ')[0]} is typing</span>
                <span className="inline-flex gap-0.5">
                  <span className="h-1 w-1 animate-bounce rounded-full bg-[#22443A] [animation-delay:-0.2s]" />
                  <span className="h-1 w-1 animate-bounce rounded-full bg-[#22443A] [animation-delay:-0.1s]" />
                  <span className="h-1 w-1 animate-bounce rounded-full bg-[#22443A]" />
                </span>
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Quick replies */}
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar border-t border-[#EFEBE4] bg-[#FAF8F5] px-4 py-2 sm:px-5">
          {quickReplies.map((reply) => (
            <button
              key={reply}
              type="button"
              disabled={isSending || isLoading}
              onClick={() => handleQuickReply(reply)}
              className="shrink-0 rounded-full border border-[#DFD8CB] bg-white px-3 py-1 text-[11px] font-medium text-[#4F4A43] transition hover:border-[#22443A] hover:text-[#22443A] disabled:opacity-50 cursor-pointer"
            >
              {reply}
            </button>
          ))}
        </div>

        {/* Composer */}
        <div className="border-t border-[#E6E1D8] bg-white px-4 pb-4 pt-2.5 sm:px-5">
          <form onSubmit={handleSubmit} className="flex items-center gap-2">
            <input
              type="text"
              value={text}
              onChange={handleInputChange}
              disabled={isSending}
              placeholder="Type your message..."
              className="h-11 flex-1 rounded-full border border-[#DDD6C9] bg-[#FAF8F5] px-4 text-sm text-[#171614] placeholder:text-[#9C958B] focus:border-[#22443A] focus:outline-none disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={!text.trim() || isSending || isLoading}
              aria-label="Send message"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#22443A] text-white transition hover:bg-[#18322B] disabled:opacity-40 cursor-pointer"
            >
              {isSending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
