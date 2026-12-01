import { useEffect, useState } from 'react'
import { View } from 'react-native'
import { currentPrescription, workoutPrescriptions } from '../../src/lib/prescriptions.js'
import { atlas } from './atlas.js'
import { Days } from './Days.jsx'
import { Button, Card, Copy, ErrorText, Heading, Subtitle, styles, useAction } from './ui.jsx'
import { displayDays } from './workout-draft.js'

function Prescription({ workout, prescription, featured, onStart }) {
  const [expanded, setExpanded] = useState(false)
  const open = prescription.latestSession && !prescription.latestSession.completedAt
  return <Card>
    {featured && <Copy>Próximo treino</Copy>}
    <Subtitle>{prescription.name}</Subtitle>
    <Copy>{workout.name}{workout.trainerName ? ` · ${workout.trainerName}` : ''}</Copy>
    <Copy>{[displayDays(prescription.scheduledDays), prescription.estimatedMinutes > 0 && `${prescription.estimatedMinutes} min`, prescription.status].filter(Boolean).join(' · ')}</Copy>
    {!!prescription.notes && <Copy>{prescription.notes}</Copy>}
    <Button title={expanded ? 'Recolher exercícios' : 'Ver exercícios'} secondary onPress={() => setExpanded(!expanded)} />
    {expanded && prescription.exercises.map((exercise) => <View key={exercise.id} style={{ gap: 2 }}>
      <Subtitle>{exercise.name}</Subtitle>
      <Copy>{exercise.sets} × {exercise.reps} · {exercise.suggestedWeight} kg · {exercise.restSeconds}s de descanso</Copy>
      {!!exercise.notes && <Copy>{exercise.notes}</Copy>}
    </View>)}
    <Button title={open ? 'Retomar treino' : 'Iniciar treino'} onPress={() => onStart(workout, prescription)} />
  </Card>
}

export default function Student({ user, withSession, onInvite, onStart }) {
  const [data, setData] = useState(null)
  const [days, setDays] = useState([])
  const load = useAction()
  const save = useAction()
  const refresh = () => load.run(async () => {
    const [availability, workouts, invitations] = await withSession((token) => Promise.all([
      atlas.availability(token), atlas.workouts(token), atlas.invitations(token),
    ]))
    setDays(availability.days)
    setData({ availability: availability.days, workouts, invitations })
  })
  useEffect(() => { refresh() }, [])

  const featured = currentPrescription(data?.workouts)
  const changed = data && days.join(',') !== data.availability.join(',')

  return <View style={styles.stack}>
    <Heading>Seus treinos</Heading>
    <Copy>{user.name} · Aluno</Copy>
    <Button title="Aceitar convite de treinador" secondary onPress={onInvite} />
    <ErrorText>{load.error}</ErrorText>
    <Button title="Atualizar treinos e disponibilidade" secondary busy={load.busy} disabled={save.busy} onPress={refresh} />
    {data && <Card>
      <Subtitle>Disponibilidade semanal</Subtitle>
      {!data.invitations.some((invitation) => invitation.status === 'Accepted') && !data.availability.length &&
        <Copy>Se você ainda não tem um treinador, aceite um convite antes de informar seus dias.</Copy>}
      <Days available={load.busy || save.busy ? [] : undefined} value={days} onChange={setDays} />
      <ErrorText>{save.error}</ErrorText>
      <Button title="Salvar disponibilidade" busy={save.busy} disabled={!changed || load.busy}
        onPress={() => save.run(async () => {
          const result = await withSession((token) => atlas.saveAvailability(token, days))
          setDays(result.days)
          setData((current) => ({ ...current, availability: result.days }))
        })} />
    </Card>}
    {data?.workouts.length === 0 && <Copy>Os treinos prescritos pelo seu treinador aparecem aqui.</Copy>}
    {data?.workouts.flatMap((workout) => workoutPrescriptions(workout).map((prescription) =>
      <Prescription key={workout.id + ':' + prescription.id} workout={workout} prescription={prescription}
        featured={featured?.prescription.id === prescription.id && featured?.workout.id === workout.id}
        onStart={onStart} />))}
  </View>
}
