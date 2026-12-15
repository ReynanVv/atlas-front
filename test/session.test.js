import test from 'node:test'
import assert from 'node:assert/strict'
import { apiRequest, parseStoredSession, serializeSession } from '../src/lib/api.js'

test('parseStoredSession supports legacy raw token strings', () => {
  assert.deepEqual(parseStoredSession('legacy-token-123'), { token: 'legacy-token-123' })
})

test('parseStoredSession parses serialized session payload', () => {
  const raw = serializeSession('tok-1', {
    id: 'u-1',
    role: 'trainer',
    name: 'Coach',
    email: 'coach@atlas.app',
    trainerPublic: true,
    profiles: ['trainer', 'student'],
    avatarUrl: 'data:image/png;base64,HUGE',
  })
  const parsed = parseStoredSession(raw)
  assert.deepEqual(parsed, {
    token: 'tok-1',
    user: {
      id: 'u-1',
      role: 'trainer',
      name: 'Coach',
      email: 'coach@atlas.app',
      trainerPublic: true,
      profiles: ['trainer', 'student'],
    },
  })
})

test('parseStoredSession returns null for empty or invalid JSON values', () => {
  assert.equal(parseStoredSession(''), null)
  assert.equal(parseStoredSession(null), null)
  assert.equal(parseStoredSession('{broken'), null)
  assert.equal(parseStoredSession(JSON.stringify({ user: { id: 'u-1' } })), null)
})

test('serializeSession clears session when token is empty', () => {
  assert.equal(serializeSession(''), '')
  assert.equal(serializeSession('', { id: 'u-1' }), '')
})

test('apiRequest attaches HTTP status to thrown errors', async () => {
  const originalFetch = globalThis.fetch
  globalThis.fetch = async () => ({
    ok: false,
    status: 401,
    json: async () => ({ error: 'Sessão expirada.' }),
  })
  try {
    await assert.rejects(
      () => apiRequest('/me', { token: 'expired' }),
      (error) => error.message === 'Sessão expirada.' && error.status === 401
    )
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('apiRequest follows bounded pagination for existing list consumers',async()=>{
  const original=globalThis.fetch
  const urls=[]
  globalThis.fetch=async url=>{
    urls.push(url)
    return {ok:true,status:200,headers:{get:()=>urls.length===1?'25':null},json:async()=>[{id:urls.length}]}
  }
  try{
    assert.deepEqual(await apiRequest('/workouts',{token:'x'}),[{id:1},{id:2}])
    assert.match(urls[1],/offset=25/)
  }finally{globalThis.fetch=original}
})
