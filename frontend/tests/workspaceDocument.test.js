import assert from 'node:assert/strict'
import { afterEach, beforeEach, test } from 'node:test'
import { addHighlight, clearRecovery, createTemplate, draftKey, loadRecovery, movePointer, normalizeDocument, parseCell, writeRecovery } from '../src/workspace/document.js'
import { updateElement } from '../src/workspace/editing.js'
import { createHistory, historyReducer } from '../src/workspace/history.js'
import { computeLayout } from '../src/workspace/model.js'
import { rememberSample, resolveSample, sampleScope } from '../src/workspace/sampleSelection.js'

const initial = { schemaVersion: 1, elements: [{ id: 'arr-1', type: 'ARRAY', name: 'nums', x: 140, y: 140, values: [2, 4, 7] }], steps: [] }
const storageDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')

test('initial samples, restored drafts and unchanged operations do not start practice', () => {
    let history = createHistory(initial)
    assert.equal(history.edited, false)
    history = historyReducer(history, { type: 'restore', document: { ...initial, elements: [] } })
    assert.equal(history.edited, false)
    history = historyReducer(history, { type: 'document', document: structuredClone(history.present) })
    assert.equal(history.edited, false)
    history = historyReducer(history, { type: 'document', document: initial })
    assert.equal(history.edited, true)
    assert.equal(historyReducer(history, { type: 'undo' }).edited, true)
})

test('only a completed drag with a changed position starts practice', () => {
    const started = historyReducer(createHistory(initial), { type: 'move-start' })
    assert.equal(historyReducer(started, { type: 'move-end' }).edited, false)
    const moved = historyReducer(started, { type: 'move', id: 'arr-1', x: 220, y: 120 })
    assert.equal(moved.edited, false)
    assert.equal(historyReducer(moved, { type: 'move-end' }).edited, true)
})
let stored
beforeEach(() => {
    stored = new Map()
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
        getItem: (key) => stored.get(key) ?? null,
        setItem: (key, value) => stored.set(key, value),
        removeItem: (key) => stored.delete(key),
    } })
})
afterEach(() => {
    if (storageDescriptor) Object.defineProperty(globalThis, 'localStorage', storageDescriptor)
    else delete globalThis.localStorage
})

test('remembered examples stay scoped to the account and problem and must still be public', () => {
    rememberSample(1, 'sum', 20)
    assert.equal(resolveSample(1, 'sum', [10, 20]), 20)
    assert.equal(resolveSample(1, 'sum', [10, 20], 10), 10)
    assert.equal(resolveSample(2, 'sum', [10, 20]), 10)
    assert.equal(resolveSample(1, 'other', [10, 20]), 10)
    assert.equal(resolveSample(1, 'sum', [30]), 30)
    assert.equal(resolveSample(1, 'sum', []), null)
})

test('legacy recovery migrates to the first example and stays separate from later edits', () => {
    writeRecovery(1, 'sum', initial, 4)
    const second = sampleScope(1, 'sum', [10, 20], 20)
    assert.equal(loadRecovery(1, second), null)
    const first = sampleScope(1, 'sum', [10, 20], 10)
    writeRecovery(1, second, normalizeDocument(null), 0)
    assert.equal(loadRecovery(1, first).baseVersion, 4)
    assert.equal(loadRecovery(1, second).baseVersion, 0)
    assert.equal(loadRecovery(1, 'sum'), null)
})

