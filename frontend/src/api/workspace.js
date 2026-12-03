import { api } from './client.js'

const SCHEMA_VERSION = 1

export const workspaceApi = {
    /** Returns { version, updatedAt, state: { schemaVersion, elements } }. version is null if nothing was saved yet. */
    get: (slug) => api(`/api/problems/${encodeURIComponent(slug)}/workspace`),

    save: (slug, version, document) =>
        api(`/api/problems/${encodeURIComponent(slug)}/workspace`, {
            method: 'PUT',
            body: { version, state: Array.isArray(document) ? { schemaVersion: SCHEMA_VERSION, elements: document } : document },
        }),
}
