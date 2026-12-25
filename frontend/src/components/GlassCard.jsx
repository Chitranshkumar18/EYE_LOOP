import { useRef, useState } from 'react'
import { Heart, Share2, MapPin, CheckCircle2, ArrowRight, Images, ChevronLeft, ChevronRight } from 'lucide-react'
import EyewearArt from './EyewearArt'
import { formatDiopter, formatDistance, formatPrice } from '../utils/geo'

const INTENT_STYLES = {
  sell: 'bg-white/92 text-[#171614] border-[#E4DDD1]',
  exchange: 'bg-[#FBF3E8]/95 text-[#8A5420] border-[#EAD2B5]',
  donate: 'bg-[#EAF3EF]/95 text-[#1F4A3D] border-[#C6DDD3]',
}

const INTENT_LABELS = {
  sell: 'For Sale',
  exchange: 'Exchange',
  donate: 'Donation',
}

export default function GlassCard({
  item,
  distanceKm,
  isSaved,
  isOwner,
  onToggleSave,
  onShare,
  onSelect,
  onPrimaryAction,
}) {
  const [activeImageIdx, setActiveImageIdx] = useState(0)
  const touchStartXRef = useRef(null)

  const galleryImages =
    Array.isArray(item.images) && item.images.filter(Boolean).length > 0
      ? item.images.filter(Boolean)
      : item.imageUrl
        ? [item.imageUrl]
        : []
  const hasMultipleImages = galleryImages.length > 1
  const safeImageIdx = activeImageIdx < galleryImages.length ? activeImageIdx : 0
  const currentImageUrl = galleryImages[safeImageIdx] || null

  const goPrevImage = (e) => {
    e?.stopPropagation()
    setActiveImageIdx((prev) => (prev - 1 + galleryImages.length) % galleryImages.length)
  }

  const goNextImage = (e) => {
    e?.stopPropagation()
    setActiveImageIdx((prev) => (prev + 1) % galleryImages.length)
  }

  const handleTouchStart = (e) => {
    if (!hasMultipleImages) return
    touchStartXRef.current = e.touches?.[0]?.clientX ?? null
  }

  const handleTouchEnd = (e) => {
    if (!hasMultipleImages || touchStartXRef.current == null) return
    const endX = e.changedTouches?.[0]?.clientX
    if (endX == null) return
    const diff = touchStartXRef.current - endX
    touchStartXRef.current = null
    if (Math.abs(diff) < 35) return
    e.stopPropagation()
    if (diff > 0) {
      setActiveImageIdx((prev) => (prev + 1) % galleryImages.length)
    } else {
      setActiveImageIdx((prev) => (prev - 1 + galleryImages.length) % galleryImages.length)
    }
  }

  const isRx = item.category === 'prescription'
  const isClosed = item.status !== 'available'
  const itemIntents = item.intents?.length ? item.intents : [item.intent]
  const intentBadge = itemIntents.map((id) => INTENT_LABELS[id]).join(' · ')

  const actionLabel = isClosed
    ? item.status === 'sold'
      ? 'Sold'
      : item.status === 'donated'
        ? 'Claimed'
        : 'Swapped'
    : item.intent === 'donate'
      ? 'Claim Free'
      : item.intent === 'exchange'
        ? 'Exchange'
        : 'Chat Now'

  return (
    <article
      className={`group flex flex-col overflow-hidden rounded-[22px] border border-[#E6E1D8] bg-white transition-all duration-300 hover:-translate-y-0.5 hover:border-[#CFC7B9] hover:shadow-[0_20px_44px_-22px_rgba(23,22,20,0.16)] ${
        isClosed ? 'opacity-75' : ''
      }`}
    >
      {/* Image Area */}
      <div
        role="button"
        tabIndex={0}
        onClick={() => onSelect(item)}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            onSelect(item)
          }
        }}
        className="relative cursor-pointer"
      >
        <EyewearArt
          frameStyle={item.frameStyle}
          imageUrl={currentImageUrl}
          alt={`${item.company} ${item.title} (${safeImageIdx + 1})`}
          className="aspect-[16/10] w-full"
          fit="contain"
        />

        {hasMultipleImages && (
          <>
            <button
              type="button"
              onClick={goPrevImage}
              aria-label="Previous photo"
              className="absolute left-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border border-white/70 bg-white/88 text-[#171614] shadow-sm backdrop-blur-sm transition hover:bg-white cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={goNextImage}
              aria-label="Next photo"
              className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full border border-white/70 bg-white/88 text-[#171614] shadow-sm backdrop-blur-sm transition hover:bg-white cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </>
        )}

        {/* Top-left Intent Pill */}
        <span
          className={`absolute left-3 top-3 inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-medium backdrop-blur-sm ${
            INTENT_STYLES[item.intent]
          }`}
        >
          {intentBadge}
        </span>

        {/* Share & Save actions */}
        <div className="absolute right-3 top-3 flex items-center gap-1.5">
          {onShare && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                onShare(item)
              }}
              aria-label="Share glasses"
              title="Share listing"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/70 bg-white/88 text-[#56514A] backdrop-blur-sm transition hover:text-[#171614] cursor-pointer"
            >
              <Share2 className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              onToggleSave(item.id)
            }}
            aria-label={isSaved ? 'Remove from saved' : 'Save glasses'}
            className={`flex h-8 w-8 items-center justify-center rounded-full border backdrop-blur-sm transition cursor-pointer ${
              isSaved
                ? 'border-[#8C3B3B]/30 bg-white text-[#8C3B3B]'
                : 'border-white/70 bg-white/88 text-[#56514A] hover:text-[#171614]'
            }`}
          >
            <Heart className={`h-3.5 w-3.5 ${isSaved ? 'fill-current' : ''}`} />
          </button>
        </div>

        {/* Bottom-left Distance pill */}
        <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-medium text-[#2F2C27] backdrop-blur-sm">
          <MapPin className="h-3 w-3 text-[#22443A]" />
          {formatDistance(distanceKm)} · {item.location.area}
        </span>

        {hasMultipleImages && (
          <>
            <div className="absolute bottom-11 left-1/2 flex -translate-x-1/2 items-center gap-1 rounded-full bg-[#171614]/55 px-2 py-1 backdrop-blur-sm">
              {galleryImages.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    setActiveImageIdx(idx)
                  }}
                  aria-label={`Show photo ${idx + 1}`}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    idx === safeImageIdx ? 'w-3.5 bg-white' : 'w-1.5 bg-white/55 hover:bg-white/85'
                  }`}
                />
              ))}
            </div>
            <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-[#171614]/75 px-2 py-1 font-mono text-[10px] font-medium text-white backdrop-blur-sm">
              <Images className="h-3 w-3" />
              {safeImageIdx + 1}/{galleryImages.length}
            </span>
          </>
        )}

        {isClosed && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#FAF8F5]/55 backdrop-blur-[1px]">
            <span className="rounded-full bg-[#171614] px-4 py-1.5 text-xs font-medium uppercase tracking-[0.12em] text-[#FAF8F5]">
              {actionLabel}
            </span>
          </div>
        )}
      </div>

      {/* Content Area */}
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6C665E]">
            {item.company}
            {item.seller?.verified && (
              <CheckCircle2 className="h-3 w-3 text-[#22443A]" title="Verified member" />
            )}
          </span>
          <span className="rounded-full bg-[#F5F2EC] px-2 py-0.5 text-[10px] font-medium text-[#5C564E]">
            {item.saleType
              ? `${item.condition} · ${item.saleType === 'only-lens' ? 'Only Lens' : 'With Frame'}`
              : item.condition}
          </span>
        </div>

        <button
          type="button"
          onClick={() => onSelect(item)}
          className="mt-1.5 text-left font-sans text-[15px] font-semibold leading-snug text-[#171614] transition-colors group-hover:text-[#22443A] cursor-pointer"
        >
          {item.title}
        </button>

        {/* Optical spec preview ONLY for Prescription; crisp Fashion summary otherwise */}
        {isRx && item.prescription ? (
          <div className="mt-3 grid grid-cols-3 gap-1.5 rounded-xl border border-[#EFEBE4] bg-[#FAF8F5] px-2.5 py-2 font-mono text-[11px]">
            <div>
              <span className="block text-[9px] uppercase tracking-wider text-[#8C857B]">R SPH</span>
              <span className="font-medium text-[#171614]">
                {formatDiopter(item.prescription.rightSph)}
              </span>
            </div>
            <div className="border-l border-[#E8E2D8] pl-2">
              <span className="block text-[9px] uppercase tracking-wider text-[#8C857B]">L SPH</span>
              <span className="font-medium text-[#171614]">
                {formatDiopter(item.prescription.leftSph)}
              </span>
            </div>
            <div className="border-l border-[#E8E2D8] pl-2">
              <span className="block text-[9px] uppercase tracking-wider text-[#8C857B]">PD</span>
              <span className="font-medium text-[#22443A]">{item.prescription.pd} mm</span>
            </div>
          </div>
        ) : (
          <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-[#6C665E]">
            {item.description}
          </p>
        )}

        {/* Footer Price + Action */}
        <div className="mt-auto pt-4">
          <div className="flex items-center justify-between gap-3 border-t border-[#F0ECE4] pt-4">
          <div>
            <p className="text-[10px] uppercase tracking-[0.1em] text-[#8C857B]">
              {item.intent === 'donate'
                ? 'Community Gift'
                : item.intent === 'exchange'
                  ? 'Est. Value'
                  : 'Price'}
            </p>
            <p
              className={`text-base font-semibold ${
                item.intent === 'donate' ? 'text-[#22443A]' : 'text-[#171614]'
              }`}
            >
              {formatPrice(item.price, item.intent)}
            </p>
          </div>

          {isOwner ? (
            <button
              type="button"
              onClick={() => onSelect(item)}
              className="inline-flex items-center gap-1 rounded-full border border-[#DFD8CB] bg-[#FAF8F5] px-3.5 py-2 text-xs font-medium text-[#171614] transition hover:border-[#171614] cursor-pointer"
            >
              Your Listing
            </button>
          ) : (
            <button
              type="button"
              disabled={isClosed}
              onClick={() => onPrimaryAction(item)}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium transition cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 ${
                item.intent === 'donate'
                  ? 'bg-[#22443A] text-white hover:bg-[#18322B]'
                  : item.intent === 'exchange'
                    ? 'bg-[#A66E38] text-white hover:bg-[#8C5B2B]'
                    : 'bg-[#171614] text-[#FAF8F5] hover:bg-[#2F2C27]'
              }`}
            >
              {actionLabel}
              {!isClosed && <ArrowRight className="h-3.5 w-3.5" />}
            </button>
          )}
          </div>
        </div>
      </div>
    </article>
  )
}
