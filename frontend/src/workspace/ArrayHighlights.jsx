import { useState } from 'react'
import { addHighlight, HIGHLIGHTS } from './document'

export function ArrayHighlights({ element, onApply, disabled }) {
    const [from, setFrom] = useState('0')
    const [to, setTo] = useState('0')
    const [tone, setTone] = useState('compare')
    const [label, setLabel] = useState('')
    const [error, setError] = useState(null)
    function highlight() {
        try { onApply(addHighlight(element, Number(from), Number(to), tone, label)); setError(null) }
        catch (err) { setError(err.message) }
    }
    return <section className="ws-highlight-tools" aria-label="Array highlights">
        <h3>Highlight a range</h3>
        <div className="ws-range-inputs"><label>From index<input type="number" aria-label="Highlight start index" min={0} max={element.values.length - 1} value={from} onChange={(event) => setFrom(event.target.value)} /></label><label>To index<input type="number" aria-label="Highlight end index" min={0} max={element.values.length - 1} value={to} onChange={(event) => setTo(event.target.value)} /></label></div>
        <label>Meaning<select aria-label="Highlight meaning" value={tone} onChange={(event) => setTone(event.target.value)}>{Object.entries(HIGHLIGHTS).map(([value, text]) => <option key={value} value={value}>{text}</option>)}</select></label>
        <label>Label (optional)<input maxLength={50} value={label} onChange={(event) => setLabel(event.target.value)} /></label>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="secondary" type="button" disabled={disabled || !element.values.length || from === '' || to === ''} onClick={highlight}>Highlight range</button>
        {(element.highlights?.length ?? 0) > 0 && <button type="button" className="link-button" disabled={disabled} onClick={() => onApply({ ...element, highlights: [] })}>Clear highlights</button>}
        {disabled && <p className="hint">Apply your pending edits before highlighting.</p>}
    </section>
}
