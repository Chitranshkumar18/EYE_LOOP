import { Search, SlidersHorizontal, X } from 'lucide-react'

const CATEGORIES = [
  { id: 'all', label: 'All Glasses' },
  { id: 'prescription', label: 'Prescription (Rx)' },
  { id: 'fashion', label: 'Fashion / Sun' },
]

const INTENTS = [
  { id: 'all', label: 'All' },
  { id: 'sell', label: 'Buy / Sell' },
  { id: 'exchange', label: 'Exchange' },
  { id: 'donate', label: 'Donate (Free)' },
]

export default function FilterBar({
  category,
  intent,
  searchQuery,
  sortBy,
  onChangeCategory,
  onChangeIntent,
  onChangeSearch,
  onChangeSort,
  onReset,
  hasActiveFilters,
}) {
  return (
    <div id="catalog" className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4">
        {/* Top Row: Category Underline Tabs + Search + Sort */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          {/* Category Segmented Pills */}
          <div className="inline-flex w-full overflow-x-auto no-scrollbar rounded-full border border-[#E6E1D8] bg-[#F3F0EA] p-1 md:w-auto">
            {CATEGORIES.map((item) => {
              const active = category === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChangeCategory(item.id)}
                  className={`flex-1 whitespace-nowrap rounded-full px-2.5 py-2 text-[11px] font-medium transition sm:px-4 sm:text-sm md:flex-none cursor-pointer ${
                    active
                      ? 'bg-white text-[#171614] shadow-sm'
                      : 'text-[#6C665E] hover:text-[#171614]'
                  }`}
                >
                  {item.label}
                </button>
              )
            })}
          </div>

          {/* Search & Sort */}
          <div className="flex flex-1 flex-col gap-2.5 sm:flex-row sm:items-center md:max-w-lg md:justify-end">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8C857B]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onChangeSearch(e.target.value)}
                placeholder="Search brand, style, or SPH (e.g. -1.75)…"
                className="h-10 w-full rounded-full border border-[#E2DCD1] bg-white pl-10 pr-9 text-sm text-[#171614] placeholder:text-[#9C958B] focus:border-[#22443A] focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onChangeSearch('')}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8C857B] hover:text-[#171614] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="relative flex items-center">
              <SlidersHorizontal className="pointer-events-none absolute left-3.5 h-3.5 w-3.5 text-[#6C665E]" />
              <select
                value={sortBy}
                onChange={(e) => onChangeSort(e.target.value)}
                aria-label="Sort listings"
                className="h-10 w-full rounded-full border border-[#E2DCD1] bg-white pl-9 pr-4 text-xs font-medium text-[#171614] focus:border-[#22443A] focus:outline-none sm:w-auto sm:text-sm cursor-pointer"
              >
                <option value="nearest">Nearest first</option>
                <option value="newest">Newest listed</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
              </select>
            </div>
          </div>
        </div>

        {/* Bottom Row: Intent Pills */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {INTENTS.map((item) => {
              const active = intent === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChangeIntent(item.id)}
                  className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                    active
                      ? item.id === 'donate'
                        ? 'border-[#22443A] bg-[#22443A] text-white'
                        : item.id === 'exchange'
                          ? 'border-[#A66E38] bg-[#A66E38] text-white'
                          : 'border-[#171614] bg-[#171614] text-white'
                      : 'border-[#E2DCD1] bg-white text-[#56514A] hover:border-[#171614]/35 hover:text-[#171614]'
                  }`}
                >
                  {item.label}
                </button>
              )
            })}
          </div>

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onReset}
              className="text-xs font-medium text-[#8C3B3B] underline underline-offset-4 hover:text-[#171614] cursor-pointer"
            >
              Reset filters
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
