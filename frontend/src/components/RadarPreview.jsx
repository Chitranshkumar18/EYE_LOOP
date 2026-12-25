import { useMemo, useState } from 'react'
import { MapPin, Radar } from 'lucide-react'
import { calculateBearing, formatDistance, formatPrice } from '../utils/geo'

/**
 * Interactive minimalist radial proximity radar showing registered glasses
 * plotted by actual bearing and distance relative to the user's selected location.
 */
export default function RadarPreview({
  activeLocation,
  radiusKm,
  listingsWithDistance,
  onSelectListing,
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
      // Spread pins at identical neighborhood slightly so none overlap
      const angleDeg = hasCoords ? bearing + (idx % 3 - 1) * 10 : bearing
      const angleRad = ((angleDeg - 90) * Math.PI) / 180
      const rawRatio = hasCoords ? entry.distanceKm / displayRadius : 0.35 + ((idx % 4) * 0.14)
      const clampedRatio = hasCoords && entry.distanceKm === 0 ? 0.1 : Math.min(rawRatio, 0.96)
      // Map radius [0..1] to percentage [0..44%] from center
      const rPct = clampedRatio * 44
      return {
        ...entry,
        xPct: 50 + Math.cos(angleRad) * rPct,
        yPct: 50 + Math.sin(angleRad) * rPct,
        inRange: !hasLocation || radiusKm === 100 ? true : entry.distanceKm <= radiusKm,
      }
    })
  }, [listingsWithDistance, activeLocation, displayRadius, radiusKm, hasLocation])

  const activeEntry = plotted.find((p) => p.item.id === hoveredId) || plotted.find((p) => p.inRange)

  return (
    <section
      id="nearby-radar"
      className="mx-auto max-w-7xl px-4 pb-6 pt-16 sm:px-6 lg:px-8"
    >
      <div data-surface="dark" className="overflow-hidden rounded-[28px] border border-[#E6E1D8] bg-[#171614] text-[#FAF8F5] shadow-[0_24px_60px_-30px_rgba(23,22,20,0.45)]">
        <div className="grid grid-cols-1 items-center gap-8 p-6 sm:p-10 lg:grid-cols-12">
          {/* Left Copy & Active Pin Card */}
          <div className="lg:col-span-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/8 px-3 py-1 text-xs font-medium text-[#D8E6DF]">
              <Radar className="h-3.5 w-3.5 text-[#8EC0AE]" />
              Live 10–15 km Proximity Map
            </div>
            <h2 className="mt-4 font-display text-3xl leading-tight sm:text-4xl">
              Try frames before you commit,{' '}
              <span className="italic text-[#A4CEBE]">right around you.</span>
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#C2BCB2]">
              {hasLocation ? (
                <>
                  Every pin is placed by real Haversine distance from{' '}
                  <span className="font-medium text-white">{activeLocation.area}</span>. Click any dot
                  to inspect its full prescription or style details.
                </>
              ) : (
                <>
                  Use your location to plot registered glasses by real Haversine distance around
                  you. Click any dot to inspect its full prescription or style details.
                </>
              )}
            </p>

            {/* Legend */}
            <div className="mt-5 flex flex-wrap gap-4 text-xs text-[#CFC9BF]">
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

            {/* Active Pin Preview */}
            {activeEntry && (
              <div className="mt-7 rounded-2xl border border-white/12 bg-white/6 p-4 backdrop-blur-sm">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.12em] text-[#A9A296]">
                      {activeEntry.item.company} ·{' '}
                      {activeEntry.item.category === 'prescription' ? 'Prescription' : 'Fashion'}
                    </p>
                    <p className="mt-0.5 text-sm font-semibold text-white">
                      {activeEntry.item.title}
                    </p>
                    <p className="mt-1 inline-flex items-center gap-1 text-xs text-[#C2BCB2]">
                      <MapPin className="h-3 w-3 text-[#8EC0AE]" />
                      {activeEntry.item.location.area} · {formatDistance(activeEntry.distanceKm)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-[#A4CEBE]">
                      {formatPrice(activeEntry.item.price, activeEntry.item.intent)}
                    </p>
                    <button
                      type="button"
                      onClick={() => onSelectListing(activeEntry.item)}
                      className="mt-2 rounded-full bg-white px-3 py-1 text-[11px] font-medium text-[#171614] transition hover:bg-[#EAE4D9] cursor-pointer"
                    >
                      Inspect
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Right Interactive Radar Canvas */}
          <div className="flex items-center justify-center lg:col-span-7">
            <div className="relative aspect-square w-full max-w-[390px]">
              {/* Concentric rings */}
              {[0.33, 0.66, 0.96].map((scale, i) => (
                <div
                  key={scale}
                  style={{
                    width: `${scale * 92}%`,
                    height: `${scale * 92}%`,
                  }}
                  className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/12"
                >
                  <span className="absolute left-1/2 top-1 -translate-x-1/2 font-mono text-[10px] text-white/40">
                    {Math.round(displayRadius * ((i + 1) / 3))} km
                  </span>
                </div>
              ))}

              {/* Subtle crosshair axes */}
              <div className="pointer-events-none absolute inset-y-4 left-1/2 w-px -translate-x-1/2 bg-white/8" />
              <div className="pointer-events-none absolute inset-x-4 top-1/2 h-px -translate-y-1/2 bg-white/8" />

              {/* Compass letters */}
              <span className="pointer-events-none absolute left-1/2 top-0 -translate-x-1/2 font-mono text-[10px] text-white/35">N</span>
              <span className="pointer-events-none absolute bottom-0 left-1/2 -translate-x-1/2 font-mono text-[10px] text-white/35">S</span>
              <span className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 font-mono text-[10px] text-white/35">E</span>
              <span className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 font-mono text-[10px] text-white/35">W</span>

              {/* Center User Location Beacon */}
              <div className="absolute left-1/2 top-1/2 z-10 -translate-x-1/2 -translate-y-1/2">
                <span className="absolute -inset-3 animate-ping rounded-full bg-[#68B097]/25" />
                <span className="relative flex h-4 w-4 items-center justify-center rounded-full border-2 border-[#171614] bg-[#68B097] shadow-lg" />
              </div>

              {/* Listing Pins */}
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
                    onClick={() => onSelectListing(item)}
                    style={{ left: `${xPct}%`, top: `${yPct}%` }}
                    title={`${item.company} ${item.title} (${formatDistance(distanceKm)})`}
                    aria-label={`View ${item.title}, ${formatDistance(distanceKm)} away`}
                    className={`absolute z-20 -translate-x-1/2 -translate-y-1/2 rounded-full transition-all duration-200 cursor-pointer ${pinColor} ${
                      inRange ? 'opacity-100' : 'opacity-30'
                    } ${
                      isSelected
                        ? 'h-4 w-4 ring-4 ring-white/25 scale-110'
                        : 'h-3 w-3 hover:scale-125'
                    }`}
                  />
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
