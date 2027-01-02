import { useCallback, useEffect, useReducer, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { rememberSample, resolveSample, sampleScope } from '../workspace/sampleSelection'
import { describeError } from '../api/errors'
import { problemsApi } from '../api/problems'
import { workspaceApi } from '../api/workspace'
import { useAuth } from '../auth/useAuth'
import { Canvas } from '../workspace/Canvas'
import { ElementEditor } from '../workspace/ElementEditor'
import { initialSample } from '../workspace/firstSample'
import { inputChanges, resetInput } from '../workspace/resetInput'
import { deleteElement, updateElement } from '../workspace/editing'
import { createHistory, historyReducer } from '../workspace/history'
import { MAX_ELEMENTS, createElement } from '../workspace/model'
import { createTemplate, movePointer, normalizeDocument, TEMPLATES, HIGHLIGHTS } from '../workspace/document'
import { useWorkspaceSave } from '../hooks/useWorkspaceSave'
import { useDraftGuard } from '../hooks/useDraftGuard'
import { ConfirmDialog } from '../components/admin/ConfirmDialog'
import { Icon } from '../components/admin/Icon'
import { PageHeading } from '../components/practice/PracticeUI'
import { ProblemStartNotice } from '../components/practice/ProblemStartNotice'
import { Toast } from '../components/Toast'
import '../workspace/workspace.css'

function WorkspaceEditor({ slug, problem, workspace, sample, ids, sampleId, draftScope, onReload, onSelectSample }) {
    const { user } = useAuth()
    const [saveInitialBlank, setSaveInitialBlank] = useState(false)
    const [history, dispatch] = useReducer(historyReducer, workspace.state, (state) => {
        const initial = normalizeDocument(state)
        return createHistory(sample?.elements ? { ...initial, elements: sample.elements } : initial)
    })
    const doc = history.present
    const [selectedId, setSelectedId] = useState(null)
    const elements = doc.elements
    const [discarding, setDiscarding] = useState(false)
    const [actionError, setActionError] = useState(null)
    const [toast, setToast] = useState(null)
    const dismissToast = useCallback(() => setToast(null), [])
    const persistence = useWorkspaceSave({ userId: user.id, slug, sampleId, draftScope, workspace, document: doc, dragging: history.dragStart !== null, saveInitialBlank })
    const { dirty, saving, conflict, error: saveError, recovery } = persistence
    const [pending, setPending] = useState(null)
    useEffect(() => {
        if (pending !== null && !dirty && !saving && !conflict && !saveError) onSelectSample(pending)
    }, [pending, dirty, saving, conflict, saveError, onSelectSample])
    function switchSample(id) {
        if (!dirty && !saving) return onSelectSample(id)
        setPending(id)
        if (!saving) persistence.save()
    }
    useDraftGuard(dirty || saving)
    const selected = elements.find((e) => e.id === selectedId)
    const editing = !recovery
    const full = elements.length >= MAX_ELEMENTS
    const commit = useCallback((document) => dispatch({ type: 'document', document }), [])
    const replaceElements = useCallback((next) => commit({ ...doc, elements: next }), [commit, doc])
    const changes = history.dragStart ? null : inputChanges(elements, workspace.initialElements)
    function restoreInput() {
        try {
            const restored = resetInput(elements, changes)
            replaceElements(restored)
            if (!restored.some(e => e.id === selectedId)) setSelectedId(null)
            setActionError(null)
            setToast(current => ({ id: (current?.id ?? 0) + 1, message: 'Sample input restored. Undo to revert.' }))
        } catch (err) {
            setActionError(err.message)
        }
    }
    const removeSelected = useCallback(() => {
        if (!selectedId || !editing) return
        replaceElements(deleteElement(doc.elements, selectedId))
        setSelectedId(null)
    }, [selectedId, editing, replaceElements, doc.elements])
    const shiftPointer = useCallback((delta) => {
        if (editing && selectedId) replaceElements(movePointer(doc.elements, selectedId, delta))
    }, [editing, selectedId, replaceElements, doc.elements])

    useEffect(() => {
        function onKeyDown(event) {
            if (event.target instanceof HTMLElement && (event.target.closest('input, textarea, select, dialog') || event.target.isContentEditable)) return
            if (!editing) return
            const key = event.key.toLowerCase()
            if ((event.ctrlKey || event.metaKey) && (key === 'z' || key === 'y')) {
                event.preventDefault()
                dispatch({ type: key === 'y' || event.shiftKey ? 'redo' : 'undo' })
            } else if ((key === 'delete' || key === 'backspace') && selectedId) {
                event.preventDefault(); removeSelected()
            } else if (selected?.type === 'POINTER' && ['ArrowLeft', 'ArrowRight'].includes(event.key)) {
                event.preventDefault(); shiftPointer(event.key === 'ArrowLeft' ? -1 : 1)
            }
        }
        window.addEventListener('keydown', onKeyDown)
        return () => window.removeEventListener('keydown', onKeyDown)
    }, [editing, selected, selectedId, removeSelected, shiftPointer])
    useEffect(() => {
        function onKeyDown(event) {
            if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
                event.preventDefault()
                if (dirty && !conflict && !history.dragStart) persistence.save()
            }
        }
        window.addEventListener('keydown', onKeyDown)
        return () => window.removeEventListener('keydown', onKeyDown)
    }, [dirty, conflict, history.dragStart, persistence])

    function add(type) {
        if (full || !editing) return
        const element = createElement(type, doc.elements)
        replaceElements([...doc.elements, element]); setSelectedId(element.id)
    }
    function addTemplate(kind) {
        try {
            const next = createTemplate(kind, doc.elements)
            replaceElements(next); setSelectedId(next[doc.elements.length].id); setActionError(null)
            setToast((current) => ({ id: (current?.id ?? 0) + 1, message: `${TEMPLATES[kind]} template added` }))
        } catch (err) { setToast(null); setActionError(err.message) }
    }
    function startBlank() {
        setSelectedId(null)
        setSaveInitialBlank(true)
        replaceElements([])
    }
    function reloadSaved() { persistence.discardRecovery(); onReload() }
    let status = 'Autosave is on'
    if (recovery) status = 'Recovered draft available'
    else if (saving) status = 'Saving…'
    else if (conflict) status = 'Save conflict — review below'
    else if (saveError) status = persistence.localError ? 'Save failed — keep this page open' : 'Save failed — draft kept on this device'
    else if (dirty) status = 'Changes waiting to save'
    else if (persistence.savedAt) status = 'Canvas saved at ' + persistence.savedAt.toLocaleTimeString()
    else if (workspace.version !== null) status = 'Canvas saved · autosave is on'

    return <div className="practice-page learner-workspace">
        {toast && <Toast key={toast.id} message={toast.message} onDismiss={dismissToast} />}
        <nav className="practice-breadcrumb" aria-label="Breadcrumb"><Link to={'/problems/' + slug}>{problem.title}</Link><span>/</span><span>Workspace</span></nav>
        <PageHeading eyebrow="Give your ideas room" title="Dry-run workspace" description="Sketch your approach, trace your pointers, and pick up where you left off."><Link className="button-link secondary" to={'/problems/' + slug}><Icon name="code" size={16} />Back to editor</Link></PageHeading>
        <ProblemStartNotice slug={slug} edited={history.edited} />
        {!!ids.length && <div className="ws-examples">
            <label>Sample input
                <select value={sampleId} disabled={!!recovery || conflict || !!history.dragStart}
                    onChange={event => switchSample(Number(event.target.value))}>
                    {ids.map((id, i) => <option value={id} key={id}>Example {i + 1}</option>)}
                </select>
            </label>
            <button type="button" className="secondary" disabled={!editing || !changes || conflict || pending !== null}
                title="Restore the selected example’s input values and deleted inputs" onClick={restoreInput}>
                <Icon name="refresh" size={15} /> Reset input
            </button>
            <span className="muted" role="status">{pending !== null
                ? <>{saveError || conflict ? 'Resolve the save issue to switch.' : 'Saving before switching…'} <button type="button" className="secondary" onClick={() => setPending(null)}>Cancel switch</button></>
                : 'Each example has its own canvas.'}</span>
        </div>}
        {editing && !conflict && sample?.elements === elements && <div className="panel ws-sample ws-sample-ready">
            <span>Loaded Example {ids.indexOf(sampleId) + 1}. Double-click a value to edit it.</span>
            <button className="secondary" onClick={startBlank}>Start blank</button>
        </div>}
        <div className="ws-toolbar">
            {[['ARRAY', 'Array'], ['POINTER', 'Pointer'], ['VARIABLE', 'Variable'], ['TEXT', 'Note'], ['ARROW', 'Arrow']].map(([type, title]) => <button key={type} className="secondary" disabled={!editing || full || type === 'ARROW' && elements.filter((e) => e.type !== 'ARROW').length < 2} onClick={() => add(type)}>+ {title}</button>)}
            <button className="secondary" disabled={!editing || !history.past.length} onClick={() => dispatch({ type: 'undo' })}>Undo</button>
            <button className="secondary" disabled={!editing || !history.future.length} onClick={() => dispatch({ type: 'redo' })}>Redo</button>
            <div className="spacer" /><span className="muted ws-status" role="status">{status}</span>
            <button className="secondary" disabled={!dirty || saving} onClick={() => setDiscarding(true)}>Discard changes</button>
            <button disabled={!dirty || saving || conflict || !!recovery || !!history.dragStart} onClick={() => persistence.save()}>{saving ? 'Saving…' : 'Save now'}</button>
        </div>
        {recovery && <div className="banner warn"><strong>Unsaved work was recovered on this device.</strong><p>Restore your canvas, or keep the version saved on the server.</p><div className="banner-actions"><button onClick={() => { const recovered = persistence.restoreRecovery(); if (recovered) dispatch({ type: 'restore', document: recovered }) }}>Restore draft</button><button className="secondary" onClick={persistence.discardRecovery}>Keep server version</button></div></div>}
        {conflict && <div className="banner warn" role="alert"><strong>This workspace was changed somewhere else.</strong><p>Autosave is paused. Your draft is kept on this device.</p><div className="banner-actions"><button className="secondary" onClick={() => setDiscarding(true)}>Discard mine and load latest</button><button className="secondary" disabled={saving} onClick={persistence.overwrite}>Overwrite with my version</button></div></div>}
        {saveError && <div className="banner problem" role="alert"><strong>{saveError.message}</strong>{Object.entries(saveError.fieldErrors).slice(0, 5).map(([field, message]) => <p key={field}>{field}: {message}</p>)}<button className="secondary" disabled={saving} onClick={() => persistence.save()}>Retry save</button></div>}
        {persistence.localError && <p className="error" role="alert">Local recovery storage is unavailable. Keep this page open until the canvas has saved to the server.</p>}
        <div className="ws-workspace-help"><p className="hint">Double-click a cell, variable, or note to edit. Drag elements to move; drag empty space to pan. Applied changes autosave.</p><div className="ws-highlight-legend" aria-label="Highlight legend">{Object.entries(HIGHLIGHTS).map(([tone, label]) => <span key={tone} className={'ws-legend-' + tone}>{label}</span>)}</div></div>
        {full && <p className="hint">Workspace limit reached ({MAX_ELEMENTS} elements).</p>}
        <div className="ws-selection-row"><label className="ws-selection">Selected element<select aria-label="Selected element" value={selected?.id ?? ''} onChange={(event) => setSelectedId(event.target.value || null)}><option value="">Select on the canvas</option>{elements.map((e) => <option key={e.id} value={e.id}>{e.type.toLowerCase()}: {e.name || e.id}</option>)}</select></label>
        </div>
        <div className="ws-layout">
            <div className="ws-scroll"><Canvas elements={elements} selectedId={selectedId} onSelect={setSelectedId} readOnly={!editing} onPointerShift={shiftPointer} onApply={(updated) => replaceElements(updateElement(doc.elements, updated))} onMove={(id, x, y) => dispatch({ type: 'move', id, x, y })} onMoveStart={() => dispatch({ type: 'move-start' })} onMoveEnd={() => dispatch({ type: 'move-end' })} /></div>
            <div className="ws-sidebar">
                <section className="ws-templates" aria-label="Algorithm templates">
                    <div className="ws-templates-heading"><span>Start with a template</span><small>Add a layout to your canvas</small></div>
                    <div className="ws-template-options">{Object.entries(TEMPLATES).map(([kind, label]) => <button key={kind} type="button" className="ws-template-option" aria-label={`Add ${label} template`} title={kind === 'two-pointers' ? 'Compare from both ends' : kind === 'sliding-window' ? 'Track a moving range' : 'Narrow the search space'} disabled={!editing} onClick={() => addTemplate(kind)}>
                        <span className="ws-template-icon"><Icon name={kind === 'two-pointers' ? 'code' : kind === 'sliding-window' ? 'layers' : 'search'} size={16} /></span>
                        <span><strong>{label}</strong></span><Icon name="plus" size={14} />
                    </button>)}</div>
                    {actionError && <p className="error" role="alert">{actionError}</p>}
                </section>
            {selected && editing ? <ElementEditor key={JSON.stringify(selected)} element={selected} elements={doc.elements} onApply={(updated) => replaceElements(updateElement(doc.elements, updated))} onDelete={removeSelected} /> : <aside className="panel ws-inspector"><h2>Make it your own</h2><p className="muted">Select an element to edit its details. Double-click a value for a quick edit, or add a template to start tracing.</p></aside>}
            </div>
        </div>
        {discarding && <ConfirmDialog title="Discard workspace changes?" confirmLabel="Discard changes" cancelLabel="Keep editing" onCancel={() => setDiscarding(false)} onConfirm={reloadSaved}><p>This clears the local draft and reloads the latest saved canvas.</p></ConfirmDialog>}
    </div>
}

