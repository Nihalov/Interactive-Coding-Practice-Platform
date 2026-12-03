import { useEffect, useState } from 'react'
import { Icon } from './admin/Icon'

export function Toast({ message, onDismiss }) {
    const [hovered, setHovered] = useState(false)
    const [focused, setFocused] = useState(false)
    useEffect(() => {
        if (hovered || focused) return
        const timer = setTimeout(onDismiss, 3500)
        return () => clearTimeout(timer)
    }, [hovered, focused, onDismiss])

    return <div className="workspace-toast" onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}
        onFocusCapture={() => setFocused(true)} onBlurCapture={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false) }}>
        <span className="workspace-toast-icon"><Icon name="check" size={19} /></span>
        <div role="status" aria-live="polite" aria-atomic="true"><strong>{message}</strong><span>Ready to edit on your canvas.</span></div>
        <button type="button" className="workspace-toast-close" aria-label="Dismiss notification" onClick={onDismiss}><Icon name="close" size={16} /></button>
    </div>
}
