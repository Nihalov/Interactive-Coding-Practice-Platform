import { computeLayout, createElement, MAX_ELEMENTS } from './model.js'

const MAX_LEGACY_STEPS = 30
export const MAX_DOCUMENT_CHARS = 2_000_000
export const HIGHLIGHTS = { compare: 'Comparing', window: 'Active window', sorted: 'Sorted', result: 'Result' }

export function normalizeDocument(state) {
    return { schemaVersion: 1, elements: state?.elements ?? [], steps: state?.steps ?? [] }
}

export function movePointer(elements, id, delta) {
    return elements.map((element) => {
        if (element.id !== id || element.type !== 'POINTER' || !element.targetElementId) return element
        const array = elements.find((candidate) => candidate.id === element.targetElementId && candidate.type === 'ARRAY')
        if (!array?.values.length) return element
        return { ...element, index: Math.max(0, Math.min(array.values.length - 1, element.index + delta)) }
    })
}

export function parseCell(text) {
    const trimmed = text.trim()
    let value
    try { value = JSON.parse(trimmed) } catch { value = text }
    if (!(typeof value === 'string' && value.length <= 100 || typeof value === 'boolean' || typeof value === 'number' && Number.isFinite(value))) {
        throw new Error('Use a number, boolean, or text up to 100 characters. Quote numeric text to keep it as a string.')
    }
    return value
}

export function addHighlight(element, from, to, tone, label = '') {
    if (element.type !== 'ARRAY' || !Number.isInteger(from) || !Number.isInteger(to) || from < 0 || to < from || to >= element.values.length) {
        throw new Error('Choose a range inside the array, with the end at or after the start.')
    }
    if (!Object.hasOwn(HIGHLIGHTS, tone)) throw new Error('Choose a highlight style.')
    if ((element.highlights?.length ?? 0) >= 100) throw new Error('Clear an existing highlight before adding another.')
    return { ...element, highlights: [...(element.highlights ?? []), { from, to, tone, label: label.trim().slice(0, 50) }] }
}

export const TEMPLATES = { 'two-pointers': 'Two pointers', 'sliding-window': 'Sliding window', 'binary-search': 'Binary search' }
export function createTemplate(kind, elements) {
    if (!Object.hasOwn(TEMPLATES, kind)) throw new Error('Choose a template.')
    const count = kind === 'binary-search' ? 6 : 4
    if (elements.length + count > MAX_ELEMENTS) throw new Error('Delete some elements before adding a template.')
    let next = [...elements]
    const row = Math.max(140, ...[...computeLayout(elements).values()].map((box) => box.y + box.h + 100))
    const array = { ...createElement('ARRAY', next), x: 140, y: row, name: 'nums', values: kind === 'binary-search' ? [2, 4, 7, 10, 15] : [2, 7, 11, 15] }
    if (kind === 'sliding-window') array.highlights = [{ from: 0, to: 1, tone: 'window', label: 'Current window' }]
    next.push(array)
    const names = kind === 'binary-search' ? ['low', 'mid', 'high'] : ['left', 'right']
    for (const [i, name] of names.entries()) {
        const index = kind === 'binary-search' ? [0, 2, 4][i] : kind === 'sliding-window' ? i : i * (array.values.length - 1)
        next.push({ ...createElement('POINTER', next), name, targetElementId: array.id, index })
    }
    if (kind === 'binary-search') next.push({ ...createElement('VARIABLE', next), x: 500, y: row, name: 'target', value: '10' })
    next.push({ ...createElement('TEXT', next), x: 140, y: row + 80, text: `${TEMPLATES[kind]}: move the pointers, update values, and add notes to explain your reasoning.` })
    return next
}

export const draftKey = (userId, slug) => `codearena.workspace.${userId}.${slug}`
export function loadRecovery(userId, slug) {
    try {
        const raw = localStorage.getItem(draftKey(userId, slug))
        if (!raw || raw.length > MAX_DOCUMENT_CHARS + 1000) return null
        const saved = JSON.parse(raw)
        const document = saved.document
        const validScene = (scene) => Array.isArray(scene) && scene.length <= MAX_ELEMENTS && scene.every((e) => {
            if (!e || typeof e.id !== 'string' || !['ARRAY', 'POINTER', 'VARIABLE', 'TEXT', 'ARROW'].includes(e.type)) return false
            if (e.type === 'ARRAY' && (!Array.isArray(e.values) || e.values.length > 100 || e.values.some((v) => !(typeof v === 'boolean' || typeof v === 'string' && v.length <= 100 || typeof v === 'number' && Number.isFinite(v))))) return false
            return !e.highlights || Array.isArray(e.highlights) && e.highlights.length <= 100 && e.highlights.every((h) => h && Number.isInteger(h.from) && Number.isInteger(h.to) && h.from >= 0 && h.to >= h.from && h.to < e.values?.length && Object.hasOwn(HIGHLIGHTS, h.tone))
        })
        if (!document || document.schemaVersion !== 1 || !validScene(document.elements) || !Array.isArray(document.steps) || document.steps.length > MAX_LEGACY_STEPS || !document.steps.every((step) => step && typeof step.label === 'string' && step.label.length <= 120 && validScene(step.elements))) return null
        // Old recovery drafts can contain an unfinished explanation; keep their data saveable.
        return { ...saved, document: { ...document, steps: document.steps.map((step, i) => step.label.trim() ? step : { ...step, label: `Saved step ${i + 1}` }) } }
    } catch { return null }
}

export function writeRecovery(userId, slug, document, baseVersion) {
    try {
        localStorage.setItem(draftKey(userId, slug), JSON.stringify({ document, baseVersion }))
        return true
    } catch { return false }
}

export function clearRecovery(userId, slug, matchingDocument) {
    try {
        const stored = loadRecovery(userId, slug)
        if (!matchingDocument || JSON.stringify(stored?.document) === JSON.stringify(matchingDocument)) localStorage.removeItem(draftKey(userId, slug))
        return true
    } catch { return false }
}