function SampleWorkspaces({ userId, slug }) {
    const [selected, setSelected] = useState(null)
    const [loadKey, setLoadKey] = useState(0)
    const [loaded, setLoaded] = useState({})
    const requestKey = String(selected) + ':' + loadKey
    useEffect(() => {
        let cancelled = false
        async function load() {
            const [problem, ids] = await Promise.all([problemsApi.get(slug), workspaceApi.samples(slug)])
            if (cancelled) return
            const sampleId = resolveSample(userId, slug, ids, selected)
            const workspace = await workspaceApi.get(slug, sampleId)
            if (cancelled) return
            const draftScope = sampleScope(userId, slug, ids, sampleId)
            const sample = initialSample(workspace, userId, draftScope)
            rememberSample(userId, slug, sampleId)
            setLoaded({ key: requestKey, problem, workspace, sample, sampleId, ids, draftScope })
        }
        load().catch(error => { if (!cancelled) setLoaded({ key: requestKey, error }) })
        return () => { cancelled = true }
    }, [slug, requestKey, userId, selected])
    if (loaded.key !== requestKey) return <p className="muted" role="status">Loading workspace.</p>
    if (loaded.error) return <div className="narrow"><p className="error">{describeError(loaded.error)}</p><button onClick={() => setLoadKey(key => key + 1)}>Retry workspace</button><Link to="/problems">Back to problems</Link></div>
    return <WorkspaceEditor key={requestKey} slug={slug} problem={loaded.problem} workspace={loaded.workspace}
        sample={loaded.sample} ids={loaded.ids} sampleId={loaded.sampleId} draftScope={loaded.draftScope}
        onSelectSample={setSelected} onReload={() => setLoadKey(key => key + 1)} />
}

export function WorkspacePage() {
    const { slug } = useParams()
    const { user } = useAuth()
    return <SampleWorkspaces key={user.id + ':' + slug} userId={user.id} slug={slug} />
}
