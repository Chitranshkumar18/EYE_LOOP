import { MapPin, Navigation, Loader2 } from 'lucide-react'
import { PRESET_LOCATIONS } from '../data/seedData'

const RADIUS_CHIPS = [
  { label: '5 km', value: 5 },
  { label: '10 km', value: 10 },
  { label: '15 km', value: 15 },
  { label: '25 km', value: 25 },
  { label: 'All Delhi NCR', value: 100 },
]

export default function LocationBar({
  activeLocation,
  radiusKm,
  isLocating,
  inRangeCount,
  totalCount,
  onSelectPreset,
  onUseMyLocation,
  onChangeRadius,
}) {
  return (
    <section
      id="location-bar"
      className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8"
    >
      <div className="rounded-[24px] border border-[#E6E1D8] bg-white p-4 shadow-[0_12px_36px_-24px_rgba(23,22,20,0.12)] sm:p-5">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          {/* Left: Location Selector + GPS */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#EEF3F1] text-[#22443A]">
                <MapPin className="h-4.5 w-4.5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#6C665E]">
                  Your Neighborhood
                </p>
                <select
                  value={activeLocation.id}
                  onChange={(e) => {
                    const found = PRESET_LOCATIONS.find((l) => l.id === e.target.value)
                    if (found) onSelectPreset(found)
                  }}
                  aria-label="Select neighborhood location"
                  className="mt-0.5 w-full max-w-full truncate bg-transparent pr-2 text-sm font-semibold text-[#171614] focus:outline-none cursor-pointer"
                >
                  {activeLocation.id === 'gps' && (
                    <option value="gps">{activeLocation.area} (Live GPS)</option>
                  )}
                  {PRESET_LOCATIONS.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.area}, {loc.city}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <button
              type="button"
              onClick={onUseMyLocation}
              disabled={isLocating}
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full border border-[#DFD8CB] bg-[#FAF8F5] px-3.5 text-xs font-medium text-[#171614] transition hover:border-[#22443A] hover:text-[#22443A] disabled:opacity-60 cursor-pointer"
            >
              {isLocating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#22443A]" />
              ) : (
                <Navigation className="h-3.5 w-3.5 text-[#22443A]" />
              )}
              {isLocating ? 'Locating…' : 'Use my location'}
            </button>
          </div>

          {/* Right: Distance Range Slider & Chips */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5">
            <div className="min-w-[210px] flex-1">
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="font-medium text-[#5C564E]">Search radius</span>
                <span className="font-mono font-medium text-[#22443A]">
                  {radiusKm === 100 ? 'All distances' : `${radiusKm} km`}
                </span>
              </div>
              <input
                type="range"
                min="2"
                max="50"
                step="1"
                value={Math.min(radiusKm, 50)}
                onChange={(e) => onChangeRadius(Number(e.target.value))}
                className="range-optical w-full cursor-pointer"
                aria-label="Distance range in kilometers"
              />
              <div className="mt-1 flex justify-between font-mono text-[10px] text-[#8E877D]">
                <span>2 km</span>
                <span>10–15 km ideal</span>
                <span>50 km</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {RADIUS_CHIPS.map((chip) => {
                const active = radiusKm === chip.value
                return (
                  <button
                    key={chip.value}
                    type="button"
                    onClick={() => onChangeRadius(chip.value)}
                    className={`rounded-full px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                      active
                        ? 'bg-[#22443A] text-[#FAF8F5] shadow-sm'
                        : 'bg-[#F4F1EB] text-[#56514A] hover:bg-[#EAE4D9] hover:text-[#171614]'
                    }`}
                  >
                    {chip.label}
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {/* Status hint when some items are outside range */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#F0ECE4] pt-3 text-xs text-[#6C665E]">
          <span>
            Showing <strong className="font-semibold text-[#171614]">{inRangeCount}</strong> of{' '}
            {totalCount} registered glasses{' '}
            {radiusKm === 100
              ? 'across all locations.'
              : `within ${radiusKm} km of ${activeLocation.area}.`}
          </span>
          {radiusKm !== 100 && inRangeCount < totalCount && (
            <button
              type="button"
              onClick={() => onChangeRadius(100)}
              className="font-medium text-[#22443A] underline underline-offset-4 hover:text-[#171614] cursor-pointer"
            >
              Show {totalCount - inRangeCount} farther pair{totalCount - inRangeCount > 1 ? 's' : ''}
            </button>
          )}
        </div>
      </div>
    </section>
  )
}
