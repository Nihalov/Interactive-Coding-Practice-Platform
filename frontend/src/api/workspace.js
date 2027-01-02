import { api } from './client.js'

const SCHEMA_VERSION = 1

function endpoint(slug, sampleId) {
    const path = '/api/problems/' + encodeURIComponent(slug) + '/workspace'
    return sampleId == null ? path : path + '?sampleId=' + encodeURIComponent(sampleId)
}

export const workspaceApi = {
    samples: slug => api(endpoint(slug) + '/samples'),
    /** Returns { version, updatedAt, state: { schemaVersion, elements } }. version is null if nothing was saved yet. */
    get: (slug, sampleId) => api(endpoint(slug, sampleId)),

    save: (slug, version, document, sampleId) =>
        api(endpoint(slug, sampleId), {
            method: 'PUT',
            body: { version, state: Array.isArray(document) ? { schemaVersion: SCHEMA_VERSION, elements: document } : document },
        }),
}
