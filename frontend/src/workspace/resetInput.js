import { deleteElement, updateElement } from './editing.js'
import { MAX_ELEMENTS } from './model.js'

// Only backend-generated elements use the input- prefix. Names are editable
// and a learner can create a second array or variable with the same name.
export function inputChanges(elements, originals = []) {
    if (!originals.length) return null
    const current = new Map(elements.filter(e => e.id.startsWith('input-')).map(e => [e.id, e]))
    const replacements = []
    const missing = []
    for (const source of originals) {
        const item = current.get(source.id)
        if (!item || item.type !== source.type) {
            missing.push(source)
            continue
        }
        current.delete(source.id)
        const field = source.type === 'ARRAY' ? 'values' : source.type === 'TEXT' ? 'text' : 'value'
        if (item.name !== source.name || JSON.stringify(item[field]) !== JSON.stringify(source[field])) {
            replacements.push({ ...item, name: source.name, [field]: source[field] })
        }
    }
    if (!current.size && !replacements.length && !missing.length) return null
    return { obsolete: [...current.keys()], replacements, missing }
}

export function resetInput(elements, changes) {
    if (!changes) return elements
    let next = elements
    for (const id of changes.obsolete) next = deleteElement(next, id)
    if (next.length + changes.missing.length > MAX_ELEMENTS) {
        throw new Error('Free up space on the canvas before restoring deleted inputs.')
    }
    // Use the usual edit rules to keep pointer indexes and highlights valid.
    for (const item of changes.replacements) next = updateElement(next, item)
    return [...next, ...changes.missing]
}
