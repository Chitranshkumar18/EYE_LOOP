import { useEffect, useState } from 'react'
import { X, Eye, Sparkles, Upload, MapPin, Check, Trash2, Navigation, Loader2, ExternalLink } from 'lucide-react'
import { CONDITIONS, FRAME_STYLES } from '../data/seedData'
import EyewearArt from './EyewearArt'
import { formatDiopter, formatPrice, reverseGeocode } from '../utils/geo'

const MAX_IMAGES = 5
const MAX_DIMENSION = 1400
const JPEG_QUALITY = 0.82
const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5 MB per image
const MAX_TOTAL_SIZE = 10 * 1024 * 1024; // 10 MB total

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('Failed to read image file'))
    reader.readAsDataURL(file)
  })
}

async function prepareImageForUpload(file) {
  const dataUrl = await readFileAsDataUrl(file)
  // Keep small images untouched; resize/compress larger photos so 5 images upload smoothly
  if (file.size <= 400 * 1024) return dataUrl

  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => {
      try {
        let { width, height } = img
        if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
          const ratio = Math.min(MAX_DIMENSION / width, MAX_DIMENSION / height)
          width = Math.round(width * ratio)
          height = Math.round(height * ratio)
        }
        const canvas = document.createElement('canvas')
        canvas.width = width
        canvas.height = height
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          resolve(dataUrl)
          return
        }
        ctx.drawImage(img, 0, 0, width, height)
        resolve(canvas.toDataURL('image/jpeg', JPEG_QUALITY))
      } catch {
        resolve(dataUrl)
      }
    }
    img.onerror = () => resolve(dataUrl)
    img.src = dataUrl
  })
}

const INITIAL_RX = {
  rightSph: '-1.50',
  leftSph: '-1.50',
  rightCyl: '-0.25',
  leftCyl: '0.00',
  rightAxis: '180',
  leftAxis: '180',
  pd: '62',
}

