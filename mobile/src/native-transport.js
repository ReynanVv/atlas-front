import { fromByteArray } from 'base64-js'
import { DEFAULT_API_URL } from '../../src/lib/api-client.js'
import { LOCAL_API_URL } from './atlas.js'

const apiUrl = (process.env.EXPO_PUBLIC_ATLAS_API_URL || DEFAULT_API_URL).replace(/\/$/, '')

export async function requestAtlas(path, options, mode) {
  if (apiUrl !== LOCAL_API_URL && !apiUrl.startsWith('https://')) {
    throw new Error('A API do Atlas deve usar HTTPS.')
  }
  if (!path.startsWith('/') || path.startsWith('//')) {
    throw new Error('Rota inválida da API do Atlas.')
  }

  // Use the Android transport for requests originating from the embedded DOM.
  const response = await fetch(apiUrl + path, options)
  const body = mode === 'blob' && response.ok
    ? fromByteArray(new Uint8Array(await response.arrayBuffer()))
    : await response.text()
  return {
    ok: response.ok,
    status: response.status,
    contentType: response.headers.get('content-type'),
    body,
  }
}