test('older workspace documents load with an empty step list', () => {
    assert.deepEqual(normalizeDocument({ schemaVersion: 1, elements: initial.elements }), initial)
})
test('pointer movement clamps at both array edges and leaves free pointers alone', () => {
    const scene = [...initial.elements, { id: 'ptr-1', type: 'POINTER', targetElementId: 'arr-1', index: 0 }, { id: 'ptr-2', type: 'POINTER', index: null }]
    assert.equal(movePointer(scene, 'ptr-1', -1)[1].index, 0)
    assert.equal(movePointer(scene, 'ptr-1', 20)[1].index, 2)
    assert.equal(movePointer(scene, 'ptr-1', 1)[1].index, 1)
    assert.equal(movePointer(scene, 'ptr-2', 1)[2].index, null)
    assert.equal(scene[1].index, 0)
})
test('direct cell editing preserves scalar types and rejects unsupported values', () => {
    assert.equal(parseCell('42'), 42)
    assert.equal(parseCell('false'), false)
    assert.equal(parseCell('hello'), 'hello')
    assert.equal(parseCell('"42"'), '42')
    assert.equal(parseCell('""'), '')
    for (const value of ['null', '[]', '{}', '1e999', 'x'.repeat(101)]) assert.throws(() => parseCell(value))
})
test('highlight ranges are validated and remain valid when arrays shrink', () => {
    const highlighted = addHighlight(initial.elements[0], 1, 2, 'window', 'active range')
    assert.throws(() => addHighlight(highlighted, 2, 1, 'window'))
    assert.throws(() => addHighlight(highlighted, 0, 3, 'window'))
    assert.throws(() => addHighlight(highlighted, 0, 1, 'invalid'))
    const shorter = updateElement([highlighted], { ...highlighted, values: [2, 4] })[0]
    assert.deepEqual(shorter.highlights, [{ from: 1, to: 1, tone: 'window', label: 'active range' }])
    assert.deepEqual(updateElement([highlighted], { ...highlighted, values: [] })[0].highlights, [])
})
test('templates append without replacing work and all pointer references target their new array', () => {
    let scene = structuredClone(initial.elements)
    for (const kind of ['two-pointers', 'sliding-window', 'binary-search']) {
        const next = createTemplate(kind, scene)
        assert.deepEqual(next.slice(0, scene.length), scene)
        const added = next.slice(scene.length)
        const previousBottom = Math.max(...[...computeLayout(scene).values()].map((box) => box.y + box.h))
        assert(Math.min(...[...computeLayout(added).values()].map((box) => box.y)) > previousBottom, 'New templates should leave existing layouts and notes unobstructed')
        for (const pointer of added.filter((e) => e.type === 'POINTER')) {
            assert.equal(pointer.targetElementId, added[0].id)
            assert(pointer.index >= 0 && pointer.index < added[0].values.length)
        }
        assert.equal(new Set(next.map((e) => e.id)).size, next.length)
        scene = next
    }
})
test('canvas edits and undo preserve legacy saved steps', () => {
    const recorded = { ...initial, steps: [{ label: 'Initial state', elements: structuredClone(initial.elements) }] }
    let history = historyReducer(createHistory(initial), { type: 'document', document: recorded })
    history = historyReducer(history, { type: 'move-start' })
    history = historyReducer(history, { type: 'move', id: 'arr-1', x: 500, y: 200 })
    history = historyReducer(history, { type: 'move-end' })
    assert.equal(history.present.steps[0].elements[0].x, 140)
    assert.deepEqual(historyReducer(history, { type: 'undo' }).present, recorded)
    assert.deepEqual(historyReducer(historyReducer(history, { type: 'undo' }), { type: 'undo' }).present, initial)
})
test('recovery drafts retain the base version and are isolated by user and problem', () => {
    assert.equal(writeRecovery(1, 'two-sum', initial, 3), true)
    assert.deepEqual(loadRecovery(1, 'two-sum'), { document: initial, baseVersion: 3 })
    assert.equal(loadRecovery(2, 'two-sum'), null)
    assert.equal(loadRecovery(1, 'binary-search'), null)
    clearRecovery(1, 'two-sum', { ...initial, steps: [{ label: 'different', elements: [] }] })
    assert(loadRecovery(1, 'two-sum'))
    clearRecovery(1, 'two-sum', initial)
    assert.equal(loadRecovery(1, 'two-sum'), null)
})
test('corrupt or inaccessible recovery storage does not break workspace loading', () => {
    stored.set(draftKey(1, 'test'), '{broken')
    assert.equal(loadRecovery(1, 'test'), null)
    stored.set(draftKey(1, 'test'), JSON.stringify({ document: { ...initial, elements: [null] } }))
    assert.equal(loadRecovery(1, 'test'), null)
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
        getItem() { throw Error('blocked') }, setItem() { throw Error('quota') }, removeItem() { throw Error('blocked') },
    } })
    assert.equal(loadRecovery(1, 'test'), null)
    assert.equal(writeRecovery(1, 'test', initial, null), false)
    assert.equal(clearRecovery(1, 'test'), false)
})

test('legacy recovery drafts with unfinished explanations can still save their canvas', () => {
    const legacy = { ...initial, steps: [{ label: ' ', elements: structuredClone(initial.elements) }] }
    writeRecovery(1, 'two-sum', legacy, 3)
    const recovered = loadRecovery(1, 'two-sum')
    assert.equal(recovered.document.steps[0].label, 'Saved step 1')
    assert.deepEqual(recovered.document.elements, initial.elements)
    assert.deepEqual(recovered.document.steps[0].elements, initial.elements)
    assert.equal(recovered.baseVersion, 3)
})
