export function exerciseSelectionKey(ex = {}, source) {
  const origin = source || ex.source || 'personal'
  const idPart = ex.id ?? String(ex.name || '').trim().toLowerCase()
  return `${origin}:${idPart}`
}

export function isExerciseSelected(list = [], ex, source) {
  const key = exerciseSelectionKey(ex, source)
  return list.some((item) => item.selectionKey === key)
}

export function toggleExerciseSelection(list = [], ex, source) {
  if (!ex || !String(ex.name || '').trim()) return list
  const origin = source || ex.source || 'personal'
  const key = exerciseSelectionKey(ex, origin)
  if (list.some((item) => item.selectionKey === key)) {
    return list.filter((item) => item.selectionKey !== key)
  }
  return [
    ...list,
    {
      selectionKey: key,
      id: ex.id ?? null,
      name: String(ex.name).trim(),
      category: ex.category || '',
      muscleGroups: Array.isArray(ex.muscleGroups) ? ex.muscleGroups : [],
      videoUrl: ex.videoUrl || '',
      notes: '',
      source: origin,
    },
  ]
}

export function removeExerciseSelection(list = [], selectionKey) {
  return list.filter((item) => item.selectionKey !== selectionKey)
}
