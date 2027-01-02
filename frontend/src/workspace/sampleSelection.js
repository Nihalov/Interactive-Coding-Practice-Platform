import { draftKey, loadRecovery } from './document.js'

const selectionKey = (userId, slug) => 'codearena.example.' + userId + '.' + slug

export function resolveSample(userId, slug, ids, requested) {
    if (ids.includes(requested)) return requested
    try {
        const saved = Number(localStorage.getItem(selectionKey(userId, slug)))
        if (ids.includes(saved)) return saved
    } catch { /* Private browsing can disable local storage. */ }
    return ids[0] ?? null
}

export function rememberSample(userId, slug, id) {
    try {
        if (id != null) localStorage.setItem(selectionKey(userId, slug), String(id))
    } catch { /* Selection persistence is optional. */ }
}

export function sampleScope(userId, slug, ids, id) {
    if (id == null) return slug
    const scope = slug + ':sample:' + id
    // Move a pre-selector draft once, without overwriting a newer scoped draft.
    if (id === ids[0] && loadRecovery(userId, slug)) {
        try {
            const legacy = draftKey(userId, slug)
            const target = draftKey(userId, scope)
            if (!localStorage.getItem(target)) {
                localStorage.setItem(target, localStorage.getItem(legacy))
                localStorage.removeItem(legacy)
            }
        } catch { return slug }
    }
    return scope
}
