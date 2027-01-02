import { useCallback, useEffect, useRef, useState } from 'react'
import { ApiError } from '../api/client'
import { describeError } from '../api/errors'
import { workspaceApi } from '../api/workspace'
import { clearRecovery, loadRecovery, normalizeDocument, writeRecovery } from '../workspace/document'

export function useWorkspaceSave({ userId, slug, sampleId, draftScope = slug, workspace, document, dragging, saveInitialBlank = false }) {
    const [version, setVersion] = useState(workspace.version)
    const [savedJson, setSavedJson] = useState(() => JSON.stringify(normalizeDocument(workspace.state)))
    const [saving, setSaving] = useState(false)
    const [savedAt, setSavedAt] = useState(null)
    const [conflict, setConflict] = useState(false)
    const [error, setError] = useState(null)
    const [localError, setLocalError] = useState(false)
    const [recovery, setRecovery] = useState(() => {
        const draft = loadRecovery(userId, draftScope)
        return draft && JSON.stringify(draft.document) !== JSON.stringify(normalizeDocument(workspace.state)) ? draft : null
    })
    const inFlight = useRef(false)
    const latest = useRef(document)
    const currentVersion = useRef(version)
    const json = JSON.stringify(document)
    // A blank choice on first use needs a record too, so refresh won't re-import.
    const dirty = json !== savedJson || (saveInitialBlank && version === null)
    useEffect(() => { latest.current = document; currentVersion.current = version }, [document, version])

    useEffect(() => {
        if (recovery) return
        const ok = dirty ? writeRecovery(userId, draftScope, document, version) : clearRecovery(userId, draftScope, document)
        queueMicrotask(() => setLocalError(!ok))
    }, [userId, draftScope, document, version, dirty, recovery])

    const save = useCallback(async (override) => {
        if (inFlight.current || recovery) return
        inFlight.current = true
        setSaving(true)
        setError(null)
        const sent = document
        try {
            const saved = await workspaceApi.save(slug, override === undefined ? version : override, sent, sampleId)
            currentVersion.current = saved.version
            setVersion(saved.version)
            setSavedJson(JSON.stringify(sent))
            setSavedAt(new Date())
            setConflict(false)
            if (JSON.stringify(latest.current) === JSON.stringify(sent)) clearRecovery(userId, draftScope, sent)
            else {
                const stored = loadRecovery(userId, draftScope)
                if (JSON.stringify(stored?.document) === JSON.stringify(latest.current)) writeRecovery(userId, draftScope, latest.current, saved.version)
            }
        } catch (err) {
            if (err instanceof ApiError && err.status === 409) setConflict(true)
            else setError({ message: describeError(err), fieldErrors: err.fieldErrors ?? {} })
        } finally {
            inFlight.current = false
            setSaving(false)
        }
    }, [document, recovery, slug, draftScope, sampleId, userId, version])

    useEffect(() => {
        if (!dirty || dragging || saving || conflict || error || recovery) return
        const timer = setTimeout(() => save(), 1000)
        return () => clearTimeout(timer)
    }, [dirty, dragging, saving, conflict, error, recovery, save])

    function restoreRecovery() {
        if (!recovery) return null
        const restored = recovery.document
        if (recovery.baseVersion !== currentVersion.current) setConflict(true)
        setRecovery(null)
        return restored
    }
    function discardRecovery() { clearRecovery(userId, draftScope); setRecovery(null) }
    async function overwrite() {
        try { const newest = await workspaceApi.get(slug, sampleId); await save(newest.version) }
        catch (err) { setError({ message: describeError(err), fieldErrors: {} }) }
    }
    return { dirty, saving, savedAt, conflict, error, localError, recovery, save, restoreRecovery, discardRecovery, overwrite }
}
