import { useEffect, useMemo, useRef, useState } from 'react'
import { InlineValueEditor } from './InlineValueEditor'
import { HIGHLIGHTS } from './document'
import {
    CELL_H,
    CELL_W,
    NOTE_LINE_H,
    arrowEndpoints,
    computeLayout,
    shorten,
} from './model'

const DRAW_ORDER = { ARROW: 0, ARRAY: 1, VARIABLE: 2, TEXT: 3, POINTER: 4 }

function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value))
}

function ArrayShape({ element, box, onEdit, readOnly }) {
    const values = element.values ?? []
    return (
        <>
            {values.length === 0 && (
                <>
                    <rect className="ws-shape ws-empty" x={box.x} y={box.y} width={CELL_W} height={CELL_H} rx={4} />
                    <text
                        className="ws-index"
                        x={box.x + CELL_W / 2}
                        y={box.y + CELL_H / 2}
                        textAnchor="middle"
                        dominantBaseline="central"
                    >
                        empty
                    </text>
                </>
            )}
            {values.map((value, i) => {
                const left = box.x + i * CELL_W
                return (
                    <g key={i} role={readOnly ? undefined : 'button'} tabIndex={readOnly ? undefined : 0}
                        aria-label={`${element.name || 'Array'} cell ${i}: ${String(value)}${readOnly ? '' : '. Edit value'}`}
                        onDoubleClick={(event) => { event.stopPropagation(); if (!readOnly) onEdit(i) }}
                        onKeyDown={(event) => { if (event.key === 'Enter' && !readOnly) { event.preventDefault(); event.stopPropagation(); onEdit(i) } }}>
                        <title>{`${String(value)}${(element.highlights ?? []).filter((h) => i >= h.from && i <= h.to).map((h) => ` · ${h.label || HIGHLIGHTS[h.tone]}`).join('')}`}</title>
                        <rect className={`ws-shape ${(element.highlights ?? []).filter((h) => i >= h.from && i <= h.to).map((h) => `ws-highlight-${h.tone}`).at(-1) || ''}`} x={left} y={box.y} width={CELL_W} height={CELL_H} />
                        <text
                            className="ws-value"
                            x={left + CELL_W / 2}
                            y={box.y + CELL_H / 2}
                            textAnchor="middle"
                            dominantBaseline="central"
                        >
                            {shorten(value, 6)}
                        </text>
                        <text className="ws-index" x={left + CELL_W / 2} y={box.y + CELL_H + 14} textAnchor="middle">
                            {i}
                        </text>
                    </g>
                )
            })}
            {(element.highlights ?? []).map((h, i) => <text key={i} className={`ws-range-label ws-tone-${h.tone}`} x={box.x + h.from * CELL_W + 4} y={box.y + CELL_H + 33 + i * 16}>{shorten(h.label || HIGHLIGHTS[h.tone], 40)}</text>)}
            {element.name && (
                <text
                    className="ws-name"
                    x={box.x - 10}
                    y={box.y + CELL_H / 2}
                    textAnchor="end"
                    dominantBaseline="central"
                >
                    {shorten(element.name, 16)}
                </text>
            )}
        </>
    )
}

function PointerShape({ element, box }) {
    const cx = box.x + box.w / 2
    // Bound pointers point at their cell; free ones show a short arrow pointing down
    const tipY = box.bound ? box.tipY : box.y + box.h + 12
    return (
        <>
            <line
                className="ws-pointer-line"
                x1={cx}
                y1={box.y + box.h}
                x2={cx}
                y2={tipY}
                markerEnd="url(#ws-pointerhead)"
            />
            <rect className="ws-shape ws-pointer" x={box.x} y={box.y} width={box.w} height={box.h} rx={12} />
            <text
                className="ws-pointer-text"
                x={cx}
                y={box.y + box.h / 2}
                textAnchor="middle"
                dominantBaseline="central"
            >
                {element.name}
            </text>
        </>
    )
}

function VariableShape({ element, box }) {
    return (
        <>
            <rect className="ws-shape ws-variable" x={box.x} y={box.y} width={box.w} height={box.h} rx={8} />
            <text className="ws-name" x={box.x + 10} y={box.y + box.h / 2} dominantBaseline="central">
                {shorten(element.name, 10)}
            </text>
            <text
                className="ws-value"
                x={box.x + box.w - 10}
                y={box.y + box.h / 2}
                textAnchor="end"
                dominantBaseline="central"
            >
                {shorten(element.value, 12)}
            </text>
        </>
    )
}

function NoteShape({ box }) {
    return (
        <>
            <rect className="ws-shape ws-note" x={box.x} y={box.y} width={box.w} height={box.h} rx={4} />
            {box.lines.map((line, i) => (
                <text
                    key={i}
                    className="ws-note-text"
                    x={box.x + 10}
                    y={box.y + 8 + (i + 0.5) * NOTE_LINE_H}
                    dominantBaseline="central"
                >
                    {line}
                </text>
            ))}
        </>
    )
}

