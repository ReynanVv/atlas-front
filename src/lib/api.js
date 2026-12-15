const DEFAULT_API_URL = 'https://atlas-api-vkr4.onrender.com/atlas-api'

export const API_URL = String(import.meta.env?.VITE_API_URL || DEFAULT_API_URL).replace(/\/$/, '')
const COOKIE_MODE=import.meta.env?.VITE_ATLAS_COOKIE_AUTH==='true'
const COOKIE_MARKER='cookie-session'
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

export function readStoredSession() {
  try {
    localStorage.removeItem(SESSION_STORAGE_KEY)
    const stored=parseStoredSession(sessionStorage.getItem(SESSION_STORAGE_KEY))
    if(COOKIE_MODE&&stored?.token!==COOKIE_MARKER){sessionStorage.removeItem(SESSION_STORAGE_KEY);return {token:COOKIE_MARKER}}
    return stored
  } catch {
    return null
  }
}

export function storeSession(token, user) {
  try {
    const value = serializeSession(token, user)
    if (value) sessionStorage.setItem(SESSION_STORAGE_KEY, value)
    else sessionStorage.removeItem(SESSION_STORAGE_KEY)
    localStorage.removeItem(SESSION_STORAGE_KEY)
  } catch {}
}

async function requestOne(path, { token, method = 'GET', body } = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    method,
    ...(COOKIE_MODE?{credentials:'include'}:{}),
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token && token!==COOKIE_MARKER ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  })
  const payload = response.status === 204 ? null : await response.json().catch(() => ({}))
  if (!response.ok) {
    const error = new Error(payload?.error || 'Não foi possível concluir a ação.')
    error.status = response.status
    throw error
  }
  return {payload,nextOffset:response.headers?.get('X-Atlas-Next-Offset')}
}

export async function apiRequest(path, options={}) {
  const first=await requestOne(path,options)
  if(!first.nextOffset || !Array.isArray(first.payload) || !['/workouts','/templates','/exercises'].includes(path.split('?')[0]))return first.payload
  const result=[...first.payload]
  let offset=Number(first.nextOffset)
  for(let page=1;Number.isInteger(offset)&&offset>0&&page<100;page++){
    const [base,query]=path.split('?');const params=new URLSearchParams(query);params.set('offset',String(offset))
    const next=await requestOne(base+'?'+params.toString(),options)
    if(!Array.isArray(next.payload))throw new Error('Resposta de paginação inválida.')
    result.push(...next.payload)
    if(!next.nextOffset)return result
    const following=Number(next.nextOffset)
    if(following<=offset)throw new Error('Resposta de paginação inválida.')
    offset=following
  }
  throw new Error('A listagem excedeu o limite. Refine a consulta.')
}

export async function apiBlob(path, token) {
  const response = await fetch(`${API_URL}${path}`, { ...(COOKIE_MODE?{credentials:'include'}:{}), headers: token&&token!==COOKIE_MARKER?{Authorization:`Bearer ${token}`}:{} })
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

