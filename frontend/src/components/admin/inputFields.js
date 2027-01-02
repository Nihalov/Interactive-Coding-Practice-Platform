export const types = ['INTEGER', 'NUMBER', 'BOOLEAN', 'STRING', 'ARRAY', 'MATRIX']
const scalar = type => types.slice(0, 3).includes(type)

export function validateInputs(fields) {
    if (fields.length > 100) return 'Use at most 100 parameters.'
    const names = new Set()
    for (const [index, field] of fields.entries()) {
        const { name, type, line } = field
        const prev = fields[index - 1]
        if (!/^[A-Za-z_]\w{0,29}$/.test(name)) return 'Parameter ' + (index + 1) + ' needs a name starting with a letter or underscore. Use up to 30 letters, digits or underscores.'
        if (names.has(name)) return 'Use a different name for the second “' + name + '”.'
        names.add(name)
        if (!types.includes(type)) return 'Choose a type for ' + name + '.'
        if (!Number.isInteger(line) || (prev ? line < prev.line || line > prev.line + 1 : line !== 1))
            return 'Start at line 1 and enter consecutive lines in order.'
        if (prev?.type === 'MATRIX') return 'A matrix uses all remaining lines. Place it last.'
        if (prev?.line === line && (!scalar(type) || !scalar(prev.type))) return 'Strings, arrays and matrices each need their own line.'
    }
    return null
}

export function suggestInputs(input, description) {
    if (!input.trim() || input.length > 32000) return []
    const lines = input.replace(/\r\n?/g, '\n').replace(/\n$/, '').split('\n')
    const hints = description.toLowerCase().split(/\bexample\b/)[0]
    const [rows, cols] = lines[0].trim().split(/\s+/)
    if (/\b(matrix|grid|rows and columns)\b/.test(hints) && /^\d+\s+\d+$/.test(lines[0].trim()) &&
        Number(rows) === lines.length - 1 && lines.slice(1).every(row => row.trim().split(/\s+/).length === Number(cols))) {
        return [{ name: 'rows', type: 'INTEGER', line: 1 }, { name: 'cols', type: 'INTEGER', line: 1 },
            { name: 'grid', type: 'MATRIX', line: 2 }]
    }
    if (lines.length > 100) return []
    const result = []
    const names = new Set()
    function add(base, type, line) {
        let name = base
        for (let n = 2; names.has(name); n++) name = base.slice(0, 27) + n
        names.add(name)
        result.push({ name, type, line })
    }
    lines.forEach((raw, i) => {
        const match = /^([A-Za-z_]\w{0,29})\s*=\s*(.*)$/.exec(raw.trim())
        const value = match?.[2] ?? raw.trim()
        const tokens = value.split(/[,\s]+/)
        const numbers = tokens.every(t => /^-?(0|[1-9]\d*)(\.\d+)?$/.test(t))
        if (!match && numbers && tokens.length === 2 && /\btwo (integers|numbers)\b/.test(hints)) {
            tokens.forEach((t, k) => add(k ? 'b' : 'a', t.includes('.') ? 'NUMBER' : 'INTEGER', i + 1))
            return
        }
        let type = 'STRING'
        let name = 's'
        if (/^\[\[/.test(value) && i === lines.length - 1) {
            type = 'MATRIX'
            name = 'grid'
        } else if ((value.startsWith('[') && value.endsWith(']') && !hints.includes('bracket')) ||
            (numbers && (tokens.length > 1 || (lines.length === 1 && hints.includes('array'))))) {
            type = 'ARRAY'
            name = 'nums'
        } else if (numbers && !/numeric string|string of digits/.test(hints)) {
            type = value.includes('.') ? 'NUMBER' : 'INTEGER'
            name = i > 0 && i === lines.length - 1 && hints.includes('target') ? 'target' : 'n'
        } else if (/^(true|false)$/.test(value)) {
            type = 'BOOLEAN'
            name = 'flag'
        }
        add(match?.[1] ?? name, type, i + 1)
    })
    return validateInputs(result) ? [] : result
}
