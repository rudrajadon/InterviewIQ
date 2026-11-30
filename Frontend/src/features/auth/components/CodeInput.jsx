import React, { useRef, useState } from 'react'

// Six single-digit boxes. Typing moves forward, Backspace moves back, and
// pasting a whole code (or the phone's one-time-code autofill) fills them all.
// To clear it, remount it with a new key.
const CodeInput = ({ onChange, onComplete, disabled, invalid }) => {
    const refs = useRef([])
    const [ digits, setDigits ] = useState([ '', '', '', '', '', '' ])

    const commit = (next, focusAt) => {
        setDigits(next)
        const code = next.join('')
        onChange?.(code)
        if (focusAt != null) refs.current[ Math.max(0, Math.min(focusAt, 5)) ]?.focus()
        if (code.length === 6) onComplete?.(code)
    }

    const fill = (start, text) => {
        const clean = text.replace(/\D/g, '')
        if (!clean) return
        const next = digits.slice()
        let i = start
        for (const ch of clean) {
            if (i > 5) break
            next[ i++ ] = ch
        }
        commit(next, i)
    }

    const onKeyDown = (i, e) => {
        if (e.key === 'Backspace') {
            e.preventDefault()
            const next = digits.slice()
            if (next[ i ]) {
                next[ i ] = ''
                commit(next, i)
            } else if (i > 0) {
                next[ i - 1 ] = ''
                commit(next, i - 1)
            }
        } else if (e.key === 'ArrowLeft') refs.current[ i - 1 ]?.focus()
        else if (e.key === 'ArrowRight') refs.current[ i + 1 ]?.focus()
    }

    return (
        <div className={`code-input ${invalid ? 'code-input--invalid' : ''}`} role="group" aria-label="6-digit code">
            {digits.map((d, i) => (
                <input
                    key={i}
                    ref={el => (refs.current[ i ] = el)}
                    value={d}
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    autoComplete={i === 0 ? 'one-time-code' : 'off'}
                    aria-label={`Digit ${i + 1}`}
                    disabled={disabled}
                    autoFocus={i === 0}
                    className={d ? 'filled' : ''}
                    onChange={(e) => {
                        const v = e.target.value
                        if (!v) return
                        // a single box can receive the whole code from autofill
                        fill(i, v.length > 1 && v.startsWith(d) ? v.slice(d.length) : v)
                    }}
                    onPaste={(e) => { e.preventDefault(); fill(0, e.clipboardData.getData('text')) }}
                    onKeyDown={(e) => onKeyDown(i, e)}
                    onFocus={(e) => e.target.select()}
                />
            ))}
        </div>
    )
}

export default CodeInput
