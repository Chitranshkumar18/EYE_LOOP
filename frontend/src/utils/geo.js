/**
 * Calculate great-circle distance between two coordinates in kilometers using the Haversine formula.
 */
export function calculateDistanceKm(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180
  const R = 6371 // Earth radius in km
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return Math.round(R * c * 10) / 10
}

/**
 * Compute bearing angle in degrees (0 = North, 90 = East) for radar visualization.
 */
export function calculateBearing(lat1, lng1, lat2, lng2) {
  const toRad = (deg) => (deg * Math.PI) / 180
  const toDeg = (rad) => (rad * 180) / Math.PI
  const dLng = toRad(lng2 - lng1)
  const y = Math.sin(dLng) * Math.cos(toRad(lat2))
  const x =
    Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
    Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(dLng)
  return (toDeg(Math.atan2(y, x)) + 360) % 360
}

export function formatDistance(km) {
  if (km == null || Number.isNaN(km)) return 'Nearby'
  if (km < 1) return `${Math.max(100, Math.round(km * 1000))} m`
  return `${km.toFixed(1)} km`
}

export function formatPrice(price, intent) {
  if (intent === 'donate' || Number(price) === 0) return 'Free'
  return `₹${Number(price).toLocaleString('en-IN')}`
}

export function formatDiopter(val) {
  const n = Number(val)
  if (Number.isNaN(n)) return '0.00'
  if (n > 0) return `+${n.toFixed(2)}`
  return n.toFixed(2)
}