function ArrowShape({ element, boxes }) {
    const points = arrowEndpoints(element, boxes)
    if (!points) return null
    const { from, to } = points
    const midX = (from.x + to.x) / 2
    const midY = (from.y + to.y) / 2
    return (
        <>
            {/* A wide invisible line makes the thin arrow easy to click */}
            <line className="ws-hit" x1={from.x} y1={from.y} x2={to.x} y2={to.y} />
            <line
                className="ws-arrow"
                x1={from.x}
                y1={from.y}
                x2={to.x}
                y2={to.y}
                markerEnd="url(#ws-arrowhead)"
            />
            {element.label && (
                <text className="ws-arrow-label" x={midX} y={midY - 6} textAnchor="middle">
                    {shorten(element.label, 24)}
                </text>
            )}
        </>
    )
}

function fittedView(boxes, screen, maxZoom) {
    if (!boxes.size) return { x: 0, y: 0, zoom: 1 }
    const list = [...boxes.values()]
    const x = Math.min(...list.map((b) => b.x)) - 120
    const y = Math.min(...list.map((b) => b.y)) - 60
    const width = Math.max(...list.map((b) => b.x + b.w)) - x + 40
    const height = Math.max(...list.map((b) => b.y + b.h)) - y + 60
    return { x, y, zoom: clamp(Math.min(screen.width / width, screen.height / height), 0.03, maxZoom) }
}

