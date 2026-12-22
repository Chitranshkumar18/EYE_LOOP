export default function Footer({ totalListings, donateCount, onOpenUpload, onJumpTo }) {
  return (
    <footer className="mt-20 border-t border-[#E6E1D8] bg-[#F4F1EB]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          <div className="md:col-span-5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#171614] text-[#FAF8F5]">
                <svg viewBox="0 0 28 14" className="h-3.5 w-5" fill="none" stroke="currentColor" strokeWidth="1.9">
                  <circle cx="7" cy="7" r="4.5" />
                  <circle cx="21" cy="7" r="4.5" />
                  <path d="M11.5 6.8 Q14 4.8 16.5 6.8" strokeLinecap="round" />
                </svg>
              </span>
              <span className="text-sm font-semibold tracking-[0.14em] text-[#171614]">
                EYE LOOP
              </span>
            </div>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#6C665E]">
              A thoughtful local marketplace for pre-loved prescription glasses and fashion frames.
              Keeping clear vision affordable, circular, and close to home.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-6 text-sm sm:grid-cols-3 md:col-span-7">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#171614]">
                Discover
              </p>
              <ul className="mt-3 space-y-2 text-[#6C665E]">
                <li>
                  <button type="button" onClick={() => onJumpTo('catalog')} className="hover:text-[#171614] cursor-pointer">
                    All Glasses ({totalListings})
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => onJumpTo('nearby-radar')} className="hover:text-[#171614] cursor-pointer">
                    Nearby 10–15 km Radar
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => onJumpTo('donate-filter')} className="hover:text-[#171614] cursor-pointer">
                    Free Donations ({donateCount})
                  </button>
                </li>
              </ul>
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#171614]">
                Share
              </p>
              <ul className="mt-3 space-y-2 text-[#6C665E]">
                <li>
                  <button type="button" onClick={onOpenUpload} className="hover:text-[#171614] cursor-pointer">
                    Sell Second-Hand Rx
                  </button>
                </li>
                <li>
                  <button type="button" onClick={onOpenUpload} className="hover:text-[#171614] cursor-pointer">
                    List Fashion Frames
                  </button>
                </li>
                <li>
                  <button type="button" onClick={onOpenUpload} className="hover:text-[#171614] cursor-pointer">
                    Donate a Pair
                  </button>
                </li>
              </ul>
            </div>

            <div className="col-span-2 sm:col-span-1">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#171614]">
                Promise
              </p>
              <p className="mt-3 text-xs leading-relaxed text-[#6C665E]">
                Frontend demo with local browser persistence. Register, upload frames, filter by
                real distance, and test every flow instantly.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-2 border-t border-[#E2DCD1] pt-6 text-xs text-[#7D766D] sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} EYE LOOP. Crafted for circular eyewear.</p>
          <p>Built with React &amp; Tailwind CSS</p>
        </div>
      </div>
    </footer>
  )
}
