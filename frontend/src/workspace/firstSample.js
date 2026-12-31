import { loadRecovery } from './document.js'

// Keep the saved document separate so initial elements go through normal autosave.
export function initialSample(workspace, userId, slug) {
    if (workspace.version !== null || workspace.state.elements.length ||
        workspace.state.steps?.length || !workspace.initialElements?.length ||
        loadRecovery(userId, slug)) return null
    return { elements: workspace.initialElements }
}
