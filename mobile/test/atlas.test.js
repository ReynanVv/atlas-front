import assert from 'node:assert/strict'
import test from 'node:test'
import { createAtlasApi, inviteCode, nativeInviteLink } from '../src/atlas.js'
import { newPrescription, workoutPayload } from '../src/workout-draft.js'

test('only Atlas invitation links and opaque invitation codes are accepted', () => {
  const code = 'a1'.repeat(32)
  const web = `https://atlas-front-kl8a.onrender.com/?invite=${code}`
  const app = `atlas://convite?invite=${code}`
  assert.equal(inviteCode(web), code)
  assert.equal(nativeInviteLink(web), app)
  assert.equal(inviteCode(app), code)
  assert.equal(inviteCode(` ${code.toUpperCase()} `), code)
  assert.equal(inviteCode(web.replace('onrender.com', 'onrender.com.example.org')), '')
  assert.equal(inviteCode(`atlas://outro?invite=${code}`), '')
  assert.equal(inviteCode(`${app}&invite=${code}`), '')
  assert.equal(inviteCode(null), '')
})

test('transport sends the bearer token and preserves the API status for a lost session', async () => {
  const api = createAtlasApi('https://atlas.example.test/atlas-api/', async (url, options) => {
    assert.equal(url, 'https://atlas.example.test/atlas-api/me')
    assert.equal(options.headers.Authorization, 'Bearer example')
    return new Response(JSON.stringify({ error: 'Não autenticado.' }), { status: 401 })
  })
  await assert.rejects(api.me('example'), { message: 'Não autenticado.', status: 401 })
  assert.throws(() => createAtlasApi('http://example.test/atlas-api'), /HTTPS/)
})

test('workout preserves independent prescriptions and validates availability and exercise data', () => {
  const student = { id: 'student', availability: [1, 3] }
  const workout = { name: ' Treino ', description: '', notes: '' }
  const first = newPrescription('Pernas')
  const second = newPrescription('Costas')
  first.days = [1]
  first.exercises[0] = { ...first.exercises[0], name: 'Agachamento', weight: '32,5' }
  second.days = [3]
  second.exercises[0].name = 'Remada'
  const payload = workoutPayload(student, workout, [first, second])
  assert.equal(payload.name, 'Treino')
  assert.deepEqual(payload.prescriptions.map((item) => item.scheduledDays), [[1], [3]])
  assert.equal(payload.prescriptions[0].exercises[0].suggestedWeight, 32.5)
  assert.throws(() => workoutPayload({ ...student, availability: [3] }, workout, [first]), /dias disponíveis/)
  first.exercises[0].sets = '2,5'
  assert.throws(() => workoutPayload(student, workout, [first]), /Séries/)
})
