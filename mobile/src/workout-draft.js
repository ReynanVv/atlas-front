const dayNames = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']
export const weekdays = dayNames.map((label, day) => ({ day, label }))
export const displayDays = (days = []) => days.map((day) => dayNames[day]).join(' · ')

let nextId = 0
export function newExercise() {
  return { key: ++nextId, name: '', sets: '3', reps: '10', weight: '0', rest: '60', notes: '', videoUrl: '' }
}

export function newPrescription(name = '') {
  return { key: ++nextId, name, notes: '', minutes: '45', days: [], exercises: [newExercise()] }
}

export function numberField(value, label, { min = 0, integer = false, max = Infinity } = {}) {
  const normalized = String(value).trim().replace(',', '.')
  const number = Number(normalized)
  if (!/^\d+(\.\d+)?$/.test(normalized) || !Number.isFinite(number) ||
      number < min || number > max || (integer && !Number.isInteger(number))) {
    throw new Error(`Confira o campo “${label}”.`)
  }
  return number
}

export function workoutPayload(student, workout, prescriptions) {
  if (!student?.id) throw new Error('Selecione um aluno.')
  const name = workout.name.trim()
  if (!name) throw new Error('Informe o nome do treino.')
  return {
    studentId: student.id,
    name,
    description: workout.description.trim(),
    notes: workout.notes.trim(),
    prescriptions: prescriptions.map((prescription) => {
      const title = prescription.name.trim()
      if (!title) throw new Error('Informe o nome de cada prescrição.')
      if (!prescription.days.length || !prescription.days.every((day) => student.availability?.includes(day))) {
        throw new Error(`Selecione dias disponíveis para “${title}”.`)
      }
      return {
        name: title,
        notes: prescription.notes.trim(),
        estimatedMinutes: numberField(prescription.minutes, 'Duração', { integer: true, max: 600 }),
        scheduledDays: prescription.days,
        exercises: prescription.exercises.map((exercise) => {
          if (!exercise.name.trim()) throw new Error(`Informe o nome de cada exercício em “${title}”.`)
          const videoUrl = exercise.videoUrl.trim()
          if (videoUrl && !/^https:\/\/[^\s]+$/i.test(videoUrl)) throw new Error('Use uma URL HTTPS para o vídeo.')
          return {
            name: exercise.name.trim(),
            sets: numberField(exercise.sets, 'Séries', { min: 1, integer: true }),
            reps: numberField(exercise.reps, 'Repetições', { min: 1, integer: true }),
            suggestedWeight: numberField(exercise.weight, 'Carga'),
            restSeconds: numberField(exercise.rest, 'Descanso', { integer: true }),
            notes: exercise.notes.trim(),
            videoUrl: videoUrl || null,
          }
        }),
      }
    }),
  }
}
