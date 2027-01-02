import { useEffect, useState } from 'react'
import { adminApi } from '../../api/admin'
import { describeError } from '../../api/errors'
import { suggestInputs, types, validateInputs } from './inputFields'
import { Icon } from './Icon'

function Preview({ input, description, fields }) {
    const [result, setResult] = useState(null)
    useEffect(() => {
        let active = true
        const timer = setTimeout(() => {
            adminApi.previewInputs({ input, description, inputs: fields })
                .then(elements => { if (active) setResult({ elements, fields, input, description }) })
                .catch(error => { if (active) setResult({ error, fields, input, description }) })
        }, 400)
        return () => { active = false; clearTimeout(timer) }
    }, [input, description, fields])
    if (result?.fields !== fields || result.input !== input || result.description !== description)
        return <p className="hint" role="status">Preparing preview…</p>
    if (result.error) return <p className="field-error" role="alert">{describeError(result.error)}</p>
    const missing = fields.some(field => !result.elements.some(e =>
        e.name === field.name || (field.type === 'MATRIX' && e.name === field.name + '0')))
    return <div className="input-preview" aria-label="Workspace preview">
        {missing && <p className="hint">The sample may not match the definition. Check the names, types and lines below. The workspace can fall back to automatic detection.</p>}
        {result.elements.map(e => <div key={e.id} className="input-preview-row">
            <strong>{e.name ?? 'Note'}</strong>
            {e.type === 'ARRAY' ? e.values.length ? e.values.map((value, i) =>
                <span key={i}><small>{i}</small><code>{String(value)}</code></span>) : <code>[]</code>
                : <code>{e.value ?? e.text}</code>}
        </div>)}
    </div>
}

export function InputConfiguration({ fields, sample, description, issue, onChange }) {
    const [expanded, setExpanded] = useState(false)
    const [custom, setCustom] = useState(null)
    const input = custom ?? sample
    const opened = expanded || !!issue
    const error = issue || validateInputs(fields)
    const suggestions = opened && !fields.length ? suggestInputs(input, description) : []
    const last = fields.at(-1)
    function update(i, patch) {
        onChange(fields.map((field, index) => index === i ? { ...field, ...patch } : field))
    }
    return <section className="input-config">
        <button type="button" className="secondary" id="problem-inputs" aria-expanded={opened}
            aria-controls="input-options" onClick={() => setExpanded(!expanded)}>
            <Icon name="layers" size={16} /> Input configuration
            <span>{fields.length ? fields.length + ' configured' : 'Automatic'} {opened ? '−' : '+'}</span>
        </button>
        <div id="input-options" hidden={!opened}>
            <p className="hint">Optional. Leave the list empty for automatic detection. Start at line 1. Only numbers and booleans can share a line. A matrix takes all remaining lines.</p>
            {fields.map((field, i) => <div className="input-param" key={i}>
                <label>Name<input aria-label={`Parameter ${i + 1} name`} placeholder="nums" maxLength={30}
                    value={field.name} onChange={e => update(i, { name: e.target.value })} /></label>
                <label>Type<select aria-label={`Parameter ${i + 1} type`} value={field.type} onChange={e => update(i, { type: e.target.value })}>
                    {types.map(type => <option key={type} value={type}>{type[0] + type.slice(1).toLowerCase()}</option>)}
                </select></label>
                <label>Line<input aria-label={`Parameter ${i + 1} line`} type="number" min="1" max="100" value={field.line}
                    onChange={e => update(i, { line: e.target.value === '' ? '' : Number(e.target.value) })} /></label>
                <button type="button" className="secondary danger" aria-label={`Remove parameter ${i + 1}`}
                    onClick={() => onChange(fields.filter((_, index) => index !== i))}><Icon name="trash" size={16} /></button>
            </div>)}
            {error && <p className="field-error" role="alert">{error}</p>}
            <div className="admin-actions">
                <button type="button" className="secondary" disabled={fields.length >= 100 || last?.type === 'MATRIX'}
                    onClick={() => onChange([...fields, { name: '', type: 'INTEGER', line: (last?.line || 0) + 1 }])}>+ Add parameter</button>
                {!!fields.length && <button type="button" className="secondary" onClick={() => onChange([])}>Use automatic detection</button>}
            </div>
            <label htmlFor="preview-stdin">Workspace preview</label>
            <p className="hint">{custom === null && sample ? 'Using the first public sample.' : 'Paste input to test the layout.'} This preview does not save or modify test cases.</p>
            <textarea id="preview-stdin" rows={3} maxLength={100000} spellCheck={false} value={input}
                placeholder={'2 7 11 15\n9'} onChange={e => setCustom(e.target.value)} />
            {custom !== null && sample && <button type="button" className="secondary" onClick={() => setCustom(null)}>Restore sample</button>}
            {!!suggestions.length && <button type="button" className="secondary" onClick={() => onChange(suggestions)}>
                Use suggested fields · {suggestions.slice(0, 4).map(f => f.name).join(', ')}{suggestions.length > 4 && '…'}
            </button>}
            {opened && !error && !!input && <Preview fields={fields} description={description} input={input} />}
        </div>
    </section>
}
