import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { createAtlasApi, inviteCode, LOCAL_API_URL } from '../src/atlas.js'
import { newPrescription, workoutPayload } from '../src/workout-draft.js'
import { workoutPrescriptions } from '../../src/lib/prescriptions.js'

// Run solely against the local PostgreSQL-backed development API.
const api = createAtlasApi(LOCAL_API_URL, (url, options) =>
  fetch(url.replace('10.0.2.2', '127.0.0.1'), options))
const sessions = []
const makeUser = (role) => ({
  name: `Teste Android ${role}`,
  email: `android-${randomUUID()}@example.invalid`,
  password: randomUUID(),
  role,
})
async function register(fields) {
  const account = await api.register(fields)
  sessions.push(account.token)
  return account
}

try {
  const trainer = await register(makeUser('trainer'))
  const login = await api.login({ email: trainer.user.email, password: undefined }).catch((error) => error)
  assert.equal(login.status, 401)
  const invitation = inviteCode((await api.createInvite(trainer.token)).inviteUrl)
  assert.ok(invitation)
  assert.equal((await api.resolveInvite(invitation)).trainerName, trainer.user.name)

  const studentCredentials = makeUser('student')
  const student = await register({ ...studentCredentials, inviteToken: invitation })
  const { token } = await api.login(studentCredentials)
  sessions.push(token)
  assert.equal((await api.me(token)).user.role, 'student')
  await assert.rejects(api.resolveInvite(invitation), { status: 409 })

  const existing = await register(makeUser('student'))
  const secondInvite = inviteCode((await api.createInvite(trainer.token)).inviteUrl)
  await api.acceptInvite(existing.token, secondInvite)
  assert.equal((await api.me(existing.token)).user.role, 'student')

  assert.deepEqual((await api.availability(token)).days, [])
  assert.deepEqual((await api.saveAvailability(token, [1, 3])).days, [1, 3])
  const linked = (await api.students(trainer.token)).find(({ id }) => id === student.user.id)
  assert.deepEqual(linked.availability, [1, 3])

  const p = newPrescription('Força')
  p.days = [1]
  p.exercises[0] = { ...p.exercises[0], name: 'Agachamento', sets: '2', reps: '8' }
  const p2 = newPrescription('Mobilidade')
  p2.days = [3]
  p2.exercises[0].name = 'Mobilidade de quadril'
  const payload = workoutPayload(linked, { name: 'Treino Android', description: '', notes: '' }, [p, p2])
  const created = await api.createWorkout(trainer.token, payload)
  const assigned = (await api.workouts(token)).find(({ id }) => id === created.id)
  const prescriptions = workoutPrescriptions(assigned)
  assert.deepEqual(prescriptions.map(({ name }) => name), ['Força', 'Mobilidade'])
  assert.ok(!(await api.workouts(existing.token)).some(({ id }) => id === created.id))
  await assert.rejects(api.startWorkout(existing.token, created.id, prescriptions[0].id), { status: 404 })

  const opened = await api.startWorkout(token, created.id, prescriptions[0].id)
  assert.equal((await api.startWorkout(token, created.id, prescriptions[0].id)).id, opened.id)
  const details = await api.session(token, opened.id)
  await assert.rejects(api.finishWorkout(token, opened.id), { status: 400 })
  const exerciseId = details.exercises[0].id
  await api.saveSet(token, opened.id, exerciseId, 1, { reps: 8, weight: 20 })
  assert.equal((await api.session(token, opened.id)).logs.length, 1)
  await api.saveSet(token, opened.id, exerciseId, 2, { reps: 7, weight: 20 })
  assert.ok((await api.finishWorkout(token, opened.id)).completedAt)
  await api.logout(token)
  await assert.rejects(api.me(token), { status: 401 })
  console.log('Convites, disponibilidade, prescrição, autorização, sessão de treino e logout validados na API local.')
} finally {
  await Promise.allSettled(sessions.map((token) => api.logout(token)))
}
