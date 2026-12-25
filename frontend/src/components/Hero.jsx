import { useMemo, useState } from 'react'
import { ArrowDownRight, Loader2, LocateFixed, MapPin, Plus, Radar, ShieldCheck } from 'lucide-react'
import { calculateBearing, formatDistance, formatPrice } from '../utils/geo'

export default function Hero({
  nearbyCount,
  donateCount,
  exchangeCount,
  radiusKm,
  activeLocation,
  listingsWithDistance = [],
  onSelectListing,
  onUseMyLocation,
  isLocating = false,
  onExplore,
  onOpenUpload,
}) {
  const [hoveredId, setHoveredId] = useState(null)

  const displayRadius = radiusKm === 100 ? 25 : Math.max(radiusKm, 5)
  const hasLocation = activeLocation.lat != null && activeLocation.lng != null

  const plotted = useMemo(() => {
    return listingsWithDistance.map((entry, idx) => {
      const hasCoords = hasLocation && entry.distanceKm != null
      const bearing = hasCoords
        ? calculateBearing(
            activeLocation.lat,
            activeLocation.lng,
            entry.item.location.lat,
            entry.item.location.lng
          )
        : (idx * 137.5) % 360
      const angleDeg = hasCoords ? bearing + ((idx % 3) - 1) * 10 : bearing
      const angleRad = ((angleDeg - 90) * Math.PI) / 180
      const rawRatio = hasCoords ? entry.distanceKm / displayRadius : 0.35 + ((idx % 4) * 0.14)
      const clampedRatio = hasCoords && entry.distanceKm === 0 ? 0.1 : Math.min(rawRatio, 0.96)
      const rPct = clampedRatio * 44
      return {
        ...entry,
        xPct: 50 + Math.cos(angleRad) * rPct,
        yPct: 50 + Math.sin(angleRad) * rPct,
        inRange: !hasLocation || radiusKm === 100 ? true : entry.distanceKm <= radiusKm,
      }
    })
  }, [listingsWithDistance, activeLocation, displayRadius, radiusKm, hasLocation])

  const activeEntry =
    plotted.find((p) => p.item.id === hoveredId) || plotted.find((p) => p.inRange)
  return (
    <section
      id="top"
      className="relative overflow-hidden border-b border-[#E6E1D8] bg-[#FAF8F5]"
    >
      {/* Subtle architectural warm wash */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-32 -top-24 h-[420px] w-[420px] rounded-full bg-[#EAE2D3]/60 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 bottom-0 h-[280px] w-[280px] rounded-full bg-[#DCE6E1]/45 blur-3xl"
      />

      <div className="relative mx-auto max-w-7xl px-4 pb-12 pt-10 sm:px-6 sm:pb-16 sm:pt-14 lg:px-8 lg:pb-20 lg:pt-16">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left Copy Column */}
          <div className="animate-fade-up lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#DFD8CB] bg-white/80 px-3.5 py-1.5 text-xs font-medium text-[#3C3833] backdrop-blur-sm">
              <span className="h-1.5 w-1.5 rounded-full bg-[#22443A]" />
              <span>
                {hasLocation
                  ? (
                    <>
                      {nearbyCount} pairs available within {radiusKm === 100 ? 'all locations' : `${radiusKm} km`} of{' '}
                      <strong className="font-semibold text-[#171614]">{activeLocation.area}</strong>
                    </>
                  )
                  : (
                    <>
                      {nearbyCount} pairs available ·{' '}
                      <strong className="font-semibold text-[#171614]">{activeLocation.area}</strong>
                    </>
                  )}
              </span>
            </div>

            <h1 className="mt-6 font-display text-[2.75rem] leading-[1.02] tracking-[-0.02em] text-[#171614] sm:text-[3.75rem] lg:text-[4.35rem]">
              Give great frames
              <span className="block italic text-[#22443A]">a second sight.</span>
            </h1>

            <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-[#5C564E] sm:text-base">
              India&apos;s neighborhood exchange for pre-loved prescription eyewear and fashion
              frames. Browse every registered pair freely, match exact SPH, CYL, Axis &amp; PD
              within 10–15 km, and buy, exchange, or donate with confidence.
            </p>

            {/* Primary CTAs */}
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onExplore}
                className="inline-flex items-center gap-2 rounded-full bg-[#171614] px-6 py-3 text-sm font-medium text-[#FAF8F5] shadow-sm transition hover:bg-[#2E2B27] cursor-pointer"
              >
                Explore Nearby Glasses
                <ArrowDownRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onOpenUpload}
                className="inline-flex items-center gap-2 rounded-full border border-[#CFC7B9] bg-white px-6 py-3 text-sm font-medium text-[#171614] transition hover:border-[#22443A] hover:text-[#22443A] cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                Upload Your Pair
              </button>
            </div>

            {/* Quiet Metrics Bar */}
            <div className="mt-10 grid grid-cols-3 gap-4 border-t border-[#E6E1D8] pt-6 sm:max-w-md sm:gap-6">
              <div>
                <p className="font-mono text-lg font-medium text-[#171614] sm:text-xl">
                  {nearbyCount}
                </p>
                <p className="mt-0.5 text-xs text-[#6C665E]">Pairs in range</p>
              </div>
              <div>
                <p className="font-mono text-lg font-medium text-[#22443A] sm:text-xl">
                  {donateCount}
                </p>
                <p className="mt-0.5 text-xs text-[#6C665E]">Open donations</p>
              </div>
              <div>
                <p className="font-mono text-lg font-medium text-[#A66E38] sm:text-xl">
                  {exchangeCount}
                </p>
                <p className="mt-0.5 text-xs text-[#6C665E]">For exchange</p>
              </div>
            </div>
          </div>

          {/* Right Live 10–15 km Proximity Map Card */}
          <div className="relative lg:col-span-6">
            <div data-surface="dark" className="overflow-hidden rounded-[28px] border border-[#E6E1D8] bg-[#171614] p-5 text-[#FAF8F5] shadow-[0_24px_60px_-30px_rgba(23,22,20,0.45)] sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/8 px-3 py-1 text-xs font-medium text-[#D8E6DF]">
                  <Radar className="h-3.5 w-3.5 text-[#8EC0AE]" />
                  Live 10–15 km Proximity Map
                </div>
                <button
                  type="button"
                  onClick={onUseMyLocation}
                  disabled={isLocating}
                  title="Use live location"
                  aria-label="Use live location"
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-red-500/40 bg-red-500/15 text-red-500 transition hover:border-red-400 hover:bg-red-500/25 hover:text-red-400 disabled:opacity-60 cursor-pointer"
                >
                  {isLocating ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <LocateFixed className="h-5 w-5" />
                  )}
                </button>
              </div>

              <h2 className="mt-3 font-display text-2xl leading-tight sm:text-3xl">
                Try frames before you commit,{' '}
                <span className="italic text-[#A4CEBE]">right around you.</span>
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-[#C2BCB2] sm:text-sm">
                {hasLocation ? (
                  <>
                    Every pin is placed by real Haversine distance from{' '}
                    <span className="font-medium text-white">{activeLocation.area}</span>. Click any
                    dot to inspect its full prescription or style details.
                  </>
                ) : (
                  <>
                    Tap the location icon to plot eyewear by real distance from you. Click any dot
                    to inspect its full prescription or style details.
                  </>
                )}
              </p>

              {/* Legend */}
              <div className="mt-3.5 flex flex-wrap gap-4 text-xs text-[#CFC9BF]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#FAF8F5]" />
                  Buy / Sell
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#E0A96D]" />
                  Exchange
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#68B097]" />
                  Donation
                </span>
              </div>

              {/* Interactive Radar Canvas */}
              <div className="mt-4 flex items-center justify-center">
                <div className="relative aspect-square w-full max-w-[230px]">
                  {[0.33, 0.66, 0.96].map((scale, i) => (
                    <div
                      key={scale}
                      style={{
                        width: `${scale * 92}%`,
                        height: `${scale * 92}%`,
                      }}
                      className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/12"
                    >
                      <span className="absolute left-1/2 top-1 -translate-x-1/2 font-mono text-[9px] text-white/40">
                        {Math.round(displayRadius * ((i + 1) / 3))} km
                      </span>
                    </div>
                  ))}

                  <div className="pointer-events-none absolute inset-y-3 left-1/2 w-px -translate-x-1/2 bg-white/8" />
                  <div className="pointer-events-none absolute inset-x-3 top-1/2 h-px -translate-y-1/2 bg-white/8" />

                  <span className="pointer-events-none absolute left-1/2 top-0 -translate-x-1/2 font-mono text-[9px] text-white/35">N</span>
                  <span className="pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 font-mono text-[9px] text-white/35">S</span>
                  <span className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 font-mono text-[9px] text-white/35">E</span>
                  <span className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 font-mono text-[9px] text-white/35">W</span>

                  <div className="absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2">
                    <span className="absolute -inset-2.5 animate-ping rounded-full bg-[#68B097]/25" />
                    <span className="relative flex h-3.5 w-3.5 items-center justify-center rounded-full border-2 border-[#171614] bg-[#68B097] shadow-lg" />
                  </div>

                  {plotted.map(({ item, xPct, yPct, inRange, distanceKm }) => {
                    const isSelected = activeEntry?.item.id === item.id
                    const pinColor =
                      item.intent === 'donate'
                        ? 'bg-[#68B097]'
                        : item.intent === 'exchange'
                          ? 'bg-[#E0A96D]'
                          : 'bg-[#FAF8F5]'
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onMouseEnter={() => setHoveredId(item.id)}
                        onFocus={() => setHoveredId(item.id)}
                        onClick={() => onSelectListing?.(item)}
                        style={{ left: `${xPct}%`, top: `${yPct}%` }}
                        title={`${item.company} ${item.title} (${formatDistance(distanceKm)})`}
                        aria-label={`View ${item.title}, ${formatDistance(distanceKm)} away`}
                        className={`absolute z-20 -translate-x-1/2 -translate-y-1/2 rounded-full transition-all duration-200 cursor-pointer ${pinColor} ${
                          inRange ? 'opacity-100' : 'opacity-30'
                        } ${
                          isSelected
                            ? 'h-3.5 w-3.5 ring-4 ring-white/25 scale-110'
                            : 'h-2.5 w-2.5 hover:scale-125'
                        }`}
                      />
                    )
                  })}
                </div>
              </div>

              {/* Active Pin Preview */}
              {activeEntry && (
                <div className="mt-4 rounded-2xl border border-white/12 bg-white/6 px-4 py-3 backdrop-blur-sm">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate text-[10px] uppercase tracking-[0.12em] text-[#A9A296]">
                        {activeEntry.item.company} ·{' '}
                        {activeEntry.item.category === 'prescription' ? 'Prescription' : 'Fashion'}
                      </p>
                      <p className="truncate text-sm font-semibold text-white">
                        {activeEntry.item.title}
                      </p>
                      <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-[#C2BCB2]">
                        <MapPin className="h-3 w-3 shrink-0 text-[#8EC0AE]" />
                        <span className="truncate">
                          {activeEntry.item.location.area} · {formatDistance(activeEntry.distanceKm)}
                        </span>
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-sm font-semibold text-[#A4CEBE]">
                        {formatPrice(activeEntry.item.price, activeEntry.item.intent)}
                      </p>
                      <button
                        type="button"
                        onClick={() => onSelectListing?.(activeEntry.item)}
                        className="mt-1.5 rounded-full bg-white px-3 py-1 text-[11px] font-medium text-[#171614] transition hover:bg-[#EAE4D9] cursor-pointer"
                      >
                        Inspect
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Subtle Trust Pill */}
            <div className="mt-3 flex items-center justify-center gap-2 text-xs text-[#6C665E] lg:justify-end">
              <ShieldCheck className="h-3.5 w-3.5 text-[#22443A]" />
              <span>Browse freely · Sign in only when you buy, exchange, donate, or list</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