export default function UploadModal({
  isOpen,
  user,
  activeLocation,
  editingListing = null,
  onClose,
  onSubmit,
}) {
  const [category, setCategory] = useState('prescription') // 'prescription' | 'fashion'
  const [intents, setIntents] = useState(['sell']) // multi-select: 'sell' | 'exchange' | 'donate'
  const [saleType, setSaleType] = useState('with-frame') // rx only: 'with-frame' | 'only-lens'
  const [company, setCompany] = useState('')
  const [title, setTitle] = useState('')
  const [price, setPrice] = useState('')
  const [description, setDescription] = useState('')
  const [condition, setCondition] = useState('Like New')
  const [liveLocation, setLiveLocation] = useState(null)
  const [isLocating, setIsLocating] = useState(false)
  const [frameStyle, setFrameStyle] = useState('tortoise-rect')
  const [images, setImages] = useState([])
  const [isProcessingImages, setIsProcessingImages] = useState(false)
  const [rx, setRx] = useState(INITIAL_RX)
  const [error, setError] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    if (!isOpen) return
    setError('')
    if (editingListing) {
      setCategory(editingListing.category || 'prescription')
      setIntents(
        editingListing.intents?.length
          ? editingListing.intents
          : [editingListing.intent || 'sell']
      )
      setSaleType(editingListing.saleType || 'with-frame')
      setCompany(editingListing.company || '')
      setTitle(editingListing.title || '')
      setPrice(
        editingListing.price != null && editingListing.price > 0
          ? String(editingListing.price)
          : editingListing.intents?.length === 1 && editingListing.intents[0] === 'donate'
            ? ''
            : String(editingListing.price ?? '')
      )
      setDescription(editingListing.description || '')
      setCondition(editingListing.condition || 'Like New')
      setLiveLocation(editingListing.location || null)
      setFrameStyle(editingListing.frameStyle || 'tortoise-rect')
      const existingImages = Array.isArray(editingListing.images) && editingListing.images.length > 0
        ? editingListing.images.filter(Boolean).slice(0, MAX_IMAGES)
        : editingListing.imageUrl
          ? [editingListing.imageUrl]
          : []
      setImages(existingImages)
      setIsProcessingImages(false)
      if (editingListing.prescription) {
        setRx({
          rightSph: String(editingListing.prescription.rightSph ?? 0),
          leftSph: String(editingListing.prescription.leftSph ?? 0),
          rightCyl: String(editingListing.prescription.rightCyl ?? 0),
          leftCyl: String(editingListing.prescription.leftCyl ?? 0),
          rightAxis: String(editingListing.prescription.rightAxis ?? 0),
          leftAxis: String(editingListing.prescription.leftAxis ?? 0),
          pd: String(editingListing.prescription.pd ?? 62),
        })
      } else {
        setRx(INITIAL_RX)
      }
      return
    }
    setCategory('prescription')
    setIntents(['sell'])
    setSaleType('with-frame')
    setLiveLocation(null)
    setCompany('')
    setTitle('')
    setPrice('')
    setDescription('')
    setCondition('Like New')
    setFrameStyle('tortoise-rect')
    setImages([])
    setIsProcessingImages(false)
    setRx(INITIAL_RX)
    setLiveLocation(null)
    setIsLocating(false)
  }, [isOpen, editingListing, activeLocation])

  // Auto-select matching default studio style when switching category
  const handleCategoryChange = (nextCategory) => {
    setCategory(nextCategory)
    setError('')
    const matching = FRAME_STYLES.find((f) => f.category === nextCategory)
    if (matching) setFrameStyle(matching.id)
  }

  if (!isOpen) return null

  const isRx = category === 'prescription'
  const primaryIntent = intents.includes('sell')
    ? 'sell'
    : intents.includes('exchange')
      ? 'exchange'
      : 'donate'
  const isDonate = intents.length === 1 && intents.includes('donate')
  const availableStyles = FRAME_STYLES.filter((f) => f.category === category)

  const handleFetchLiveLocation = () => {
    if (!navigator.geolocation) {
      setError('Live location is not supported by your browser.')
      return
    }
    setIsLocating(true)
    setError('')
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(5))
        const lng = Number(pos.coords.longitude.toFixed(5))
        const place = await reverseGeocode(lat, lng)
        setLiveLocation({
          id: 'gps',
          area: place.area,
          city: place.city,
          fullAddress: place.fullAddress,
          lat,
          lng,
        })
        setIsLocating(false)
      },
      () => {
        setIsLocating(false)
        setError('Please allow location access to capture your live pickup location.')
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 10000 }
    )
  }

  const toggleIntent = (id) => {
    setIntents((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((item) => item !== id) : prev
      }
      return [...prev, id]
    })
  }

  const intentBadgeText = intents
    .map((id) => (id === 'donate' ? 'Donation' : id === 'exchange' ? 'Exchange' : 'For Sale'))
    .join(' · ')

  // const handlePhotoUpload = async (e) => {
  //   const selectedFiles = Array.from(e.target.files || [])
  //   if (selectedFiles.length === 0) return

  //   const remainingSlots = MAX_IMAGES - images.length
  //   if (remainingSlots <= 0) {
  //     setError(`You can upload a maximum of ${MAX_IMAGES} photos.`)
  //     return
  //   }

  //   const validFiles = selectedFiles.filter((file) => {
  //     if (!file.type.startsWith('image/')) return false
  //     if (file.size > 10 * 1024 * 1024) return false
  //     return true
  //   })

  //   if (validFiles.length === 0) {
  //     setError('Please choose valid image files (under 10 MB each).')
  //     return
  //   }

  //   const filesToAdd = validFiles.slice(0, remainingSlots)
  //   setIsProcessingImages(true)
  //   setError('')

  //   try {
  //     const processed = await Promise.all(filesToAdd.map(prepareImageForUpload))
  //     setImages((prev) => [...prev, ...processed].slice(0, MAX_IMAGES))

  //     if (validFiles.length > remainingSlots) {
  //       setError(`Only ${MAX_IMAGES} photos allowed. Extra photos were skipped.`)
  //     } else if (validFiles.length < selectedFiles.length) {
  //       setError('Some files were skipped (only images under 10 MB are allowed).')
  //     }
  //   } catch {
  //     setError('Could not process one or more photos. Please try again.')
  //   } finally {
  //     setIsProcessingImages(false)
  //   }
  // }




