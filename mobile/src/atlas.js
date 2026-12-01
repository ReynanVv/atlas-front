import { createApiClient, DEFAULT_API_URL } from '../../src/lib/api-client.js'

export const LOCAL_API_URL = 'http://10.0.2.2:3000/atlas-api'
const rawInvite = /^[0-9a-f]{64}$/i
const webInvite = /^https:\/\/atlas-front-kl8a\.onrender\.com\/\?invite=([0-9a-f]{64})$/i
const appInvite = /^atlas:\/\/convite\/?\?invite=([0-9a-f]{64})$/i

export function inviteCode(value) {
  if (typeof value !== 'string') return ''
  const input = value.trim()
  if (rawInvite.test(input)) return input.toLowerCase()
  return (input.match(webInvite)?.[1] || input.match(appInvite)?.[1] || '').toLowerCase()
}

export function nativeInviteLink(url) {
  const code = inviteCode(url)
  return code ? `atlas://convite?invite=${code}` : ''
}

export function createAtlasApi(baseUrl = DEFAULT_API_URL, fetchRequest = fetch) {
  if (baseUrl !== LOCAL_API_URL && new URL(baseUrl).protocol !== 'https:') {
    throw new Error('A API do Atlas precisa usar HTTPS.')
  }

  const request = createApiClient(baseUrl, async (url, options) => {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 75000)
    try {
      return await fetchRequest(url, { ...options, signal: controller.signal })
    } catch (error) {
      throw new Error(error.name === 'AbortError'
        ? 'A solicitação demorou demais. Tente novamente.'
        : 'Sem conexão com o Atlas. Verifique sua internet.')
    } finally {
      clearTimeout(timeout)
    }
  })
  const post = (path, body, token) => request(path, { token, method: 'POST', body })
  const put = (path, body, token) => request(path, { token, method: 'PUT', body })

  return {
    login: (body) => post('/auth/login', body),
    register: (body) => post('/auth/register', body),
    logout: (token) => post('/auth/logout', undefined, token),
    me: (token) => request('/me', { token }),
    switchRole: (token, profile) => put('/profiles/active', { profile }, token),
    createInvite: (token) => post('/invitations', undefined, token),
    invitations: (token) => request('/invitations', { token }),
    resolveInvite: (code) => request(`/invitations/resolve/${encodeURIComponent(code)}`),
    acceptInvite: (token, code) => post('/invitations/accept-token', { token: code }, token),
    students: (token) => request('/trainer/students', { token }),
    availability: (token) => request('/availability', { token }),
    saveAvailability: (token, days) => put('/availability', { days }, token),
    workouts: (token) => request('/workouts', { token }),
    createWorkout: (token, body) => post('/workouts', body, token),
    startWorkout: (token, id, prescriptionId) => post(`/workouts/${id}/start`, { prescriptionId }, token),
    session: (token, id) => request(`/sessions/${id}`, { token }),
    saveSet: (token, sessionId, exerciseId, setNumber, body) =>
      put(`/sessions/${sessionId}/exercises/${exerciseId}/sets/${setNumber}`, body, token),
    finishWorkout: (token, id) => post(`/sessions/${id}/complete`, {}, token),
  }
}

export const atlas = createAtlasApi(process.env.EXPO_PUBLIC_ATLAS_API_URL || undefined)
