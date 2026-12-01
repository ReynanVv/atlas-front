export const DEFAULT_API_URL = 'https://atlas-api-vkr4.onrender.com/atlas-api'

export function createApiClient(baseUrl, fetchRequest = fetch) {
  const base = String(baseUrl).replace(/\/$/, '')

  return async function apiRequest(path, { token, method = 'GET', body } = {}) {
    const response = await fetchRequest(`${base}${path}`, {
      method,
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    })
    const payload = response.status === 204 ? null : await response.json().catch(() => ({}))
    if (!response.ok) {
      const error = new Error(payload?.error || 'Não foi possível concluir a ação.')
      error.status = response.status
      throw error
    }
    return payload
  }
}
