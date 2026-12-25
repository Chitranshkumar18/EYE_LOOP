import { formatPrice } from './geo'

export function getListingShareUrl(itemId) {
  if (!itemId || typeof window === 'undefined') return ''
  return `${window.location.origin}/?listing=${encodeURIComponent(String(itemId))}`
}

export function getListingShareTitle(item) {
  if (!item) return 'EYE LOOP'
  const label = [item.company, item.title].filter(Boolean).join(' · ')
  return label ? `${label} — EYE LOOP` : 'Eyewear on EYE LOOP'
}

export function getListingShareText(item) {
  if (!item) return 'Check out this eyewear on EYE LOOP.'
  const name = [item.company, item.title].filter(Boolean).join(' ')
  const price = formatPrice(item.price, item.intent)
  const area = item.location?.area ? ` · ${item.location.area}` : ''
  return `Check out ${name} (${price}${area}) on EYE LOOP:`
}

export function extractSharedListingIdFromUrl(urlString) {
  if (!urlString || typeof window === 'undefined') return null
  try {
    const parsed = new URL(urlString, window.location.origin)
    if (parsed.origin !== window.location.origin) return null
    const id = parsed.searchParams.get('listing')
    return id ? String(id).trim() : null
  } catch {
    return null
  }
}

export async function copyTextToClipboard(text) {
  if (!text) return false

  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // Fallback below for restricted / older browsers
  }

  try {
    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.setAttribute('readonly', '')
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    textarea.style.pointerEvents = 'none'
    document.body.appendChild(textarea)
    textarea.select()
    const copied = document.execCommand('copy')
    document.body.removeChild(textarea)
    return copied
  } catch {
    return false
  }
}

export async function openNativeShare(item) {
  if (!item || typeof navigator === 'undefined' || typeof navigator.share !== 'function') {
    return { status: 'unsupported' }
  }

  const url = getListingShareUrl(item.id)
  const title = getListingShareTitle(item)
  const text = getListingShareText(item)

  try {
    await navigator.share({ title, text, url })
    return { status: 'shared' }
  } catch (error) {
    if (error?.name === 'AbortError') {
      return { status: 'cancelled' }
    }
    return { status: 'error', error }
  }
}
