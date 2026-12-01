import { useEffect, useState } from 'react'
import { Linking, View } from 'react-native'
import { atlas } from './atlas.js'
import { Button, Card, Copy, ErrorText, Field, Heading, Subtitle, styles, useAction } from './ui.jsx'
import { numberField } from './workout-draft.js'

function remaining(deadline) {
  return Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
}

function Rest({ deadline, onSkip }) {
  const [seconds, setSeconds] = useState(() => remaining(deadline))
  useEffect(() => {
    const interval = setInterval(() => setSeconds(remaining(deadline)), 250)
    return () => clearInterval(interval)
  }, [deadline])
  return seconds > 0 ? <Card>
    <Subtitle>Descanso · {seconds}s</Subtitle>
    <Button title="Pular descanso" secondary onPress={onSkip} />
  </Card> : null
}

function SetForm({ exercise, entry, onSave, blocked }) {
  const [reps, setReps] = useState(String(entry?.reps ?? exercise.reps))
  const [weight, setWeight] = useState(String(entry?.weight ?? exercise.suggestedWeight))
  return <>
    <Field label="Repetições feitas" value={reps} keyboardType="number-pad" editable={!blocked} onChangeText={setReps} />
    <Field label="Carga usada (kg)" value={weight} keyboardType="decimal-pad" editable={!blocked} onChangeText={setWeight} />
    <Button title={entry?.completed ? 'Atualizar série' : 'Registrar série'} busy={blocked} onPress={() => onSave(() => ({
      reps: numberField(reps, 'Repetições', { integer: true }),
      weight: numberField(weight, 'Carga'),
    }))} />
  </>
}

export default function Session({ target, withSession, onPause, onFinish }) {
  const { workout, prescription } = target
  const [session, setSession] = useState(null)
  const [cursor, setCursor] = useState(0)
  const [deadline, setDeadline] = useState(0)
  const load = useAction()
  const action = useAction()
  const video = useAction()

  const loadSession = () => load.run(async () => {
    const data = await withSession(async (token) => {
      const open = prescription.latestSession && !prescription.latestSession.completedAt ? prescription.latestSession : null
      const entry = open || await atlas.startWorkout(token, workout.id, prescription.id)
      return atlas.session(token, entry.id)
    })
    const incomplete = stepsFor(data).findIndex(({ exercise, number }) => !findLog(data.logs, exercise.id, number)?.completed)
    setCursor(incomplete === -1 ? 0 : incomplete)
    setSession(data)
  })
  useEffect(() => { loadSession() }, [])

  const steps = session ? stepsFor(session) : []
  const step = steps[cursor]
  const completed = steps.filter(({ exercise, number }) => findLog(session.logs, exercise.id, number)?.completed).length
  const entry = step && findLog(session.logs, step.exercise.id, step.number)

  return <View style={styles.stack}>
    <Heading>{prescription.name}</Heading>
    <Copy>{workout.name}</Copy>
    <ErrorText>{load.error}</ErrorText>
    {!session && <Button title="Tentar carregar sessão" busy={load.busy} onPress={loadSession} />}
    {step && <Card>
      <Copy>{completed} de {steps.length} séries feitas</Copy>
      <Subtitle>{step.exercise.name}</Subtitle>
      <Copy>Série {step.number} de {step.exercise.sets} · Meta: {step.exercise.reps} reps · {step.exercise.suggestedWeight} kg</Copy>
      {!!step.exercise.notes && <Copy>{step.exercise.notes}</Copy>}
      {/^https:\/\//i.test(step.exercise.videoUrl || '') &&
        <Button title="Abrir vídeo" secondary busy={video.busy}
          onPress={() => video.run(() => Linking.openURL(step.exercise.videoUrl))} />}
      <ErrorText>{video.error}</ErrorText>
      <SetForm key={`${step.exercise.id}:${step.number}:${entry?.id || ''}`} exercise={step.exercise}
        entry={entry} blocked={action.busy} onSave={(readForm) => action.run(async () => {
          const body = readForm()
          const log = await withSession((token) => atlas.saveSet(token, session.id, step.exercise.id, step.number, body))
          const logs = session.logs.filter((item) => item.id !== log.id)
          setSession({ ...session, logs: [...logs, log] })
          if (!entry?.completed && cursor + 1 < steps.length) {
            setCursor(cursor + 1)
            setDeadline(Date.now() + step.exercise.restSeconds * 1000)
          }
        })} />
      <View style={styles.row}>
        <Button title="Série anterior" secondary disabled={cursor === 0 || action.busy}
          onPress={() => setCursor(cursor - 1)} />
        <Button title="Próxima série" secondary disabled={cursor + 1 === steps.length || action.busy}
          onPress={() => setCursor(cursor + 1)} />
      </View>
    </Card>}
    {deadline > 0 && <Rest key={deadline} deadline={deadline} onSkip={() => setDeadline(0)} />}
    <ErrorText>{action.error}</ErrorText>
    {session && <Button title="Concluir prescrição" disabled={!steps.length || completed !== steps.length || action.busy}
      onPress={() => action.run(async () => {
        await withSession((token) => atlas.finishWorkout(token, session.id))
        onFinish()
      })} />}
    <Button title={session ? 'Pausar e voltar' : 'Voltar aos treinos'} secondary disabled={action.busy} onPress={onPause} />
  </View>
}

function stepsFor(session) {
  return session.exercises.flatMap((exercise) =>
    Array.from({ length: exercise.sets }, (_, index) => ({ exercise, number: index + 1 })))
}

function findLog(logs, exerciseId, number) {
  return logs.find((item) => item.exerciseId === exerciseId && item.setNumber === number)
}
