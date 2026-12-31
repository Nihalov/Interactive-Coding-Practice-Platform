import assert from 'node:assert/strict'
import test from 'node:test'
import { initialSample } from '../src/workspace/firstSample.js'
import { draftKey, normalizeDocument } from '../src/workspace/document.js'

const initialElements = [
    { id: 'input-0', type: 'ARRAY', name: 'arr', x: 140, y: 72, values: [2, 7, 11, 15] },
    { id: 'input-1', type: 'VARIABLE', name: 'target', x: 140, y: 158, value: '9' },
]
const fresh = { version: null, state: normalizeDocument(null), initialElements }

test('server visualization is used unchanged, separately from the unsaved document', () => {
    assert.deepEqual(initialSample(fresh, 1, 'a'), { elements: initialElements })
    assert.deepEqual(fresh.state.elements, [])
})

test('existing work or missing examples leave the canvas alone', () => {
    for (const workspace of [
        { ...fresh, version: 0 }, { ...fresh, version: 5 },
        { ...fresh, state: { elements: [{}] } },
        { ...fresh, state: { elements: [], steps: [{}] } },
        { ...fresh, initialElements: [] }, { ...fresh, initialElements: undefined },
    ]) assert.equal(initialSample(workspace, 1, 'a'), null)
})

test('only a matching recovery draft suppresses initialization', t => {
    const storage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
    const draft = JSON.stringify({ document: normalizeDocument({ elements: initialElements }), baseVersion: null })
    Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: {
        getItem: key => key === draftKey(1, 'a') ? draft : null,
    } })
    t.after(() => {
        if (storage) Object.defineProperty(globalThis, 'localStorage', storage)
        else delete globalThis.localStorage
    })
    assert.equal(initialSample(fresh, 1, 'a'), null)
    assert.ok(initialSample(fresh, 2, 'a'))
    assert.ok(initialSample(fresh, 1, 'b'))
})
