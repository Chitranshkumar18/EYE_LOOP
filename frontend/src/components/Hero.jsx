import { ArrowDownRight, MapPin, Plus, ShieldCheck } from 'lucide-react'
import EyewearArt from './EyewearArt'

export default function Hero({
  nearbyCount,
  donateCount,
  exchangeCount,
  radiusKm,
  activeLocation,
  onExplore,
  onOpenUpload,
}) {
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
                {nearbyCount} pairs available within {radiusKm === 100 ? 'your city' : `${radiusKm} km`} of{' '}
                <strong className="font-semibold text-[#171614]">{activeLocation.area}</strong>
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

          {/* Right Editorial Showcase Column */}
          <div className="relative lg:col-span-6">
            <div className="group relative overflow-hidden rounded-[28px] border border-[#E4DDD1] bg-white p-3 shadow-[0_24px_60px_-24px_rgba(23,22,20,0.14)] sm:p-4">
              {/* Featured Top Studio Shot */}
              <div className="relative overflow-hidden rounded-[20px]">
                <EyewearArt
                  frameStyle="tortoise-rect"
                  alt="Featured Havana Tortoiseshell prescription glasses"
                  className="aspect-[16/9] w-full"
                />
                {/* Minimal floating caption */}
                <div className="absolute left-3.5 top-3.5 flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 text-[11px] font-medium text-[#171614] backdrop-blur-sm">
                  <MapPin className="h-3 w-3 text-[#22443A]" />
                  3.6 km · Khan Market
                </div>
                <div className="absolute bottom-3.5 left-3.5 right-3.5 flex items-end justify-between gap-2 rounded-2xl border border-white/60 bg-white/88 px-4 py-3 backdrop-blur-md">
                  <div>
                    <p className="text-[11px] uppercase tracking-[0.12em] text-[#6C665E]">
                      Prescription · Ray-Ban
                    </p>
                    <p className="text-sm font-semibold text-[#171614]">
                      Classic Tortoiseshell Acetate
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-[11px] text-[#22443A]">OD -1.75 · OS -1.50</p>
                    <p className="text-sm font-semibold text-[#171614]">₹2,850</p>
                  </div>
                </div>
              </div>

              {/* Lower Two Studio Frames */}
              <div className="mt-3 grid grid-cols-2 gap-3">
                <div className="overflow-hidden rounded-[18px] border border-[#ECE7DE]">
                  <EyewearArt
                    frameStyle="havana-sun"
                    alt="Fashion Havana polarized sunglasses"
                    className="aspect-[4/2.4] w-full"
                  />
                  <div className="flex items-center justify-between bg-[#FAF8F5] px-3 py-2 text-xs">
                    <span className="truncate font-medium text-[#171614]">Fashion · Sun</span>
                    <span className="shrink-0 font-mono text-[11px] text-[#6C665E]">No Rx</span>
                  </div>
                </div>

                <div className="overflow-hidden rounded-[18px] border border-[#ECE7DE]">
                  <EyewearArt
                    frameStyle="titanium-round"
                    alt="Titanium round optical eyeglasses"
                    className="aspect-[4/2.4] w-full"
                  />
                  <div className="flex items-center justify-between bg-[#FAF8F5] px-3 py-2 text-xs">
                    <span className="truncate font-medium text-[#171614]">Exchange · Air</span>
                    <span className="shrink-0 font-mono text-[11px] text-[#22443A]">PD 64</span>
                  </div>
                </div>
              </div>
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
