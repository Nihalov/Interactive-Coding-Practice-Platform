import test from 'node:test'
import assert from 'node:assert/strict'
import { inputChanges, resetInput } from '../src/workspace/resetInput.js'
import { createHistory, historyReducer } from '../src/workspace/history.js'
import { MAX_ELEMENTS } from '../src/workspace/model.js'

const array = { id: 'input-0', type: 'ARRAY', x: 140, y: 70, name: 'nums', values: [2, 7] }
const target = { id: 'input-1', type: 'VARIABLE', x: 140, y: 170, name: 'target', value: '9' }
const note = { id: 'note-1', type: 'TEXT', x: 0, y: 0, text: 'Look for pairs' }
const original = [array, target]

test('layout, highlights and user additions alone leave reset disabled', () => {
    assert.equal(inputChanges([{ ...array, x: 300, highlights: [] }, target, note], original), null)
    assert.equal(inputChanges([note], []), null)
})

test('reset restores deleted inputs and edited cells in one undo step', () => {
    const copy = { ...array, id: 'arr-1', values: [89] }
    const edits = [{ ...array, x: 400, name: 'a', values: [1, 2, 3] }, copy, note]
    const restored = resetInput(edits, inputChanges(edits, original))
    assert.deepEqual(restored, [{ ...array, x: 400 }, copy, note, target])
    assert.equal(inputChanges(restored, original), null)
    const state = historyReducer(createHistory({ elements: edits }), { type: 'document', document: { elements: restored } })
    assert.deepEqual(historyReducer(state, { type: 'undo' }).present.elements, edits)
    assert.deepEqual(resetInput([], inputChanges([], original)), original)
})

test('shrinking an array keeps valid pointers and trims highlights', () => {
    const pointer = { id: 'ptr-1', type: 'POINTER', targetElementId: array.id, index: 2 }
    const edits = [{ ...array, values: [1, 2, 3], highlights: [{ from: 0, to: 2 }] }, pointer, { ...target, value: '2' }]
    const restored = resetInput(edits, inputChanges(edits, original))
    assert.equal(restored[1].index, 1)
    assert.equal(restored[0].highlights[0].to, 1)
    assert.equal(restored[2].value, '9')
})

test('character arrays and matrix rows use only the selected sample baseline', () => {
    const rows = [array, { ...array, id: 'input-1', name: 'row1', values: ['a', 'b'] }]
    const edits = rows.map(row => ({ ...row, values: ['x'] }))
    assert.deepEqual(resetInput(edits, inputChanges(edits, rows)), rows)
    assert.deepEqual(edits[0].values, ['x'])
})

test('a full canvas cannot silently drop notes to restore deleted inputs', () => {
    const notes = Array.from({ length: MAX_ELEMENTS }, (_, i) => ({ ...note, id: 'note-' + i }))
    assert.throws(() => resetInput(notes, inputChanges(notes, original)), /Free up space/)
})
