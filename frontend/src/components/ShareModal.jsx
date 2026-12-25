import { useEffect, useMemo, useState } from 'react'
import { X, Copy, Check, Share2, Send, MessageCircle, Mail, Loader2 } from 'lucide-react'
import EyewearArt from './EyewearArt'
import { formatPrice } from '../utils/geo'
import {
  copyTextToClipboard,
  getListingShareText,
  getListingShareTitle,
  getListingShareUrl,
  openNativeShare,
} from '../utils/shareListing'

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

export default function ShareModal({
  item,
  user,
  chatHistory = [],
  onClose,
  onSendToChat,
  onNotify,
}) {
  const [copied, setCopied] = useState(false)
  const [sendingChatId, setSendingChatId] = useState(null)
  const [sentChatIds, setSentChatIds] = useState(() => new Set())

  useEffect(() => {
    setCopied(false)
    setSendingChatId(null)
    setSentChatIds(new Set())
  }, [item?.id])

  const shareUrl = useMemo(() => getListingShareUrl(item?.id), [item?.id])
  const shareTitle = useMemo(() => getListingShareTitle(item), [item])
  const shareText = useMemo(() => getListingShareText(item), [item])

  const canNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function'

  // Deduplicate existing conversations by the other user so each person shows once
  const uniqueChats = useMemo(() => {
    if (!user?.id) return []
    const seen = new Set()
    const list = []
    for (const entry of chatHistory) {
      const partner = entry.otherParticipant
      const partnerId = String(partner?._id || partner?.id || '')
      if (!partnerId || partnerId === String(user.id) || seen.has(partnerId)) continue
      seen.add(partnerId)
      list.push({
        chatId: entry.id,
        partnerId,
        name: partner?.fullname || partner?.fullName || partner?.name || 'EYE LOOP Member',
        avatar: partner?.avatar || partner?.avatarUrl || '',
      })
    }
    return list.slice(0, 6)
  }, [chatHistory, user?.id])

  if (!item) return null

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(`${shareText} ${shareUrl}`)}`
  const telegramUrl = `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareText)}`
  const mailUrl = `mailto:?subject=${encodeURIComponent(shareTitle)}&body=${encodeURIComponent(`${shareText}\n${shareUrl}`)}`

  const handleCopy = async () => {
    const ok = await copyTextToClipboard(shareUrl)
    if (ok) {
      setCopied(true)
      onNotify?.('Listing link copied to clipboard.', 'success')
      window.setTimeout(() => setCopied(false), 2000)
    } else {
      onNotify?.('Could not copy link. Please copy it manually.', 'error')
    }
  }

  const handleNativeShare = async () => {
    const result = await openNativeShare(item)
    if (result.status === 'shared') {
      onNotify?.('Listing shared successfully.', 'success')
    } else if (result.status === 'error') {
      handleCopy()
    }
  }

  const handleSendChat = async (recipient) => {
    if (!onSendToChat || sendingChatId) return
    setSendingChatId(recipient.chatId)
    try {
      await onSendToChat(recipient, item, shareUrl)
      setSentChatIds((prev) => {
        const next = new Set(prev)
        next.add(recipient.chatId)
        return next
      })
    } finally {
      setSendingChatId(null)
    }
  }

  return (
    <div
      className="fixed inset-0 z-[65] flex items-end justify-center bg-[#171614]/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="share-listing-title"
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-in flex max-h-[90vh] w-full max-w-md flex-col overflow-clip rounded-t-[28px] border border-[#E6E1D8] bg-[#FAF8F5] shadow-2xl sm:rounded-[28px]"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E6E1D8] bg-white px-5 py-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#22443A]">
              Share Eyewear
            </p>
            <h2 id="share-listing-title" className="font-display text-2xl text-[#171614]">
              Send to someone
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share dialog"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E2DCD1] bg-[#FAF8F5] text-[#171614] transition hover:bg-[#EFECE5] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="overflow-y-auto px-5 py-4 space-y-5">
          {/* Listing preview */}
          <div className="flex items-center gap-3 rounded-2xl border border-[#E6E1D8] bg-white p-3">
            <EyewearArt
              frameStyle={item.frameStyle}
              imageUrl={item.imageUrl}
              alt={`${item.company} ${item.title}`}
              className="h-14 w-20 shrink-0 rounded-xl"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6C665E]">
                {item.company}
              </p>
              <p className="truncate text-sm font-semibold text-[#171614]">{item.title}</p>
              <p className="mt-0.5 text-xs font-semibold text-[#22443A]">
                {formatPrice(item.price, item.intent)}
                {item.location?.area ? (
                  <span className="font-normal text-[#6C665E]"> · {item.location.area}</span>
                ) : null}
              </p>
            </div>
          </div>

          {/* Copy link */}
          <div>
            <label
              htmlFor="share-link-input"
              className="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.1em] text-[#6C665E]"
            >
              Listing Link
            </label>
            <div className="flex items-center gap-2 rounded-2xl border border-[#DFD8CB] bg-white p-1.5 pl-3">
              <input
                id="share-link-input"
                type="text"
                readOnly
                value={shareUrl}
                onFocus={(e) => e.target.select()}
                className="min-w-0 flex-1 bg-transparent text-xs text-[#4F4A43] outline-none"
              />
              <button
                type="button"
                onClick={handleCopy}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium transition cursor-pointer ${
                  copied
                    ? 'bg-[#22443A] text-white'
                    : 'bg-[#171614] text-[#FAF8F5] hover:bg-[#2F2C27]'
                }`}
              >
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>

          {/* External share buttons */}
          <div className={`grid gap-2.5 ${canNativeShare ? 'grid-cols-4' : 'grid-cols-3'}`}>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex flex-col items-center gap-1.5 rounded-2xl border border-[#E6E1D8] bg-white px-2 py-3 text-center transition hover:border-[#22443A]/40 hover:bg-[#EEF3F1]"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#E8F6EE] text-[#1E7E46]">
                <MessageCircle className="h-4 w-4" />
              </span>
              <span className="text-[11px] font-medium text-[#171614]">WhatsApp</span>
            </a>

            <a
              href={telegramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex flex-col items-center gap-1.5 rounded-2xl border border-[#E6E1D8] bg-white px-2 py-3 text-center transition hover:border-[#22443A]/40 hover:bg-[#EEF3F1]"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#E8F3FA] text-[#1C7FB8]">
                <Send className="h-4 w-4" />
              </span>
              <span className="text-[11px] font-medium text-[#171614]">Telegram</span>
            </a>

            <a
              href={mailUrl}
              className="flex flex-col items-center gap-1.5 rounded-2xl border border-[#E6E1D8] bg-white px-2 py-3 text-center transition hover:border-[#22443A]/40 hover:bg-[#EEF3F1]"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#F5F2EC] text-[#56514A]">
                <Mail className="h-4 w-4" />
              </span>
              <span className="text-[11px] font-medium text-[#171614]">Email</span>
            </a>

            {canNativeShare && (
              <button
                type="button"
                onClick={handleNativeShare}
                className="flex flex-col items-center gap-1.5 rounded-2xl border border-[#E6E1D8] bg-white px-2 py-3 text-center transition hover:border-[#22443A]/40 hover:bg-[#EEF3F1] cursor-pointer"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#EEF3F1] text-[#22443A]">
                  <Share2 className="h-4 w-4" />
                </span>
                <span className="text-[11px] font-medium text-[#171614]">More</span>
              </button>
            )}
          </div>

          {/* Send directly in EYE LOOP chat */}
          {user && uniqueChats.length > 0 && (
            <div>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#6C665E]">
                Send in EYE LOOP Chat
              </p>
              <div className="space-y-1.5">
                {uniqueChats.map((recipient) => {
                  const isSending = sendingChatId === recipient.chatId
                  const isSent = sentChatIds.has(recipient.chatId)
                  return (
                    <div
                      key={recipient.chatId}
                      className="flex items-center justify-between gap-3 rounded-2xl border border-[#E6E1D8] bg-white px-3 py-2.5"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        {recipient.avatar ? (
                          <img
                            src={recipient.avatar}
                            alt={recipient.name}
                            className="h-8 w-8 shrink-0 rounded-full object-cover"
                          />
                        ) : (
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#22443A] text-[11px] font-semibold text-white">
                            {getInitials(recipient.name)}
                          </span>
                        )}
                        <span className="truncate text-sm font-medium text-[#171614]">
                          {recipient.name}
                        </span>
                      </div>
                      <button
                        type="button"
                        disabled={isSending || isSent}
                        onClick={() => handleSendChat(recipient)}
                        className={`inline-flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium transition cursor-pointer disabled:cursor-default ${
                          isSent
                            ? 'bg-[#EEF3F1] text-[#22443A]'
                            : 'bg-[#22443A] text-white hover:bg-[#18322B] disabled:opacity-60'
                        }`}
                      >
                        {isSending ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : isSent ? (
                          <Check className="h-3 w-3" />
                        ) : (
                          <Send className="h-3 w-3" />
                        )}
                        {isSent ? 'Sent' : isSending ? 'Sending…' : 'Send'}
                      </button>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
