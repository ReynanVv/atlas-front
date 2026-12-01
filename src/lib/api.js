import { createApiClient, DEFAULT_API_URL } from './api-client.js'

let apiUrl = DEFAULT_API_URL
let platform

export function configureBrowserApi(url) {
  apiUrl = String(url || DEFAULT_API_URL).replace(/\/$/, '')
}

export function configureAtlasPlatform(adapter) {
  platform = adapter
}

function request(path, options, mode) {
  return platform ? platform.request(path, options, mode) : fetch(apiUrl + path, options)
}

const SESSION_STORAGE_KEY = 'atlas.auth.token'

export async function readStoredToken() {
  try {
    if (platform) return await platform.readSession() || ''
    return localStorage.getItem(SESSION_STORAGE_KEY) || ''
  } catch { return '' }
}

export async function storeToken(token) {
  try {
    if (platform) return await platform.writeSession(token)
    if (token) localStorage.setItem(SESSION_STORAGE_KEY, token)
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
