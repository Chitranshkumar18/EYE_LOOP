import { useEffect, useRef, useState } from 'react'
import { X, MapPin, Heart, Share2, CheckCircle2, Star, ShieldCheck, ArrowRight, Eye, Sparkles, Pencil, ExternalLink, ChevronLeft, ChevronRight } from 'lucide-react'
import EyewearArt from './EyewearArt'
import { formatDiopter, formatDistance, formatPrice } from '../utils/geo'

export default function DetailModal({
  item,
  distanceKm,
  isSaved,
  isOwner,
  user,
  onClose,
  onToggleSave,
  onShare,
  onPrimaryAction,
  onEditListing,
}) {
  const [activeImageIdx, setActiveImageIdx] = useState(0)
  const touchStartXRef = useRef(null)

  const galleryImages = item
    ? Array.isArray(item.images) && item.images.filter(Boolean).length > 0
      ? item.images.filter(Boolean)
      : item.imageUrl
        ? [item.imageUrl]
        : []
    : []

  useEffect(() => {
    setActiveImageIdx(0)
  }, [item?.id])

  useEffect(() => {
    if (!item || galleryImages.length <= 1) return
    const onKeyDown = (e) => {
      if (e.key === 'ArrowLeft') {
        setActiveImageIdx((prev) => (prev - 1 + galleryImages.length) % galleryImages.length)
      } else if (e.key === 'ArrowRight') {
        setActiveImageIdx((prev) => (prev + 1) % galleryImages.length)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [item, galleryImages.length])

  if (!item) return null

  const safeImageIdx = activeImageIdx < galleryImages.length ? activeImageIdx : 0
  const currentImageUrl = galleryImages[safeImageIdx] || null

  const handleTouchStart = (e) => {
    if (galleryImages.length <= 1) return
    touchStartXRef.current = e.touches?.[0]?.clientX ?? null
  }

  const handleTouchEnd = (e) => {
    if (galleryImages.length <= 1 || touchStartXRef.current == null) return
    const endX = e.changedTouches?.[0]?.clientX
    if (endX == null) return
    const diff = touchStartXRef.current - endX
    touchStartXRef.current = null
    if (Math.abs(diff) < 40) return
    if (diff > 0) {
      setActiveImageIdx((prev) => (prev + 1) % galleryImages.length)
    } else {
      setActiveImageIdx((prev) => (prev - 1 + galleryImages.length) % galleryImages.length)
    }
  }

  const isRx = item.category === 'prescription' && item.prescription
  const isClosed = item.status !== 'available'
  const itemIntents = item.intents?.length ? item.intents : [item.intent]
  const intentText = itemIntents
    .map((id) => (id === 'donate' ? 'Free Donation' : id === 'exchange' ? 'Open to Exchange' : 'For Sale'))
    .join(' · ')

  const ctaLabel = isClosed
    ? item.status === 'sold'
      ? 'Already Sold'
      : item.status === 'donated'
        ? 'Already Claimed'
        : 'Already Exchanged'
    : item.intent === 'donate'
      ? user
        ? 'Request Donation (Free)'
        : 'Sign in to Claim Donation'
      : item.intent === 'exchange'
        ? user
          ? 'Propose Exchange'
          : 'Sign in to Exchange'
        : user
          ? `Chat Now · ${formatPrice(item.price, item.intent)}`
          : `Sign in to Chat · ${formatPrice(item.price, item.intent)}`

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#171614]/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${item.company} ${item.title}`}
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-in relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-t-[28px] border border-[#E6E1D8] bg-[#FAF8F5] shadow-2xl sm:rounded-[28px] md:grid md:grid-cols-12"
      >
        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close details"
          className="absolute right-4 top-4 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-[#E2DCD1] bg-white/90 text-[#171614] backdrop-blur-sm transition hover:bg-white cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Left Visual Column */}
        <div className="relative flex flex-col justify-between bg-[#F3F0EA] md:col-span-6">
          <div
            className="relative"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            <EyewearArt
              frameStyle={item.frameStyle}
              imageUrl={currentImageUrl}
              alt={`${item.company} ${item.title} (${safeImageIdx + 1})`}
              className="aspect-[16/10] w-full md:aspect-auto md:h-[360px]"
              fit="contain"
            />
            <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-white/92 px-3 py-1 text-xs font-medium text-[#171614] backdrop-blur-sm">
              {isRx ? (
                <>
                  <Eye className="h-3.5 w-3.5 text-[#22443A]" />
                  Prescription Eyewear
                </>
              ) : (
                <>
                  <Sparkles className="h-3.5 w-3.5 text-[#A66E38]" />
                  Fashion Glasses
                </>
              )}
            </span>

            {galleryImages.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setActiveImageIdx((prev) => (prev - 1 + galleryImages.length) % galleryImages.length)
                  }
                  aria-label="Previous photo"
                  className="absolute left-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/70 bg-white/88 text-[#171614] shadow-sm backdrop-blur-sm transition hover:bg-white cursor-pointer"
                >
                  <ChevronLeft className="h-4.5 w-4.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setActiveImageIdx((prev) => (prev + 1) % galleryImages.length)
                  }
                  aria-label="Next photo"
                  className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/70 bg-white/88 text-[#171614] shadow-sm backdrop-blur-sm transition hover:bg-white cursor-pointer"
                >
                  <ChevronRight className="h-4.5 w-4.5" />
                </button>
                <span className="absolute bottom-3 right-3 rounded-full bg-[#171614]/75 px-2.5 py-1 font-mono text-[11px] font-medium text-white backdrop-blur-sm">
                  {safeImageIdx + 1} / {galleryImages.length}
                </span>
              </>
            )}
          </div>

          {galleryImages.length > 1 && (
            <div className="flex gap-2 overflow-x-auto border-t border-[#E6E1D8] bg-white/70 px-4 py-2.5">
              {galleryImages.map((src, idx) => (
                <button
                  key={`${idx}-${src.slice(-24)}`}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  aria-label={`View photo ${idx + 1}`}
                  className={`h-12 w-16 shrink-0 overflow-hidden rounded-lg border transition cursor-pointer ${
                    idx === safeImageIdx
                      ? 'border-[#22443A] ring-2 ring-[#22443A]/25'
                      : 'border-[#DFD8CB] opacity-75 hover:opacity-100'
                  }`}
                >
                  <img
                    src={src}
                    alt={`${item.title} thumbnail ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}

          <div className="border-t border-[#E6E1D8] bg-white/75 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#22443A] text-xs font-semibold text-white">
                  {item.seller?.initials || 'EW'}
                </span>
                <div>
                  <p className="flex items-center gap-1 text-sm font-semibold text-[#171614]">
                    {item.seller?.name || 'Community Member'}
                    {item.seller?.verified && (
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#22443A]" />
                    )}
                  </p>
                  <p className="flex items-center gap-1.5 text-xs text-[#6C665E]">
                    <Star className="h-3 w-3 fill-[#A66E38] text-[#A66E38]" />
                    <span>{item.seller?.rating?.toFixed(1) || '4.9'} rating</span>
                    <span>·</span>
                    <span>{item.location.area}</span>
                  </p>
                </div>
              </div>

              <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF3F1] px-2.5 py-1 font-mono text-[11px] font-medium text-[#22443A]">
                <MapPin className="h-3 w-3" />
                {formatDistance(distanceKm)}
              </span>
            </div>
            {(item.location?.fullAddress || (item.location?.lat && item.location?.lng)) && (
              <div className="mt-2.5 flex items-start justify-between gap-2 text-xs leading-relaxed text-[#5C564E]">
                <p className="flex items-start gap-1.5">
                  <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#22443A]" />
                  <span>{item.location.fullAddress || item.location.area}</span>
                </p>
                {item.location?.lat != null && item.location?.lng != null && (
                  <a
                    href={`https://www.google.com/maps?q=${item.location.lat},${item.location.lng}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 font-medium text-[#22443A] underline underline-offset-2 hover:text-[#171614]"
                  >
                    Open map
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Details Column */}
        <div className="flex flex-1 flex-col overflow-y-auto p-5 sm:p-7 md:col-span-6">
          <div className="pr-8">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6C665E]">
              <span>{item.company}</span>
              <span>·</span>
              <span>{item.condition}</span>
              {item.saleType && (
                <>
                  <span>·</span>
                  <span>{item.saleType === 'only-lens' ? 'Only Lens' : 'With Frame'}</span>
                </>
              )}
              <span>·</span>
              <span className="text-[#22443A]">{intentText}</span>
            </div>
            <h2 className="mt-1.5 font-display text-3xl leading-tight text-[#171614]">
              {item.title}
            </h2>
            <p className="mt-2 text-2xl font-semibold text-[#171614]">
              {formatPrice(item.price, item.intent)}
            </p>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-[#4F4A43]">{item.description}</p>

          {/* Prescription Optical Sheet ONLY shown for Prescription glasses */}
          {isRx && (
            <div className="mt-5 rounded-2xl border border-[#DFD8CB] bg-white p-4">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-sans text-xs font-semibold uppercase tracking-[0.12em] text-[#22443A]">
                  Prescription Details
                </h3>
                <span className="rounded-full bg-[#EEF3F1] px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#22443A]">
                  PD {item.prescription.pd} mm
                </span>
              </div>

              <div className="overflow-hidden rounded-xl border border-[#ECE7DE]">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#FAF8F5] text-[10px] uppercase tracking-wider text-[#6C665E]">
                    <tr>
                      <th className="px-3 py-2 font-medium">Eye</th>
                      <th className="px-3 py-2 font-medium">SPH</th>
                      <th className="px-3 py-2 font-medium">CYL</th>
                      <th className="px-3 py-2 font-medium">Axis</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFEBE4] font-mono text-[#171614]">
                    <tr>
                      <td className="px-3 py-2.5 font-sans font-medium">Right (OD)</td>
                      <td className="px-3 py-2.5">{formatDiopter(item.prescription.rightSph)}</td>
                      <td className="px-3 py-2.5">{formatDiopter(item.prescription.rightCyl)}</td>
                      <td className="px-3 py-2.5">{item.prescription.rightAxis || 0}°</td>
                    </tr>
                    <tr>
                      <td className="px-3 py-2.5 font-sans font-medium">Left (OS)</td>
                      <td className="px-3 py-2.5">{formatDiopter(item.prescription.leftSph)}</td>
                      <td className="px-3 py-2.5">{formatDiopter(item.prescription.leftCyl)}</td>
                      <td className="px-3 py-2.5">{item.prescription.leftAxis || 0}°</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="mt-2.5 text-[11px] text-[#6C665E]">
                Tip: Always compare with your latest optometrist prescription before daily wear.
              </p>
            </div>
          )}

          {/* Fashion note when non-prescription */}
          {!isRx && (
            <div className="mt-5 rounded-2xl border border-[#ECE7DE] bg-white p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#A66E38]">
                Non-Prescription Fashion Frame
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#6C665E]">
                No SPH, CYL, Axis, or PD power required. Ready to wear as-is for sun protection or
                everyday style.
              </p>
            </div>
          )}

          {/* Actions */}
          <div className="mt-auto pt-6">
            {!user && !isClosed && !isOwner && (
              <div className="mb-3 flex items-center gap-2 rounded-xl bg-[#EEF3F1] px-3 py-2 text-xs text-[#22443A]">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span>
                  Browsing is open to everyone. Quick login/registration is required to complete
                  this request.
                </span>
              </div>
            )}

            <div className="flex items-center gap-2.5">
              {isOwner ? (
                <button
                  type="button"
                  onClick={() => onEditListing(item)}
                  className="flex flex-1 items-center justify-center gap-2 rounded-full bg-[#22443A] py-3 text-sm font-medium text-white transition hover:bg-[#18322B] cursor-pointer"
                >
                  <Pencil className="h-4 w-4" />
                  Edit Your Listing
                </button>
              ) : (
                <button
                  type="button"
                  disabled={isClosed}
                  onClick={() => onPrimaryAction(item)}
                  className={`flex flex-1 items-center justify-center gap-2 rounded-full py-3 text-sm font-medium transition cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 ${
                    item.intent === 'donate'
                      ? 'bg-[#22443A] text-white hover:bg-[#18322B]'
                      : item.intent === 'exchange'
                        ? 'bg-[#A66E38] text-white hover:bg-[#8C5B2B]'
                        : 'bg-[#171614] text-[#FAF8F5] hover:bg-[#2F2C27]'
                  }`}
                >
                  {ctaLabel}
                  {!isClosed && <ArrowRight className="h-4 w-4" />}
                </button>
              )}

              {onShare && (
                <button
                  type="button"
                  onClick={() => onShare(item)}
                  aria-label="Share glasses"
                  title="Share listing"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[#DFD8CB] bg-white text-[#56514A] transition hover:border-[#171614] hover:text-[#171614] cursor-pointer"
                >
                  <Share2 className="h-4.5 w-4.5" />
                </button>
              )}

              <button
                type="button"
                onClick={() => onToggleSave(item.id)}
                aria-label={isSaved ? 'Remove from saved' : 'Save glasses'}
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition cursor-pointer ${
                  isSaved
                    ? 'border-[#8C3B3B]/30 bg-[#FBF3F3] text-[#8C3B3B]'
                    : 'border-[#DFD8CB] bg-white text-[#56514A] hover:border-[#171614]'
                }`}
              >
                <Heart className={`h-4.5 w-4.5 ${isSaved ? 'fill-current' : ''}`} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
