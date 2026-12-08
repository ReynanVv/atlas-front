import test from 'node:test'
import assert from 'node:assert/strict'
import {
  isExerciseSelected,
  removeExerciseSelection,
  toggleExerciseSelection,
} from '../src/lib/selection.js'

test('toggleExerciseSelection adds, deduplicates and removes exercises across sources', () => {
  const personal = { id: 'ex-1', name: 'Supino reto', category: 'Força', videoUrl: 'https://youtu.be/abc' }
  const external = { id: 'ex-1', name: 'Bench Press', category: '', source: 'wger' }

  let list = toggleExerciseSelection([], personal, 'personal')
  assert.equal(list.length, 1)
  assert.equal(isExerciseSelected(list, personal, 'personal'), true)
  assert.equal(isExerciseSelected(list, external, 'external'), false)

  list = toggleExerciseSelection(list, external, 'external')
  assert.equal(list.length, 2)
  assert.equal(isExerciseSelected(list, external, 'external'), true)

  list = toggleExerciseSelection(list, personal, 'personal')
  assert.equal(list.length, 1)
  assert.equal(list[0].name, 'Bench Press')
})

test('removeExerciseSelection removes an item by selectionKey', () => {
  let list = toggleExerciseSelection([], { id: 'a', name: 'Agachamento' }, 'personal')
  list = toggleExerciseSelection(list, { id: 'b', name: 'Leg press' }, 'personal')
  assert.equal(list.length, 2)

  const next = removeExerciseSelection(list, list[0].selectionKey)
  assert.equal(next.length, 1)
  assert.equal(next[0].name, 'Leg press')
})
