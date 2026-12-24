const RAW_API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim()
const API_BASE_URL = RAW_API_BASE_URL.replace(/\/+$/, '')

function getInitials(fullName) {
  if (!fullName || typeof fullName !== 'string') return 'U'
  return fullName
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .slice(0, 2)
    .join('')
    .toUpperCase() || 'U'
}

export function mapBackendUser(rawUser) {
  if (!rawUser || typeof rawUser !== 'object') return null

  const id = rawUser._id || rawUser.id
  const email = (rawUser.Email || rawUser.email || '').trim()
  if (!id || !email) return null

  const name =
    (rawUser.FullName || rawUser.fullName || rawUser.fullname || rawUser.name || '')
      .trim() || email.split('@')[0]

  return {
    id: String(id),
    name,
    email,
    phone: rawUser.phone || rawUser.Phone || '',
    initials: getInitials(name),
    avatarUrl: rawUser.avatar || rawUser.profileImage || rawUser.avatarUrl || '',
    authProvider: rawUser.googleId ? 'google' : rawUser.authProvider || 'local',
    verified: Boolean(rawUser.isEmailVerified ?? rawUser.verified ?? false),
    rating: typeof rawUser.rating === 'number' ? rawUser.rating : 5.0,
  }
}

async function apiRequest(path, { method = 'GET', body, headers = {} } = {}) {
  if (!API_BASE_URL) {
    throw new Error(
      'API base URL is not configured. Please set VITE_API_BASE_URL in frontend/.env.'
    )
  }

  const requestHeaders = { ...headers }
  const options = {
    method,
    credentials: 'include',
    headers: requestHeaders,
  }

  if (body !== undefined) {
    requestHeaders['Content-Type'] = 'application/json'
    options.body = JSON.stringify(body)
  }

  let response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, options)
  } catch {
    const networkError = new Error(
      'Unable to reach the server. Please check your connection and try again.'
    )
    networkError.status = 0
    throw networkError
  }

  let payload = null
  const contentType = response.headers.get('content-type') || ''
  if (contentType.includes('application/json')) {
    try {
      payload = await response.json()
    } catch {
      payload = null
    }
  }

  if (!response.ok) {
    const error = new Error(
      payload?.message || `Request failed with status ${response.status}`
    )
    error.status = response.status
    error.errors = payload?.errors || []
    throw error
  }

  return payload
}

export function registerUserApi({ fullname, email, password, phone }) {
  const body = { fullname, email, password }
  if (phone) body.phone = phone

  return apiRequest('/auth/register', {
    method: 'POST',
    body,
  })
}

export function loginUserApi({ email, password }) {
  return apiRequest('/auth/login', {
    method: 'POST',
    body: { email, password },
  })
}

export function googleAuthApi(credential) {
  return apiRequest('/auth/google', {
    method: 'POST',
    body: { credential },
  })
}

export function getCurrentUserApi() {
  return apiRequest('/auth/me', {
    method: 'GET',
  })
}

export function logoutUserApi() {
  return apiRequest('/auth/logout', {
    method: 'POST',
  })
}
