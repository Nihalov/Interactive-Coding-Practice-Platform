import assert from 'node:assert/strict'
import test from 'node:test'
import { suggestInputs, validateInputs } from '../src/components/admin/inputFields.js'

test('suggestions handle visible sample formatting and multiple variables', () => {
    assert.deepEqual(suggestInputs('2 7 11 15\r\n9\r\n', 'Find a target'), [
        { name: 'nums', type: 'ARRAY', line: 1 }, { name: 'target', type: 'INTEGER', line: 2 },
    ])
    assert.deepEqual(suggestInputs('3 4', 'Add two integers').map(f => f.line), [1, 1])
    assert.equal(suggestInputs('123', 'A numeric string')[0].type, 'STRING')
    assert.equal(suggestInputs('[]', 'Check brackets')[0].type, 'STRING')
    assert.deepEqual(suggestInputs('', ''), [])
})

test('matrix suggestions include both dimensions and one matrix definition', () => {
    const fields = suggestInputs('2 3\n1 2 3\n4 5 6', 'Read rows and columns')
    assert.deepEqual(fields.map(f => f.type), ['INTEGER', 'INTEGER', 'MATRIX'])
    assert.equal(validateInputs(fields), null)
    assert.ok(validateInputs([...fields, { name: 'x', type: 'BOOLEAN', line: 3 }]))
})

test('empty means automatic and invalid definitions cannot be saved', () => {
    assert.equal(validateInputs([]), null)
    const first = { name: 'nums', type: 'ARRAY', line: 1 }
    const second = { name: 'n', type: 'NUMBER', line: 2 }
    assert.equal(validateInputs([first, second]), null)
    for (const change of [{ line: 1 }, { line: 3 }, { line: 1.5 }, { name: 'nums' }, { name: '9bad' }, { type: 'unknown' }])
        assert.ok(validateInputs([first, { ...second, ...change }]))
})
