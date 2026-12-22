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

/**
 * Resolve latitude/longitude to a concise area name and full street-level address.
 * Uses OpenStreetMap Nominatim (zoom=18) with BigDataCloud client fallback (no API key needed).
 */
export async function reverseGeocode(lat, lng) {
  const dedupeJoin = (parts) => {
    const seen = new Set()
    const out = []
    for (const raw of parts) {
      const val = typeof raw === 'string' ? raw.trim() : ''
      if (!val) continue
      const key = val.toLowerCase()
      if (seen.has(key)) continue
      seen.add(key)
      out.push(val)
    }
    return out.join(', ')
  }

  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`,
      { headers: { Accept: 'application/json' } }
    )
    if (res.ok) {
      const data = await res.json()
      const addr = data?.address || {}
      const local =
        addr.suburb ||
        addr.neighbourhood ||
        addr.quarter ||
        addr.residential ||
        addr.village ||
        addr.town ||
        addr.city_district ||
        addr.road ||
        addr.city ||
        ''
      const city =
        addr.city || addr.town || addr.state_district || addr.county || addr.state || ''
      const assembled = dedupeJoin([
        addr.amenity || addr.building || addr.house_name,
        [addr.house_number, addr.road].filter(Boolean).join(' '),
        addr.neighbourhood || addr.quarter || addr.residential,
        addr.suburb || addr.city_district || addr.village,
        addr.city || addr.town,
        addr.state_district && addr.state_district !== addr.city ? addr.state_district : '',
        addr.state,
        addr.postcode,
        addr.country,
      ])
      const fullAddress =
        data?.display_name || assembled || dedupeJoin([local, city])
      if (local && city && local.toLowerCase() !== city.toLowerCase()) {
        return { area: `${local}, ${city}`, city, fullAddress }
      }
      if (local || city) {
        return { area: local || city, city: city || local, fullAddress }
      }
      if (fullAddress) {
        return { area: fullAddress.split(',')[0].trim(), city: city || 'Near You', fullAddress }
      }
    }
  } catch {
    // Fall through to secondary reverse geocoder
  }

  try {
    const res = await fetch(`https://photon.komoot.io/reverse?lat=${lat}&lon=${lng}`)
    if (res.ok) {
      const data = await res.json()
      const p = data?.features?.[0]?.properties || {}
      const fullAddress = dedupeJoin([
        [p.housenumber, p.street || p.name].filter(Boolean).join(' '),
        p.district || p.locality,
        p.city || p.county,
        p.state,
        p.postcode,
        p.country,
      ])
      const local = p.district || p.locality || p.street || p.name || p.city || ''
      const city = p.city || p.county || p.state || ''
      if (fullAddress) {
        return {
          area: local && city && local.toLowerCase() !== city.toLowerCase() ? `${local}, ${city}` : local || city,
          city: city || local,
          fullAddress,
        }
      }
    }
  } catch {
    // Fall through to tertiary reverse geocoder
  }

  try {
    const res = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`
    )
    if (res.ok) {
      const data = await res.json()
      const adminNames = (data?.localityInfo?.administrative || [])
        .map((a) => a?.name)
        .filter(Boolean)
      const local = data?.locality || data?.city || ''
      const city = data?.city || data?.principalSubdivision || ''
      const fullAddress = dedupeJoin([
        data?.locality,
        ...adminNames.reverse(),
        data?.postcode,
        data?.countryName,
      ])
      if (local && city && local.toLowerCase() !== city.toLowerCase()) {
        return { area: `${local}, ${city}`, city, fullAddress: fullAddress || `${local}, ${city}` }
      }
      if (local || city) {
        return { area: local || city, city: city || local, fullAddress: fullAddress || local || city }
      }
    }
  } catch {
    // Ignore offline fallback
  }

  return { area: 'Current Location', city: 'Near You', fullAddress: 'Current Location' }
}