const handlePhotoUpload = async (e) => {
  const selectedFiles = Array.from(e.target.files || []);
  if (selectedFiles.length === 0) return;

  const remainingSlots = MAX_IMAGES - images.length;

  if (remainingSlots <= 0) {
    setError(`You can upload a maximum of ${MAX_IMAGES} photos.`);
    return;
  }

  const validFiles = selectedFiles.filter((file) => {
    if (!file.type.startsWith('image/')) return false;
    if (file.size > 10 * 1024 * 1024) return false;
    return true;
  });

  if (validFiles.length === 0) {
    setError('Please choose valid image files (under 10 MB each).');
    return;
  }

  const filesToAdd = validFiles.slice(0, remainingSlots);

  setIsProcessingImages(true);
  setError('');

  try {
    const processed = await Promise.all(
      filesToAdd.map(prepareImageForUpload)
    );

    // Calculate actual decoded image size from Base64 data URLs
    const getImageSize = (dataUrl) => {
      if (!dataUrl.startsWith('data:')) return 0;

      const base64 = dataUrl.split(',')[1] || '';
      const padding = (base64.match(/=*$/)?.[0].length || 0);

      return Math.floor((base64.length * 3) / 4) - padding;
    };

    // Check individual image size
    const oversizedImage = processed.some(
      (image) => getImageSize(image) > MAX_IMAGE_SIZE
    );

    if (oversizedImage) {
      setError('Each processed image must be under 5 MB. Please choose smaller photos.');
      return;
    }

    // Check combined image size, including existing Base64 images
    const existingSize = images.reduce(
      (total, image) => total + getImageSize(image),
      0
    );

    const newSize = processed.reduce(
      (total, image) => total + getImageSize(image),
      0
    );

    if (existingSize + newSize > MAX_TOTAL_SIZE) {
      setError('Total image size must be under 10 MB. Please remove some photos or choose smaller images.');
      return;
    }

    setImages((prev) => [...prev, ...processed].slice(0, MAX_IMAGES));

    if (validFiles.length > remainingSlots) {
      setError(`Only ${MAX_IMAGES} photos allowed. Extra photos were skipped.`);
    } else if (validFiles.length < selectedFiles.length) {
      setError('Some files were skipped (only images under 10 MB are allowed).');
    }
  } catch {
    setError('Could not process one or more photos. Please try again.');
  } finally {
    setIsProcessingImages(false);
  }
};






  const handleRemovePhoto = (index) => {
    setImages((prev) => prev.filter((_, idx) => idx !== index))
    setError('')
  }

  const handleMakeCoverPhoto = (index) => {
    if (index === 0) return
    setImages((prev) => {
      const target = prev[index]
      if (!target) return prev
      return [target, ...prev.filter((_, idx) => idx !== index)]
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (isSaving) return
    setError('')

    if (!liveLocation) {
      setError('Please click live location to capture your pickup location before publishing.')
      return
    }
    if (images.length < 1) {
      setError('Please upload at least 1 real photo of your glasses before publishing.')
      return
    }
    if (images.length > MAX_IMAGES) {
      setError(`You can upload a maximum of ${MAX_IMAGES} photos.`)
      return
    }
    if (!company.trim()) {
      setError('Please enter the company / brand name.')
      return
    }
    if (!description.trim() || description.trim().length < 10) {
      setError('Please add a short description (at least 10 characters).')
      return
    }
    if (!isDonate && (price === '' || Number(price) < 0)) {
      setError('Please enter a valid price in ₹.')
      return
    }

    if (isRx) {
      const pdNum = Number(rx.pd)
      if (!pdNum || pdNum < 40 || pdNum > 85) {
        setError('Please enter a valid PD between 40 and 85 mm.')
        return
      }
    }

    const generatedTitle =
      title.trim() ||
      FRAME_STYLES.find((f) => f.id === frameStyle)?.label ||
      (isRx ? `${company.trim()} Optical Frame` : `${company.trim()} Fashion Frame`)

    const newListing = {
      id: editingListing ? editingListing.id : `ew-${Date.now()}`,
      title: generatedTitle,
      company: company.trim(),
      category,
      intent: primaryIntent,
      intents: [...intents],
      price: isDonate ? 0 : Math.round(Number(price)),
      condition,
      frameStyle,
      images: [...images],
      imageUrl: images[0] || null,
      description: description.trim(),
      ...(isRx
        ? {
            saleType,
            prescription: {
              rightSph: Number(rx.rightSph) || 0,
              leftSph: Number(rx.leftSph) || 0,
              rightCyl: Number(rx.rightCyl) || 0,
              leftCyl: Number(rx.leftCyl) || 0,
              rightAxis: Math.min(180, Math.max(0, Number(rx.rightAxis) || 0)),
              leftAxis: Math.min(180, Math.max(0, Number(rx.leftAxis) || 0)),
              pd: Number(rx.pd) || 62,
            },
          }
        : {}),
      location: liveLocation,
      seller: editingListing
        ? editingListing.seller
        : {
            id: user.id,
            name: user.name,
            initials: user.initials,
            verified: true,
            rating: user.rating || 5.0,
          },
      status: editingListing ? editingListing.status : 'available',
      createdAt: editingListing ? editingListing.createdAt : new Date().toISOString(),
    }

    setIsSaving(true)
    try {
      const result = await onSubmit(newListing)
      if (result === false) return

      // Reset form for next listing only after successful save
      setCompany('')
      setTitle('')
      setPrice('')
      setDescription('')
      setImages([])
      setRx(INITIAL_RX)
      setIntents(['sell'])
      setSaleType('with-frame')
      setLiveLocation(null)
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#171614]/55 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="List your glasses"
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-in relative flex max-h-[94vh] w-full max-w-5xl flex-col overflow-clip rounded-t-[28px] border border-[#E6E1D8] bg-[#FAF8F5] shadow-2xl supports-[height:100dvh]:max-h-[94dvh] sm:rounded-[28px]"
      >
        {/* Header */}
        <div className="flex shrink-0 items-center justify-between border-b border-[#E6E1D8] bg-white px-5 py-4 sm:px-7">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#22443A]">
              {editingListing ? 'Edit Your Listing' : 'List Your Eyewear'}
            </p>
            <h2 className="font-display text-2xl text-[#171614] sm:text-3xl">
              {editingListing
                ? 'Update your glasses listing'
                : 'Upload second-hand or fashion glasses'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close upload modal"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E2DCD1] bg-[#FAF8F5] text-[#171614] transition hover:bg-[#EFECE5] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col overflow-y-auto overflow-x-hidden overscroll-contain lg:grid lg:grid-cols-12"
        >
          {/* Left Form Column */}
          <div className="shrink-0 space-y-5 p-5 sm:p-7 lg:col-span-7">
            {/* Step 1: Category Toggle (CRITICAL REQUIREMENT) */}
            <div>
              <label className="mb-2 block text-xs font-semibold uppercase tracking-[0.1em] text-[#4F4A43]">
                1. Choose Glasses Type
              </label>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => handleCategoryChange('prescription')}
                  className={`flex items-start gap-3 rounded-2xl border p-3.5 text-left transition cursor-pointer ${
                    isRx
                      ? 'border-[#22443A] bg-[#EEF3F1] shadow-sm'
                      : 'border-[#E2DCD1] bg-white hover:border-[#C5BEB0]'
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                      isRx ? 'bg-[#22443A] text-white' : 'bg-[#F3F0EA] text-[#5C564E]'
                    }`}
                  >
                    <Eye className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-[#171614]">Prescription (Rx)</p>
                    <p className="text-[11px] leading-snug text-[#6C665E]">
                      Second-hand power glasses with SPH, CYL, Axis &amp; PD
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => handleCategoryChange('fashion')}
                  className={`flex items-start gap-3 rounded-2xl border p-3.5 text-left transition cursor-pointer ${
                    !isRx
                      ? 'border-[#A66E38] bg-[#FBF3E8] shadow-sm'
                      : 'border-[#E2DCD1] bg-white hover:border-[#C5BEB0]'
                  }`}
                >
                  <span
                    className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${
                      !isRx ? 'bg-[#A66E38] text-white' : 'bg-[#F3F0EA] text-[#5C564E]'
                    }`}
                  >
                    <Sparkles className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-[#171614]">Fashion Glasses</p>
                    <p className="text-[11px] leading-snug text-[#6C665E]">
                      No power fields — only company, price &amp; description
                    </p>
                  </div>
                </button>
              </div>
            </div>

            {/* Step 2: Listing Intent (Multi-select) */}
            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <label className="block text-xs font-semibold uppercase tracking-[0.1em] text-[#4F4A43]">
                  2. What would you like to do?
                </label>
                <span className="text-[11px] text-[#6C665E]">Select one or more</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'sell', label: 'Sell' },
                  { id: 'exchange', label: 'Exchange' },
                  { id: 'donate', label: 'Donate (Free)' },
                ].map((opt) => {
                  const selected = intents.includes(opt.id)
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => toggleIntent(opt.id)}
                      aria-pressed={selected}
                      className={`inline-flex items-center justify-center gap-1.5 rounded-full border py-2 text-xs font-semibold transition cursor-pointer ${
                        selected
                          ? opt.id === 'donate'
                            ? 'border-[#22443A] bg-[#22443A] text-white'
                            : opt.id === 'exchange'
                              ? 'border-[#A66E38] bg-[#A66E38] text-white'
                              : 'border-[#171614] bg-[#171614] text-white'
                          : 'border-[#E2DCD1] bg-white text-[#56514A] hover:border-[#171614]/40'
                      }`}
                    >
                      {selected && <Check className="h-3.5 w-3.5" />}
                      {opt.label}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Step 3: Core Details — Company, Price, Description */}
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#4F4A43]">
                  Company / Brand <span className="text-[#8C3B3B]">*</span>
                </label>
                <input
                  type="text"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder={isRx ? 'e.g. Ray-Ban, Lenskart, Titan' : 'e.g. Carrera, Vogue, Fastrack'}
                  required
                  className="h-11 w-full rounded-xl border border-[#DDD6C9] bg-white px-3.5 text-sm text-[#171614] focus:border-[#22443A] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#4F4A43]">
                  {isDonate
                    ? 'Price'
                    : primaryIntent === 'exchange'
                      ? 'Estimated Value (₹)'
                      : 'Price (₹)'}{' '}
                  {!isDonate && <span className="text-[#8C3B3B]">*</span>}
                </label>
                <input
                  type="number"
                  min="0"
                  step="50"
                  value={isDonate ? '0' : price}
                  disabled={isDonate}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder={isDonate ? 'Free Donation' : 'e.g. 2200'}
                  required={!isDonate}
                  className="h-11 w-full rounded-xl border border-[#DDD6C9] bg-white px-3.5 text-sm text-[#171614] focus:border-[#22443A] focus:outline-none disabled:bg-[#EEF3F1] disabled:font-medium disabled:text-[#22443A]"
                />
              </div>
            </div>

            {/* DYNAMIC PRESCRIPTION FIELDS: ONLY rendered when category === 'prescription' */}
            {isRx ? (
              <div className="rounded-2xl border border-[#CFE0D9] bg-[#F4F8F6] p-4">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Eye className="h-4 w-4 text-[#22443A]" />
                    <span className="text-xs font-semibold uppercase tracking-[0.1em] text-[#22443A]">
                      Optical Prescription Values
                    </span>
                  </div>
                  <span className="text-[11px] text-[#567066]">Exact values from your slip</span>
                </div>

                {/* With Frame or Only Lens option */}
                <div className="mb-4">
                  <label className="mb-1.5 block text-[11px] font-medium text-[#3C3833]">
                    What are you listing?
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { id: 'with-frame', label: 'With Frame' },
                      { id: 'only-lens', label: 'Only Lens' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setSaleType(opt.id)}
                        aria-pressed={saleType === opt.id}
                        className={`rounded-lg border py-2 text-xs font-semibold transition cursor-pointer ${
                          saleType === opt.id
                            ? 'border-[#22443A] bg-[#22443A] text-white'
                            : 'border-[#CEDAD4] bg-white text-[#3C3833] hover:border-[#22443A]/50'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-[#3C3833]">
                      Right Eye SPH
                    </label>
                    <input
                      type="number"
                      step="0.25"
                      min="-20"
                      max="20"
                      value={rx.rightSph}
                      onChange={(e) => setRx({ ...rx, rightSph: e.target.value })}
                      className="h-10 w-full rounded-lg border border-[#CEDAD4] bg-white px-3 font-mono text-sm text-[#171614] focus:border-[#22443A] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-[#3C3833]">
                      Left Eye SPH
                    </label>
                    <input
                      type="number"
                      step="0.25"
                      min="-20"
                      max="20"
                      value={rx.leftSph}
                      onChange={(e) => setRx({ ...rx, leftSph: e.target.value })}
                      className="h-10 w-full rounded-lg border border-[#CEDAD4] bg-white px-3 font-mono text-sm text-[#171614] focus:border-[#22443A] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-[#3C3833]">
                      PD (mm)
                    </label>
                    <input
                      type="number"
                      step="0.5"
                      min="40"
                      max="85"
                      value={rx.pd}
                      onChange={(e) => setRx({ ...rx, pd: e.target.value })}
                      className="h-10 w-full rounded-lg border border-[#CEDAD4] bg-white px-3 font-mono text-sm text-[#171614] focus:border-[#22443A] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-[#3C3833]">
                      Right Eye CYL
                    </label>
                    <input
                      type="number"
                      step="0.25"
                      min="-10"
                      max="10"
                      value={rx.rightCyl}
                      onChange={(e) => setRx({ ...rx, rightCyl: e.target.value })}
                      className="h-10 w-full rounded-lg border border-[#CEDAD4] bg-white px-3 font-mono text-sm text-[#171614] focus:border-[#22443A] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-medium text-[#3C3833]">
                      Left Eye CYL
                    </label>
                    <input
                      type="number"
                      step="0.25"
                      min="-10"
                      max="10"
                      value={rx.leftCyl}
                      onChange={(e) => setRx({ ...rx, leftCyl: e.target.value })}
                      className="h-10 w-full rounded-lg border border-[#CEDAD4] bg-white px-3 font-mono text-sm text-[#171614] focus:border-[#22443A] focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-[#3C3833]">
                        Axis R (°)
                      </label>
                      <input
                        type="number"
                        step="1"
                        min="0"
                        max="180"
                        value={rx.rightAxis}
                        onChange={(e) => setRx({ ...rx, rightAxis: e.target.value })}
                        className="h-10 w-full rounded-lg border border-[#CEDAD4] bg-white px-2 font-mono text-sm text-[#171614] focus:border-[#22443A] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-medium text-[#3C3833]">
                        Axis L (°)
                      </label>
                      <input
                        type="number"
                        step="1"
                        min="0"
                        max="180"
                        value={rx.leftAxis}
                        onChange={(e) => setRx({ ...rx, leftAxis: e.target.value })}
                        className="h-10 w-full rounded-lg border border-[#CEDAD4] bg-white px-2 font-mono text-sm text-[#171614] focus:border-[#22443A] focus:outline-none"
                      />
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2.5 rounded-2xl border border-[#EADBC8] bg-[#FBF6EE] px-4 py-3 text-xs text-[#7D4F20]">
                <Sparkles className="h-4 w-4 shrink-0" />
                <span>
                  Fashion glasses mode: optical power fields (SPH, CYL, Axis, PD) are hidden. Just
                  share your company, price, and description.
                </span>
              </div>
            )}

            {/* Description */}
            <div>
              <label className="mb-1 block text-xs font-medium text-[#4F4A43]">
                Description <span className="text-[#8C3B3B]">*</span>
              </label>
              <textarea
                rows="3"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={
                  isRx
                    ? 'Mention lens coating (anti-glare, blue-cut), age, case included, scratches if any…'
                    : 'Describe frame color, UV protection, fit, original case or pouch…'
                }
                required
                className="w-full resize-none rounded-xl border border-[#DDD6C9] bg-white px-3.5 py-2.5 text-sm text-[#171614] focus:border-[#22443A] focus:outline-none"
              />
            </div>

            {/* Optional Extra Details */}
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[#4F4A43]">
                  Title <span className="text-[#8C857B]">(optional)</span>
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Matte Gold Aviator"
                  className="h-10 w-full rounded-xl border border-[#DDD6C9] bg-white px-3 text-sm text-[#171614] focus:border-[#22443A] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#4F4A43]">Condition</label>
                <select
                  value={condition}
                  onChange={(e) => setCondition(e.target.value)}
                  className="h-10 w-full rounded-xl border border-[#DDD6C9] bg-white px-3 text-sm text-[#171614] focus:border-[#22443A] focus:outline-none cursor-pointer"
                >
                  {CONDITIONS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-[#4F4A43]">
                  Pickup Location <span className="text-[#8C3B3B]">*</span>
                </label>
                <button
                  type="button"
                  onClick={handleFetchLiveLocation}
                  disabled={isLocating}
                  className={`flex h-10 w-full items-center justify-center gap-1.5 rounded-xl border px-2.5 text-xs font-medium transition cursor-pointer disabled:opacity-60 ${
                    liveLocation
                      ? 'border-[#22443A] bg-[#EEF3F1] text-[#22443A]'
                      : !liveLocation && error.toLowerCase().includes('location')
                        ? 'border-[#8C3B3B] bg-[#FBF3F3] text-[#8C3B3B]'
                        : 'border-[#DDD6C9] bg-white text-[#171614] hover:border-[#22443A]'
                  }`}
                >
                  {isLocating ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
                      <span className="truncate">Locating…</span>
                    </>
                  ) : liveLocation ? (
                    <>
                      <Check className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{liveLocation.area}</span>
                    </>
                  ) : (
                    <>
                      <Navigation className="h-3.5 w-3.5 shrink-0 text-[#22443A]" />
                      <span className="truncate">Use Live Location</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {liveLocation && (
              <div className="space-y-1.5 rounded-xl border border-[#DCE6E1] bg-[#EEF3F1]/70 p-3">
                <div className="flex items-center justify-between gap-2">
                  <label className="flex items-center gap-1.5 text-[11px] font-semibold text-[#22443A]">
                    <MapPin className="h-3.5 w-3.5 shrink-0" />
                    <span>Complete Pickup Address (add house no. / landmark)</span>
                  </label>
                  <a
                    href={`https://www.google.com/maps?q=${liveLocation.lat},${liveLocation.lng}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-[#22443A] underline underline-offset-2 hover:text-[#171614]"
                  >
                    Map pin
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
                <input
                  type="text"
                  value={liveLocation.fullAddress || liveLocation.area || ''}
                  onChange={(e) =>
                    setLiveLocation((prev) => ({ ...prev, fullAddress: e.target.value }))
                  }
                  placeholder="House no., street/gali, colony, landmark, city, pincode"
                  className="h-9 w-full rounded-lg border border-[#C6DDD3] bg-white px-3 text-xs text-[#171614] focus:border-[#22443A] focus:outline-none"
                />
                <p className="text-[10px] text-[#567066]">
                  Auto-filled from GPS ({liveLocation.lat.toFixed(5)}, {liveLocation.lng.toFixed(5)}). Edit to add exact house/colony/landmark missing from free map data.
                </p>
              </div>
            )}

            {error && (
              <p className="rounded-xl bg-[#FBF1F1] px-3.5 py-2.5 text-xs font-medium text-[#8C3B3B]">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={isSaving || isProcessingImages}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#22443A] text-sm font-medium text-[#FAF8F5] shadow-sm transition hover:bg-[#18322B] disabled:opacity-60 cursor-pointer"
            >
              {isSaving || isProcessingImages ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Check className="h-4 w-4" />
              )}
              {isProcessingImages
                ? 'Preparing Photos…'
                : isSaving
                  ? editingListing
                    ? 'Saving Changes…'
                    : 'Uploading & Publishing…'
                  : editingListing
                    ? 'Save Changes'
                    : `Publish ${isRx ? 'Prescription' : 'Fashion'} Listing`}
            </button>
          </div>

          {/* Right Live Preview & Photo Column */}
          <div className="shrink-0 border-t border-[#E6E1D8] bg-[#F3F0EA] p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:p-7 lg:col-span-5 lg:border-l lg:border-t-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6C665E]">
              Live Listing Preview
            </p>

            {/* Preview Card */}
            <div className="mt-3 overflow-hidden rounded-[22px] border border-[#E2DCD1] bg-white shadow-sm">
              <div className="relative">
                <EyewearArt
                  frameStyle={frameStyle}
                  imageUrl={images[0] || null}
                  alt="Preview eyewear"
                  className="aspect-[16/10] w-full"
                />
                {images.length > 1 && (
                  <span className="absolute bottom-3 right-3 rounded-full bg-[#171614]/80 px-2.5 py-1 font-mono text-[10px] font-medium text-white backdrop-blur-sm">
                    {images.length}/{MAX_IMAGES} photos
                  </span>
                )}
                <span className="absolute left-3 top-3 rounded-full bg-white/92 px-2.5 py-1 text-[11px] font-medium text-[#171614]">
                  {intentBadgeText}
                </span>
                <span className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-white/92 px-2.5 py-1 text-[11px] font-medium text-[#2F2C27]">
                  <MapPin className="h-3 w-3 text-[#22443A]" />
                  {liveLocation ? liveLocation.area : 'Live location required'}
                </span>
              </div>
              <div className="p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6C665E]">
                  {company || 'Brand Name'} · {condition}
                  {isRx && ` · ${saleType === 'only-lens' ? 'Only Lens' : 'With Frame'}`}
                </p>
                <p className="mt-1 text-sm font-semibold text-[#171614]">
                  {title || FRAME_STYLES.find((f) => f.id === frameStyle)?.label || 'Your Glasses'}
                </p>

                {isRx ? (
                  <div className="mt-2.5 grid grid-cols-3 gap-1.5 rounded-xl bg-[#FAF8F5] px-2.5 py-2 font-mono text-[11px]">
                    <div>
                      <span className="block text-[9px] text-[#8C857B]">R SPH</span>
                      {formatDiopter(rx.rightSph)}
                    </div>
                    <div className="border-l border-[#E6E1D8] pl-2">
                      <span className="block text-[9px] text-[#8C857B]">L SPH</span>
                      {formatDiopter(rx.leftSph)}
                    </div>
                    <div className="border-l border-[#E6E1D8] pl-2">
                      <span className="block text-[9px] text-[#8C857B]">PD</span>
                      {rx.pd || 62} mm
                    </div>
                  </div>
                ) : (
                  <p className="mt-2 line-clamp-2 text-xs text-[#6C665E]">
                    {description || 'Your fashion eyewear description will appear here.'}
                  </p>
                )}

                <p className="mt-3 text-base font-semibold text-[#22443A]">
                  {isDonate ? 'Free' : price ? formatPrice(price, primaryIntent) : '₹ —'}
                </p>
              </div>
            </div>

            {/* Upload Real Photos (Min 1, Max 5) */}
            <div className="mt-5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#4F4A43]">
                  Upload Photos <span className="text-[#8C3B3B]">*</span>{' '}
                  <span className="font-mono text-[11px] font-medium text-[#22443A]">
                    ({images.length}/{MAX_IMAGES})
                  </span>
                </p>
                {images.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setImages([])}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[#8C3B3B] hover:underline cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" />
                    Clear all
                  </button>
                )}
              </div>

              <p className="mt-0.5 text-[11px] text-[#6C665E]">
                Min 1, max {MAX_IMAGES} photos. First photo is your cover — tap any photo to set as cover.
              </p>

              {/* Selected thumbnails */}
              {images.length > 0 && (
                <div className="mt-2.5 grid grid-cols-5 gap-2">
                  {images.map((src, idx) => (
                    <div
                      key={`${idx}-${src.slice(-24)}`}
                      className={`group relative aspect-square overflow-hidden rounded-xl border bg-white ${
                        idx === 0
                          ? 'border-[#22443A] ring-2 ring-[#22443A]/20'
                          : 'border-[#E2DCD1]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleMakeCoverPhoto(idx)}
                        title={idx === 0 ? 'Cover photo' : 'Set as cover photo'}
                        className="block h-full w-full cursor-pointer"
                      >
                        <img
                          src={src}
                          alt={`Listing photo ${idx + 1}`}
                          className="h-full w-full object-cover"
                        />
                      </button>
                      {idx === 0 && (
                        <span className="pointer-events-none absolute bottom-1 left-1 rounded-full bg-[#22443A]/90 px-1.5 py-0.5 text-[8px] font-semibold uppercase tracking-wide text-white">
                          Cover
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => handleRemovePhoto(idx)}
                        aria-label={`Remove photo ${idx + 1}`}
                        className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#171614]/80 text-white transition hover:bg-[#8C3B3B] cursor-pointer"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {images.length < MAX_IMAGES ? (
                <label
                  className={`mt-2.5 flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed py-3 text-xs font-medium text-[#171614] transition hover:border-[#22443A] hover:bg-white ${
                    images.length === 0 && error.includes('photo')
                      ? 'border-[#8C3B3B] bg-[#FBF3F3]'
                      : 'border-[#C7BFB1] bg-white/80'
                  } ${isProcessingImages ? 'pointer-events-none opacity-60' : ''}`}
                >
                  {isProcessingImages ? (
                    <Loader2 className="h-4 w-4 animate-spin text-[#22443A]" />
                  ) : (
                    <Upload className="h-4 w-4 text-[#22443A]" />
                  )}
                  <span>
                    {isProcessingImages
                      ? 'Processing photos…'
                      : images.length === 0
                        ? `Upload photos (1–${MAX_IMAGES} required)`
                        : `Add more photos (${images.length}/${MAX_IMAGES})`}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    disabled={isProcessingImages}
                    onChange={(e) => {
                      handlePhotoUpload(e)
                      e.target.value = ''
                    }}
                    className="hidden"
                  />
                </label>
              ) : (
                <p className="mt-2.5 rounded-xl border border-[#C6DDD3] bg-[#EEF3F1] py-2.5 text-center text-xs font-medium text-[#22443A]">
                  Maximum {MAX_IMAGES} photos added. Remove one to replace it.
                </p>
              )}

              {images.length === 0 && (
                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {availableStyles.map((style) => (
                    <button
                      key={style.id}
                      type="button"
                      onClick={() => setFrameStyle(style.id)}
                      className={`overflow-hidden rounded-xl border bg-white p-1 text-left transition cursor-pointer ${
                        frameStyle === style.id
                          ? 'border-[#22443A] ring-2 ring-[#22443A]/20'
                          : 'border-[#E2DCD1] hover:border-[#BDB4A4]'
                      }`}
                    >
                      <EyewearArt
                        frameStyle={style.id}
                        alt={style.label}
                        className="aspect-[16/9] w-full rounded-lg"
                      />
                      <span className="mt-1 block truncate px-1 text-[10px] font-medium text-[#4F4A43]">
                        {style.label}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}
