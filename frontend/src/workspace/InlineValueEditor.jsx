import { useState } from 'react'
import { useDraftGuard } from '../hooks/useDraftGuard'
import { parseCell } from './document'

export function InlineValueEditor({ element, index, position, onApply, onClose }) {
    const cell = element.type === 'ARRAY'
    const initial = cell ? JSON.stringify(element.values[index]) : element.type === 'TEXT' ? element.text : element.value
    const [value, setValue] = useState(initial)
    const [error, setError] = useState(null)
    useDraftGuard(value !== initial)
    const label = cell ? `Edit ${element.name || 'array'} cell ${index}` : `Edit ${element.name || 'note'} value`
    function submit(event) {
        event.preventDefault()
        try {
            let updated
            if (cell) {
                const values = [...element.values]
                values[index] = parseCell(value)
                updated = { ...element, values }
            } else if (element.type === 'TEXT') updated = { ...element, text: value.slice(0, 2000) }
            else {
                if (!value.trim() || value.length > 200) throw new Error('Enter a value between 1 and 200 characters.')
                updated = { ...element, value }
            }
            onApply(updated)
            onClose()
        } catch (err) { setError(err.message) }
    }
    return <div className="ws-inline-host" style={position} onPointerDown={(event) => event.stopPropagation()}>
        <form className="ws-inline-editor" onSubmit={submit} aria-label={label} onKeyDown={(event) => {
            event.stopPropagation()
            if (event.key === 'Escape') { event.preventDefault(); onClose() }
        }}>
            <label>{label}{element.type === 'TEXT' ? <textarea autoFocus value={value} maxLength={2000} onChange={(event) => setValue(event.target.value)} /> : <input autoFocus value={value} maxLength={cell ? 202 : 200} onChange={(event) => setValue(event.target.value)} />}</label>
            {error && <span className="error" role="alert">{error}</span>}
            <div><button type="submit">Apply</button><button className="secondary" type="button" onClick={onClose}>Cancel</button></div>
        </form>
    </div>
}
