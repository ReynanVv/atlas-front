import { useState } from 'react'
import { View } from 'react-native'
import { atlas } from './atlas.js'
import { Days } from './Days.jsx'
import { Button, Card, Copy, ErrorText, Field, Heading, Subtitle, styles, useAction } from './ui.jsx'
import { newExercise, newPrescription, workoutPayload } from './workout-draft.js'

const numbers = [
  ['sets', 'Séries', 'number-pad'], ['reps', 'Repetições', 'number-pad'],
  ['weight', 'Carga (kg)', 'decimal-pad'], ['rest', 'Descanso (s)', 'number-pad'],
]

function ExerciseEditor({ exercise, index, update, remove }) {
  return <Card>
    <Subtitle>Exercício {index + 1}</Subtitle>
    <Field label="Nome do exercício" value={exercise.name} maxLength={120} onChangeText={(value) => update('name', value)} />
    <View style={styles.row}>
      {numbers.map(([key, label, keyboardType]) => <Field key={key} label={label}
        style={{ flexBasis: '46%', flexGrow: 1 }} value={exercise[key]} keyboardType={keyboardType}
        onChangeText={(value) => update(key, value)} />)}
    </View>
    <Field label="Observações do exercício" value={exercise.notes} maxLength={1000} multiline
      onChangeText={(value) => update('notes', value)} />
    <Field label="Link do vídeo (opcional)" value={exercise.videoUrl} maxLength={1800}
      autoCapitalize="none" keyboardType="url" onChangeText={(value) => update('videoUrl', value)} />
    {remove && <Button title="Remover exercício" secondary onPress={remove} />}
  </Card>
}

function PrescriptionEditor({ prescription, student, update, remove }) {
  const set = (key) => (value) => update({ [key]: value })
  return <Card>
    <Subtitle>{prescription.name.trim() || 'Prescrição'}</Subtitle>
    <Field label="Nome da prescrição" value={prescription.name} maxLength={80} onChangeText={set('name')} />
    <Copy>Dias de treino disponíveis para {student.name}</Copy>
    <Days available={student.availability} value={prescription.days} onChange={set('days')} />
    <Field label="Duração estimada (min)" value={prescription.minutes} keyboardType="number-pad" onChangeText={set('minutes')} />
    <Field label="Observações da prescrição" value={prescription.notes} multiline maxLength={1500} onChangeText={set('notes')} />
    {prescription.exercises.map((exercise, index) => <ExerciseEditor key={exercise.key} index={index} exercise={exercise}
      update={(key, value) => set('exercises')(prescription.exercises.map((item) =>
        item.key === exercise.key ? { ...item, [key]: value } : item))}
      remove={prescription.exercises.length > 1
        ? () => set('exercises')(prescription.exercises.filter((item) => item.key !== exercise.key))
        : undefined} />)}
    <Button title="Adicionar exercício" secondary onPress={() => set('exercises')([...prescription.exercises, newExercise()])} />
    {remove && <Button title="Remover prescrição" secondary onPress={remove} />}
  </Card>
}

export default function WorkoutBuilder({ student, withSession, onSaved, onBack }) {
  const [workout, setWorkout] = useState({ name: '', description: '', notes: '' })
  const [prescriptions, setPrescriptions] = useState(() => [newPrescription('Prescrição 1')])
  const save = useAction()
  const field = (key) => (value) => setWorkout((current) => ({ ...current, [key]: value }))

  return <View style={styles.stack}>
    <Heading>Montar treino</Heading>
    <Copy>Aluno: {student.name}</Copy>
    <Card>
      <Field label="Nome do treino" value={workout.name} maxLength={120} onChangeText={field('name')} />
      <Field label="Descrição" value={workout.description} maxLength={2000} multiline onChangeText={field('description')} />
      <Field label="Observações gerais" value={workout.notes} maxLength={3000} multiline onChangeText={field('notes')} />
    </Card>
    {prescriptions.map((prescription) => <PrescriptionEditor key={prescription.key} prescription={prescription} student={student}
      update={(patch) => setPrescriptions((items) => items.map((item) =>
        item.key === prescription.key ? { ...item, ...patch } : item))}
      remove={prescriptions.length > 1
        ? () => setPrescriptions((items) => items.filter((item) => item.key !== prescription.key))
        : undefined} />)}
    <Button title="Adicionar prescrição" secondary disabled={save.busy}
      onPress={() => setPrescriptions((items) => [...items, newPrescription()])} />
    <ErrorText>{save.error}</ErrorText>
    <Button title="Prescrever treino" busy={save.busy} onPress={() => save.run(async () => {
      const payload = workoutPayload(student, workout, prescriptions)
      const saved = await withSession((token) => atlas.createWorkout(token, payload))
      onSaved(saved)
    })} />
    <Button title="Voltar aos alunos" secondary disabled={save.busy} onPress={onBack} />
  </View>
}
