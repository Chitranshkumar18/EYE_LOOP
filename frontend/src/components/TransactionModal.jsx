import { useState } from 'react'
import { X, MapPin, CheckCircle2, Truck, Handshake } from 'lucide-react'
import EyewearArt from './EyewearArt'
import { formatDistance, formatPrice } from '../utils/geo'

export default function TransactionModal({ item, distanceKm, user, onClose, onConfirm }) {
  const [fulfillment, setFulfillment] = useState('pickup')
  const [note, setNote] = useState('')
  const [submitted, setSubmitted] = useState(false)

  if (!item) return null

  const isDonate = item.intent === 'donate'
  const isExchange = item.intent === 'exchange'

  const handleSubmit = (e) => {
    e.preventDefault()
    setSubmitted(true)
    onConfirm({
      id: `tx-${Date.now()}`,
      listingId: item.id,
      title: item.title,
      company: item.company,
      intent: item.intent,
      price: item.price,
      area: item.location.area,
      sellerName: item.seller?.name || 'Seller',
      buyerName: user.name,
      fulfillment,
      note: note.trim(),
      createdAt: new Date().toISOString(),
    })
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#171614]/55 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-in relative w-full max-w-md overflow-hidden rounded-t-[28px] border border-[#E6E1D8] bg-[#FAF8F5] shadow-2xl sm:rounded-[28px]"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-full border border-[#E2DCD1] bg-white text-[#171614] cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        {submitted ? (
          <div className="p-7 text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#EAF3EF] text-[#22443A]">
              <CheckCircle2 className="h-7 w-7" />
            </span>
            <h2 className="mt-4 font-display text-3xl text-[#171614]">
              {isDonate ? 'Donation Requested!' : isExchange ? 'Exchange Proposal Sent!' : 'Order Confirmed!'}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#6C665E]">
              We&apos;ve notified <strong>{item.seller?.name}</strong> in {item.location.area}. You
              can track this anytime inside <strong>My Listings &amp; Activity</strong>.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-6 h-11 w-full rounded-full bg-[#171614] text-sm font-medium text-[#FAF8F5] hover:bg-[#2F2C27] cursor-pointer"
            >
              Back to Exploring
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 sm:p-7">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#22443A]">
              {isDonate ? 'Claim Donation' : isExchange ? 'Propose Exchange' : 'Confirm Purchase'}
            </p>
            <h2 className="mt-1 font-display text-2xl text-[#171614]">
              Complete your request
            </h2>

            {/* Item Summary */}
            <div className="mt-4 flex items-center gap-3 rounded-2xl border border-[#E6E1D8] bg-white p-3">
              <EyewearArt
                frameStyle={item.frameStyle}
                imageUrl={item.imageUrl}
                alt={item.title}
                className="h-14 w-20 shrink-0 rounded-xl"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-[#171614]">{item.title}</p>
                <p className="text-xs text-[#6C665E]">
                  {item.company} · <MapPin className="inline h-3 w-3 text-[#22443A]" />{' '}
                  {formatDistance(distanceKm)}
                </p>
                <p className="mt-0.5 text-sm font-semibold text-[#22443A]">
                  {formatPrice(item.price, item.intent)}
                </p>
              </div>
            </div>

            {/* Pickup / Delivery Choice */}
            <div className="mt-4">
              <label className="mb-2 block text-xs font-medium text-[#4F4A43]">
                Handover Preference
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setFulfillment('pickup')}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-medium transition cursor-pointer ${
                    fulfillment === 'pickup'
                      ? 'border-[#22443A] bg-[#EEF3F1] text-[#22443A]'
                      : 'border-[#E2DCD1] bg-white text-[#5C564E]'
                  }`}
                >
                  <Handshake className="h-3.5 w-3.5" />
                  Local Meetup
                </button>
                <button
                  type="button"
                  onClick={() => setFulfillment('courier')}
                  className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-medium transition cursor-pointer ${
                    fulfillment === 'courier'
                      ? 'border-[#22443A] bg-[#EEF3F1] text-[#22443A]'
                      : 'border-[#E2DCD1] bg-white text-[#5C564E]'
                  }`}
                >
                  <Truck className="h-3.5 w-3.5" />
                  Local Courier
                </button>
              </div>
            </div>

            <div className="mt-4">
              <label className="mb-1 block text-xs font-medium text-[#4F4A43]">
                {isExchange
                  ? 'Describe the frame you want to exchange'
                  : 'Message to seller (optional)'}
              </label>
              <textarea
                rows="3"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                required={isExchange}
                placeholder={
                  isExchange
                    ? 'e.g. Offering a gently used Titan matte black frame (-2.00 SPH) in great condition.'
                    : 'Preferred meetup time or neighborhood landmark…'
                }
                className="w-full resize-none rounded-xl border border-[#DDD6C9] bg-white px-3.5 py-2.5 text-sm text-[#171614] focus:border-[#22443A] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className={`mt-5 h-11 w-full rounded-full text-sm font-medium text-white transition cursor-pointer ${
                isDonate
                  ? 'bg-[#22443A] hover:bg-[#18322B]'
                  : isExchange
                    ? 'bg-[#A66E38] hover:bg-[#8C5B2B]'
                    : 'bg-[#171614] hover:bg-[#2F2C27]'
              }`}
            >
              {isDonate
                ? 'Send Free Donation Request'
                : isExchange
                  ? 'Send Exchange Proposal'
                  : `Confirm Order · ${formatPrice(item.price, item.intent)}`}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
