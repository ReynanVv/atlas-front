import assert from 'node:assert/strict'
import test from 'node:test'
import { DEFAULT_API_URL } from '../../src/lib/api-client.js'
import { requestAtlas } from '../src/native-transport.js'

test('Android transport keeps backend errors and bearer authentication', async (t) => {
  const options = { method: 'GET', headers: { Authorization: 'Bearer test-token' } }
  t.mock.method(globalThis, 'fetch', async (url, received) => {
    assert.equal(url, DEFAULT_API_URL + '/me')
    assert.deepEqual(received, options)
    return Response.json({ error: 'Sessão inválida' }, { status: 401 })
  })

  const result = await requestAtlas('/me', options)
  assert.equal(result.status, 401)
  assert.equal(result.ok, false)
  assert.deepEqual(JSON.parse(result.body), { error: 'Sessão inválida' })
  await assert.rejects(requestAtlas('//other.test', options), /Rota inválida/)
})

test('Android transport transfers binary media across the DOM bridge', async (t) => {
  const media = Buffer.alloc(25000, 0xbe)
  t.mock.method(globalThis, 'fetch', async () =>
    new Response(media, { headers: { 'Content-Type': 'video/mp4' } }))

  const result = await requestAtlas('/exercises/test/video', {}, 'blob')
  assert.equal(result.contentType, 'video/mp4')
  assert.deepEqual(Buffer.from(result.body, 'base64'), media)
})
