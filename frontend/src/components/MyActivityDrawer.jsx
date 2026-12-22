import { X, Trash2, Heart, Package, ShoppingBag, Plus, Pencil } from 'lucide-react'
import EyewearArt from './EyewearArt'
import { formatPrice } from '../utils/geo'

export default function MyActivityDrawer({
  isOpen,
  activeTab,
  user,
  myListings,
  savedListings,
  orders,
  onChangeTab,
  onClose,
  onDeleteListing,
  onEditListing,
  onSelectListing,
  onToggleSave,
  onOpenUpload,
}) {
  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#171614]/45 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Your eyewear activity"
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-in flex h-full w-full max-w-md flex-col border-l border-[#E6E1D8] bg-[#FAF8F5] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E6E1D8] bg-white px-5 py-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#22443A]">
              {user ? user.name : 'Saved Locally'}
            </p>
            <h2 className="font-display text-2xl text-[#171614]">Your Activity</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close activity drawer"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-[#E2DCD1] bg-[#FAF8F5] text-[#171614] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-3 border-b border-[#E6E1D8] bg-white px-2">
          {[
            { id: 'saved', label: `Saved (${savedListings.length})`, icon: Heart },
            { id: 'listings', label: `Listings (${myListings.length})`, icon: Package },
            { id: 'orders', label: `Requests (${orders.length})`, icon: ShoppingBag },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => onChangeTab(id)}
              className={`flex items-center justify-center gap-1.5 border-b-2 py-3 text-xs font-semibold transition cursor-pointer ${
                activeTab === id
                  ? 'border-[#22443A] text-[#22443A]'
                  : 'border-transparent text-[#6C665E] hover:text-[#171614]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 space-y-3 overflow-y-auto p-4 sm:p-5">
          {activeTab === 'saved' &&
            (savedListings.length === 0 ? (
              <EmptyState
                title="No saved glasses yet"
                text="Tap the heart icon on any prescription or fashion frame to shortlist pairs nearby."
              />
            ) : (
              savedListings.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-3 rounded-2xl border border-[#E6E1D8] bg-white p-3"
                >
                  <button
                    type="button"
                    onClick={() => {
                      onClose()
                      onSelectListing(item)
                    }}
                    className="shrink-0 cursor-pointer"
                  >
                    <EyewearArt
                      frameStyle={item.frameStyle}
                      imageUrl={item.imageUrl}
                      alt={item.title}
                      className="h-16 w-24 rounded-xl"
                    />
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] uppercase tracking-wider text-[#6C665E]">
                      {item.company}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        onClose()
                        onSelectListing(item)
                      }}
                      className="truncate text-left text-sm font-semibold text-[#171614] hover:text-[#22443A] cursor-pointer"
                    >
                      {item.title}
                    </button>
                    <p className="text-xs font-semibold text-[#22443A]">
                      {formatPrice(item.price, item.intent)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onToggleSave(item.id)}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#8C3B3B] hover:bg-[#FBF3F3] cursor-pointer"
                    aria-label="Remove saved"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))
            ))}

          {activeTab === 'listings' &&
            (myListings.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#D7CFC1] bg-white/70 p-6 text-center">
                <p className="text-sm font-semibold text-[#171614]">No uploaded glasses yet</p>
                <p className="mt-1 text-xs text-[#6C665E]">
                  List your second-hand prescription or fashion glasses for sale, exchange, or
                  donation.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onClose()
                    onOpenUpload()
                  }}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-[#22443A] px-4 py-2 text-xs font-medium text-white cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  List Glasses
                </button>
              </div>
            ) : (
              myListings.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-3 rounded-2xl border border-[#E6E1D8] bg-white p-3"
                >
                  <EyewearArt
                    frameStyle={item.frameStyle}
                    imageUrl={item.imageUrl}
                    alt={item.title}
                    className="h-16 w-24 shrink-0 rounded-xl"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] uppercase tracking-wider text-[#6C665E]">
                      {item.category === 'prescription' ? 'Rx' : 'Fashion'} · {item.intent}
                    </p>
                    <p className="truncate text-sm font-semibold text-[#171614]">{item.title}</p>
                    <p className="text-xs font-semibold text-[#22443A]">
                      {formatPrice(item.price, item.intent)} ·{' '}
                      <span className="capitalize text-[#6C665E]">{item.status}</span>
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        onClose()
                        onEditListing(item)
                      }}
                      aria-label="Edit listing"
                      className="flex h-8 w-8 items-center justify-center rounded-full text-[#22443A] hover:bg-[#EEF3F1] cursor-pointer"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteListing(item.id)}
                      aria-label="Delete listing"
                      className="flex h-8 w-8 items-center justify-center rounded-full text-[#8C3B3B] hover:bg-[#FBF3F3] cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))
            ))}

          {activeTab === 'orders' &&
            (orders.length === 0 ? (
              <EmptyState
                title="No orders or requests yet"
                text="When you buy, propose an exchange, or claim a donation, it will show up here."
              />
            ) : (
              orders.map((order) => (
                <div
                  key={order.id}
                  className="rounded-2xl border border-[#E6E1D8] bg-white p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full bg-[#EEF3F1] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#22443A]">
                      {order.intent === 'donate'
                        ? 'Donation Requested'
                        : order.intent === 'exchange'
                          ? 'Exchange Proposed'
                          : 'Order Placed'}
                    </span>
                    <span className="text-xs font-semibold text-[#171614]">
                      {formatPrice(order.price, order.intent)}
                    </span>
                  </div>
                  <p className="mt-2 text-sm font-semibold text-[#171614]">{order.title}</p>
                  <p className="text-xs text-[#6C665E]">
                    {order.company} · {order.area} ·{' '}
                    {order.fulfillment === 'pickup' ? 'Local Meetup' : 'Local Courier'}
                  </p>
                  {order.note && (
                    <p className="mt-2 rounded-lg bg-[#FAF8F5] px-2.5 py-1.5 text-xs text-[#4F4A43]">
                      &ldquo;{order.note}&rdquo;
                    </p>
                  )}
                </div>
              ))
            ))}
        </div>
      </div>
    </div>
  )
}

function EmptyState({ title, text }) {
  return (
    <div className="rounded-2xl border border-dashed border-[#D7CFC1] bg-white/70 p-6 text-center">
      <p className="text-sm font-semibold text-[#171614]">{title}</p>
      <p className="mt-1 text-xs leading-relaxed text-[#6C665E]">{text}</p>
    </div>
  )
}
