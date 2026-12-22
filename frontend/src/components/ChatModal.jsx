import { useEffect, useRef, useState } from 'react'
import { X, MapPin, Send, CheckCircle2, MessageCircle } from 'lucide-react'
import EyewearArt from './EyewearArt'
import { formatDistance, formatPrice } from '../utils/geo'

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

export default function ChatModal({
  item,
  distanceKm,
  user,
  messages,
  onClose,
  onSendMessage,
}) {
  const [text, setText] = useState('')
  const [senderRole, setSenderRole] = useState('buyer') // 'buyer' | 'seller'
  const bottomRef = useRef(null)

  useEffect(() => {
    setSenderRole('buyer')
    setText('')
  }, [item?.id])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length, item?.id])

  if (!item) return null

  const sellerName = item.seller?.name || 'Seller'
  const sellerFirst = sellerName.split(' ')[0]
  const buyerFirst = user.name.split(' ')[0]
  const intentKey = item.intent || 'sell'
  const itemIntents = item.intents?.length ? item.intents : [intentKey]
  const intentText = itemIntents
    .map((id) => (id === 'donate' ? 'Donation' : id === 'exchange' ? 'Exchange' : 'Buy'))
    .join(' · ')
  const quickReplies = QUICK_REPLIES[intentKey] || QUICK_REPLIES.sell

  const handleSubmit = (e) => {
    e.preventDefault()
    const trimmed = text.trim()
    if (!trimmed) return
    onSendMessage({
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      senderRole,
      senderName: senderRole === 'buyer' ? user.name : sellerName,
      text: trimmed,
      createdAt: new Date().toISOString(),
    })
    setText('')
  }

  const handleQuickReply = (reply) => {
    onSendMessage({
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      senderRole,
      senderName: senderRole === 'buyer' ? user.name : sellerName,
      text: reply,
      createdAt: new Date().toISOString(),
    })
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
        aria-label={`Chat with ${sellerName}`}
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-in relative flex h-[88vh] max-h-[680px] w-full max-w-lg flex-col overflow-hidden rounded-t-[28px] border border-[#E6E1D8] bg-[#FAF8F5] shadow-2xl sm:rounded-[28px]"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-[#E6E1D8] bg-white px-4 py-3.5 sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#22443A] text-xs font-semibold text-white">
              {item.seller?.initials || 'EW'}
            </span>
            <div className="min-w-0">
              <p className="flex items-center gap-1 truncate text-sm font-semibold text-[#171614]">
                {sellerName}
                {item.seller?.verified && (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#22443A]" />
                )}
              </p>
              <p className="flex items-center gap-1 truncate text-xs text-[#6C665E]">
                <MessageCircle className="h-3 w-3 text-[#22443A]" />
                <span>{intentText}</span>
                <span>·</span>
                <MapPin className="h-3 w-3" />
                <span>{formatDistance(distanceKm)}</span>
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
              {item.company} · {item.location.area}
            </p>
          </div>
          <span className="shrink-0 text-sm font-semibold text-[#22443A]">
            {formatPrice(item.price, item.intent)}
          </span>
        </div>

        {/* Messages area */}
        <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4 sm:px-5">
          {messages.map((msg) => {
            const isBuyer = msg.senderRole === 'buyer'
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isBuyer ? 'items-end' : 'items-start'}`}
              >
                <span className="mb-1 px-1 text-[10px] font-medium text-[#7D766D]">
                  {isBuyer ? `${buyerFirst} (You)` : sellerFirst} · {formatTime(msg.createdAt)}
                </span>
                <div
                  className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed shadow-xs ${
                    isBuyer
                      ? 'rounded-br-md bg-[#22443A] text-[#FAF8F5]'
                      : 'rounded-bl-md border border-[#E6E1D8] bg-white text-[#171614]'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            )
          })}
          <div ref={bottomRef} />
        </div>

        {/* Quick replies */}
        {senderRole === 'buyer' && (
          <div className="flex gap-1.5 overflow-x-auto no-scrollbar border-t border-[#EFEBE4] bg-[#FAF8F5] px-4 py-2 sm:px-5">
            {quickReplies.map((reply) => (
              <button
                key={reply}
                type="button"
                onClick={() => handleQuickReply(reply)}
                className="shrink-0 rounded-full border border-[#DFD8CB] bg-white px-3 py-1 text-[11px] font-medium text-[#4F4A43] transition hover:border-[#22443A] hover:text-[#22443A] cursor-pointer"
              >
                {reply}
              </button>
            ))}
          </div>
        )}

        {/* Composer */}
        <div className="border-t border-[#E6E1D8] bg-white px-4 pb-4 pt-2.5 sm:px-5">
          <div className="mb-2 flex items-center justify-between gap-2 text-[11px] text-[#6C665E]">
            <span>Send message as:</span>
            <div className="inline-flex rounded-full border border-[#E6E1D8] bg-[#F4F1EB] p-0.5">
              <button
                type="button"
                onClick={() => setSenderRole('buyer')}
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition cursor-pointer ${
                  senderRole === 'buyer' ? 'bg-[#22443A] text-white' : 'text-[#5C564E]'
                }`}
              >
                {buyerFirst} (You)
              </button>
              <button
                type="button"
                onClick={() => setSenderRole('seller')}
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition cursor-pointer ${
                  senderRole === 'seller' ? 'bg-[#171614] text-white' : 'text-[#5C564E]'
                }`}
              >
                {sellerFirst} (Seller)
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="flex items-center gap-2">
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={`Message as ${senderRole === 'buyer' ? buyerFirst : sellerFirst}…`}
              className="h-11 flex-1 rounded-full border border-[#DDD6C9] bg-[#FAF8F5] px-4 text-sm text-[#171614] placeholder:text-[#9C958B] focus:border-[#22443A] focus:outline-none"
            />
            <button
              type="submit"
              disabled={!text.trim()}
              aria-label="Send message"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#22443A] text-white transition hover:bg-[#18322B] disabled:opacity-40 cursor-pointer"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