export function Canvas({ elements, selectedId, onSelect, onMove, onMoveStart, onMoveEnd, onApply, onPointerShift, readOnly = false }) {
    const svgRef = useRef(null)
    const dragRef = useRef(null)
    const [editing, setEditing] = useState(null)
    const [view, setView] = useState({ x: 0, y: 0, zoom: 1 })
    const [screen, setScreen] = useState({ width: 900, height: 480 })
    const boxes = useMemo(() => computeLayout(elements), [elements])
    const initialBoxes = useRef(elements.some(e => e.id.startsWith('input-')) ? boxes : null)
    const pointer = elements.find((element) => element.id === selectedId && element.type === 'POINTER' && element.targetElementId)
    const pointerArray = pointer && elements.find((element) => element.id === pointer.targetElementId && element.type === 'ARRAY')
    const edited = editing && elements.find((e) => e.id === editing.id)
    useEffect(() => {
        const observer = new ResizeObserver(([entry]) => {
            const { width, height } = entry.contentRect
            if (!width || !height) return
            setScreen({ width, height })
            if (initialBoxes.current) {
                setView(fittedView(initialBoxes.current, { width, height }, 1))
                initialBoxes.current = null
            }
        })
        observer.observe(svgRef.current)
        return () => observer.disconnect()
    }, [])
    function zoomBy(factor) {
        setView((old) => {
            const zoom = clamp(old.zoom * factor, 0.03, 3)
            return { x: old.x + screen.width / old.zoom / 2 - screen.width / zoom / 2, y: old.y + screen.height / old.zoom / 2 - screen.height / zoom / 2, zoom }
        })
    }
    function fit() {
        setView(fittedView(boxes, screen, 2))
    }

    // Arrows go underneath, pointers on top. filter() makes a copy, so sort() never touches the state.
    const ordered = useMemo(
        () =>
            elements
                .filter((e) => Object.hasOwn(DRAW_ORDER, e.type))
                .sort((a, b) => DRAW_ORDER[a.type] - DRAW_ORDER[b.type]),
        [elements],
    )

    // Screen position -> canvas position (correct even when the page or the canvas is scrolled)
    function toCanvasPoint(event) {
        const svg = svgRef.current
        const point = svg.createSVGPoint()
        point.x = event.clientX
        point.y = event.clientY
        return point.matrixTransform(svg.getScreenCTM().inverse())
    }

    function startDrag(event, element, box) {
        if (readOnly || editing) return
        if (event.button !== 0) return
        event.stopPropagation()
        onSelect(element.id)
        if (element.type === 'ARROW' || !box || box.bound) {
            return
        }
        const point = toCanvasPoint(event)
        dragRef.current = { id: element.id, offsetX: point.x - element.x, offsetY: point.y - element.y, startX: event.clientX, startY: event.clientY, started: false }
    }

    function handleMove(event) {
        const drag = dragRef.current
        if (!drag) return
        if (drag.pan) {
            setView({ ...drag.view, x: drag.view.x - (event.clientX - drag.x) / drag.view.zoom, y: drag.view.y - (event.clientY - drag.y) / drag.view.zoom })
            return
        }
        if (!drag.started) {
            if (Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) < 3) return
            drag.started = true
            onMoveStart()
            svgRef.current.setPointerCapture(event.pointerId)
        }
        const point = toCanvasPoint(event)
        onMove(
            drag.id,
            clamp(Math.round(point.x - drag.offsetX), -100000, 100000),
            clamp(Math.round(point.y - drag.offsetY), -100000, 100000),
        )
    }

    function endDrag() {
        if (!dragRef.current) return
        const moved = dragRef.current.started
        dragRef.current = null
        if (moved) onMoveEnd()
    }

    return (
        <div className="ws-canvas">
        <div className="ws-view-controls" aria-label="Canvas view controls">
            {pointer && pointerArray ? <div className="ws-pointer-controls" role="group" aria-label="Selected pointer controls">
                <span className="ws-pointer-position" title={`${pointer.name}: index ${pointer.index}`}>{pointer.name}: index {pointer.index}</span>
                <button className="secondary" type="button" aria-label="Move pointer left" disabled={readOnly || pointer.index <= 0} onClick={() => onPointerShift(-1)}>←</button>
                <button className="secondary" type="button" aria-label="Move pointer right" disabled={readOnly || pointer.index >= pointerArray.values.length - 1} onClick={() => onPointerShift(1)}>→</button>
                <span className="ws-pointer-shortcut">or use ← / → keys</span>
            </div> : <span className="ws-pan-hint">Drag empty space to pan</span>}
            <div className="ws-zoom-controls">
            <button className="secondary" type="button" onClick={() => zoomBy(1 / 1.2)} aria-label="Zoom out">−</button>
            <output aria-label="Canvas zoom">{Math.round(view.zoom * 100)}%</output>
            <button className="secondary" type="button" onClick={() => zoomBy(1.2)} aria-label="Zoom in">+</button>
            <button className="secondary" type="button" onClick={fit}>Fit to screen</button>
            </div>
        </div>
        <svg
            ref={svgRef}
            className="ws-svg"
            viewBox={`${view.x} ${view.y} ${screen.width / view.zoom} ${screen.height / view.zoom}`}
            aria-label="Dry-run workspace"
            onPointerMove={handleMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
            onLostPointerCapture={endDrag}
        >
            <defs>
                <marker
                    id="ws-arrowhead"
                    viewBox="0 0 10 10"
                    refX="9"
                    refY="5"
                    markerWidth="8"
                    markerHeight="8"
                    orient="auto-start-reverse"
                >
                    <path d="M 0 0 L 10 5 L 0 10 z" className="ws-arrowhead" />
                </marker>
                <marker
                    id="ws-pointerhead"
                    viewBox="0 0 10 10"
                    refX="9"
                    refY="5"
                    markerWidth="8"
                    markerHeight="8"
                    orient="auto-start-reverse"
                >
                    <path d="M 0 0 L 10 5 L 0 10 z" className="ws-pointerhead" />
                </marker>
                <pattern id="ws-grid" width="40" height="40" patternUnits="userSpaceOnUse">
                    <path d="M 40 0 L 0 0 0 40" className="ws-grid-line" fill="none" />
                </pattern>
            </defs>

            {/* Clicking the empty background clears the selection */}
            <rect x={view.x} y={view.y} width={screen.width / view.zoom} height={screen.height / view.zoom} fill="url(#ws-grid)" onPointerDown={(event) => {
                if (event.button !== 0 || editing) return
                onSelect(null)
                dragRef.current = { pan: true, view, x: event.clientX, y: event.clientY }
                svgRef.current.setPointerCapture(event.pointerId)
            }} />


            {ordered.map((element) => {
                const box = boxes.get(element.id)
                const isArrow = element.type === 'ARROW'
                if (!isArrow && !box) return null

                const draggable = !isArrow && !box.bound
                const classes = ['ws-el', element.type.toLowerCase()]
                if (draggable) classes.push('draggable')
                if (element.id === selectedId) classes.push('selected')

                return (
                    <g key={element.id} className={classes.join(' ')} onPointerDown={(e) => startDrag(e, element, box)}
                        onClick={() => onSelect(element.id)}
                        onDoubleClick={() => { if (!readOnly && ['VARIABLE', 'TEXT'].includes(element.type)) setEditing({ id: element.id }) }}>
                        {element.type === 'ARRAY' && <ArrayShape element={element} box={box} readOnly={readOnly} onEdit={(index) => setEditing({ id: element.id, index })} />}
                        {element.type === 'VARIABLE' && <VariableShape element={element} box={box} />}
                        {element.type === 'TEXT' && <NoteShape box={box} />}
                        {element.type === 'POINTER' && <PointerShape element={element} box={box} />}
                        {isArrow && <ArrowShape element={element} boxes={boxes} />}
                    </g>
                )
            })}
        </svg>
        {elements.length === 0 && <div className="ws-empty-guide"><strong>Empty workspace</strong><span>Add an array, pointer, variable, or note using the toolbar. Try an algorithm template to start with a ready-made layout.</span></div>}
        {edited && !readOnly && <InlineValueEditor key={`${edited.id}:${editing.index}`} element={edited} index={editing.index}
            position={{ left: clamp((boxes.get(edited.id).x + (edited.type === 'ARRAY' ? editing.index * CELL_W : 0) - view.x) * view.zoom, 8, Math.max(8, screen.width - 300)), top: clamp((boxes.get(edited.id).y + boxes.get(edited.id).h - view.y) * view.zoom + 55, 50, Math.max(50, screen.height - 160)) }}
            onApply={onApply} onClose={() => setEditing(null)} />}
        </div>
    )
}
