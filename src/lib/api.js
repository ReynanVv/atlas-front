import { createApiClient, DEFAULT_API_URL } from './api-client.js'

let apiUrl = DEFAULT_API_URL
let googleClientId = ''
let platform

export function configureBrowserApi(url) {
  apiUrl = String(url || DEFAULT_API_URL).replace(/\/$/, '')
}

export function configureGoogleClientId(id) {
  googleClientId = String(id || '').trim()
}

export function getGoogleClientId() {
  return googleClientId
}

export function configureAtlasPlatform(adapter) {
  platform = adapter
}

export function isNativePlatform() {
  return Boolean(platform)
}

function request(path, options, mode) {
  return platform ? platform.request(path, options, mode) : fetch(apiUrl + path, options)
}

const SESSION_STORAGE_KEY = 'atlas.auth.token'

export function parseStoredSession(value) {
  if (!value || typeof value !== 'string') return null
  if (!value.startsWith('{')) return { token: value }
  try {
    const parsed = JSON.parse(value)
    return parsed && typeof parsed.token === 'string' && parsed.token ? parsed : null
  } catch {
    return null
  }
}

export function serializeSession(token, user) {
  if (!token) return ''
  if (!user) return JSON.stringify({ token })
  return JSON.stringify({
    token,
    user: {
      id: user.id,
      role: user.role,
      name: user.name,
      email: user.email,
      trainerPublic: user.trainerPublic,
      ...(Array.isArray(user.profiles) ? { profiles: user.profiles } : {}),
    },
  })
}

export async function readStoredSession() {
  try {
    const value = platform ? await platform.readSession() : localStorage.getItem(SESSION_STORAGE_KEY)
    return parseStoredSession(value)
  } catch {
    return null
  }
}

export async function storeSession(token, user) {
  try {
    const value = serializeSession(token, user)
    if (platform) return await platform.writeSession(value)
    if (value) localStorage.setItem(SESSION_STORAGE_KEY, value)
    else localStorage.removeItem(SESSION_STORAGE_KEY)
  } catch {}
}

export const apiRequest = createApiClient('', request)

export async function apiBlob(path, token) {
  const response = await request(path, { headers: { Authorization: `Bearer ${token}` } }, 'blob')
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}))
    throw new Error(payload?.error || 'Não foi possível carregar o arquivo.')
  }
  return response.blob()
}

export function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(new Error('Não foi possível ler o arquivo.'))
    reader.readAsDataURL(file)
  })
}
