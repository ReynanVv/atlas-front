import { createApiClient, DEFAULT_API_URL } from './api-client.js'

export const API_URL = String(import.meta.env?.VITE_API_URL || DEFAULT_API_URL).replace(/\/$/, '')
const SESSION_STORAGE_KEY = 'atlas.auth.token'

export function readStoredToken() {
  try { return localStorage.getItem(SESSION_STORAGE_KEY) || '' } catch { return '' }
}

export function storeToken(token) {
  try {
    if (token) localStorage.setItem(SESSION_STORAGE_KEY, token)
    else localStorage.removeItem(SESSION_STORAGE_KEY)
  } catch {}
}

export const apiRequest = createApiClient(API_URL)

export async function apiBlob(path, token) {
  const response = await fetch(`${API_URL}${path}`, { headers: { Authorization: `Bearer ${token}` } })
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
