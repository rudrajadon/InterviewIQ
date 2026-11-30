import React, { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'

// ── Icons (inline, stroke = currentColor) ─────────────────────────────────────
const paths = {
    code: <><polyline points="16 18 22 12 16 6" /><polyline points="8 6 2 12 8 18" /></>,
    chat: <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />,
    map: <><polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6" /><line x1="8" y1="2" x2="8" y2="18" /><line x1="16" y1="6" x2="16" y2="22" /></>,
    briefcase: <><rect x="2" y="7" width="20" height="14" rx="2" /><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" /></>,
    user: <><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="12" cy="7" r="4" /></>,
    upload: <><polyline points="16 16 12 12 8 16" /><line x1="12" y1="12" x2="12" y2="21" /><path d="M20.39 18.39A5 5 0 0 0 18 9h-1.26A8 8 0 1 0 3 16.3" /></>,
    file: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /></>,
    x: <><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></>,
    check: <polyline points="20 6 9 17 4 12" />,
    chevron: <polyline points="6 9 12 15 18 9" />,
    arrowLeft: <><line x1="19" y1="12" x2="5" y2="12" /><polyline points="12 19 5 12 12 5" /></>,
    arrowRight: <><line x1="5" y1="12" x2="19" y2="12" /><polyline points="12 5 19 12 12 19" /></>,
    download: <><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" /></>,
    logout: <><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><polyline points="16 17 21 12 16 7" /><line x1="21" y1="12" x2="9" y2="12" /></>,
    copy: <><rect x="9" y="9" width="13" height="13" rx="2" /><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" /></>,
    target: <><circle cx="12" cy="12" r="10" /><circle cx="12" cy="12" r="6" /><circle cx="12" cy="12" r="2" /></>,
    bolt: <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />,
    eye: <><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" /></>,
    eyeOff: <><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" /><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" /><line x1="1" y1="1" x2="23" y2="23" /></>,
    mail: <><rect x="2" y="4" width="20" height="16" rx="2" /><polyline points="22 6 12 13 2 6" /></>,
    lock: <><rect x="3" y="11" width="18" height="11" rx="2" /><path d="M7 11V7a5 5 0 0 1 10 0v4" /></>,
    clock: <><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></>,
    flag: <><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" /><line x1="4" y1="22" x2="4" y2="15" /></>,
    plus: <><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></>,
    layers: <><polygon points="12 2 2 7 12 12 22 7 12 2" /><polyline points="2 17 12 22 22 17" /><polyline points="2 12 12 17 22 12" /></>,
}

export const Icon = ({ name, size = 18, strokeWidth = 2, ...rest }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...rest}>
        {paths[ name ]}
    </svg>
)

export const Sparkle = ({ size = 16, ...rest }) => (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...rest}>
        <path d="M10.6 17.8 11.5 15.8c.8-1.8 2.2-3.2 3.9-4l2.4-1.1c.8-.3.8-1.5 0-1.8l-2.3-1c-1.8-.8-3.2-2.3-4-4.1L10.6 1.6c-.3-.8-1.4-.8-1.8 0L8 3.8c-.8 1.8-2.2 3.3-4 4.1l-2.3 1c-.8.3-.8 1.5 0 1.8L4 11.8c1.8.8 3.2 2.2 4 4l.9 2c.3.8 1.4.8 1.7 0ZM19.4 22.7l.2-.6c.4-1 1.2-1.8 2.2-2.2l.8-.4c.4-.2.4-.8 0-1l-.7-.3c-1-.5-1.8-1.3-2.3-2.3l-.2-.6c-.2-.4-.8-.4-1 0l-.2.6c-.4 1-1.2 1.9-2.3 2.3l-.7.3c-.4.2-.4.8 0 1l.8.4c1 .4 1.8 1.2 2.2 2.2l.2.6c.2.4.8.4 1 0Z" />
    </svg>
)

export const Aurora = () => (
    <div className="aurora" aria-hidden="true"><span /><span /><span /></div>
)

export const Brand = ({ to = '/' }) => (
    <Link to={to} className="brand">
        <span className="brand__mark" aria-hidden="true">iq</span>
        <span>Interview<b>IQ</b></span>
    </Link>
)

export const PageLoader = ({ label = 'Loading…' }) => (
    <main className="page-loader">
        <Aurora />
        <div className="page-loader__inner">
            <div className="page-loader__orb"><span className="spinner" /></div>
            <p>{label}</p>
        </div>
    </main>
)

export const Toast = ({ toast }) => {
    if (!toast) return null
    return (
        <div key={toast.id} className={`toast ${toast.type === 'error' ? 'toast--error' : ''}`} role="status">
            <span className="toast__dot" />
            {toast.message}
        </div>
    )
}

export const useToast = () => {
    const [ toast, setToast ] = useState(null)
    const timer = useRef()
    const show = (message, type = 'success') => {
        clearTimeout(timer.current)
        setToast({ message, type, id: Date.now() })
        timer.current = setTimeout(() => setToast(null), 3200)
    }
    useEffect(() => () => clearTimeout(timer.current), [])
    return [ toast, show ]
}

// Animates a number from 0 to `target` with an ease-out curve.
export const useCountUp = (target, duration = 1400) => {
    const [ value, setValue ] = useState(0)
    useEffect(() => {
        const end = Number(target) || 0
        const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
        const total = reduced ? 1 : duration
        let raf
        const start = performance.now()
        const tick = (now) => {
            const t = Math.min(1, (now - start) / total)
            const eased = 1 - Math.pow(1 - t, 4)
            setValue(Math.round(end * eased))
            if (t < 1) raf = requestAnimationFrame(tick)
        }
        raf = requestAnimationFrame(tick)
        return () => cancelAnimationFrame(raf)
    }, [ target, duration ])
    return value
}

// Sets data-visible (an attribute React never overwrites) on every .reveal inside the container when it scrolls into view.
export const useReveal = (deps = []) => {
    const ref = useRef(null)
    useEffect(() => {
        const root = ref.current
        if (!root) return
        const items = root.querySelectorAll('.reveal:not([data-visible])')
        if (!('IntersectionObserver' in window)) {
            items.forEach(el => el.setAttribute('data-visible', ''))
            return
        }
        const io = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.setAttribute('data-visible', '')
                    io.unobserve(entry.target)
                }
            })
        }, { threshold: 0.08 })
        items.forEach(el => io.observe(el))
        return () => io.disconnect()
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, deps)
    return ref
}

export const scoreTone = (score) => (score >= 80 ? 'high' : score >= 60 ? 'mid' : 'low')

const TONE_COLORS = {
    high: [ '#18b27a', '#b6f24c' ],
    mid: [ '#f2a20c', '#ffd166' ],
    low: [ '#ff5d4f', '#ff9a76' ],
}

// Gradient ring that fills up and counts to the score.
export const ScoreRing = ({ score = 0, size = 160, stroke = 14, animate = true, label = true, tone: toneOverride }) => {
    const shown = useCountUp(animate ? score : 0, 1600)
    const value = animate ? shown : score
    const r = (size - stroke) / 2
    const c = 2 * Math.PI * r
    const tone = toneOverride || scoreTone(score)
    const [ from, to ] = TONE_COLORS[ tone ]
    const gid = `ring-${tone}-${size}`
    return (
        <div className={`score-ring score-ring--${tone}`} style={{ width: size, height: size }}>
            <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
                <defs>
                    <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
                        <stop offset="0%" stopColor={from} />
                        <stop offset="100%" stopColor={to} />
                    </linearGradient>
                </defs>
                <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(20,24,15,0.08)" strokeWidth={stroke} />
                <circle
                    cx={size / 2} cy={size / 2} r={r} fill="none"
                    stroke={`url(#${gid})`} strokeWidth={stroke} strokeLinecap="round"
                    strokeDasharray={c}
                    strokeDashoffset={c - (c * value) / 100}
                    transform={`rotate(-90 ${size / 2} ${size / 2})`}
                />
            </svg>
            {label && (
                <div className="score-ring__label">
                    <span className="score-ring__value">{value}<small>%</small></span>
                </div>
            )}
        </div>
    )
}

export const timeAgo = (date) => {
    const then = new Date(date).getTime()
    if (!then) return ''
    const s = Math.round((Date.now() - then) / 1000)
    if (s < 60) return 'just now'
    const m = Math.round(s / 60)
    if (m < 60) return `${m} min ago`
    const h = Math.round(m / 60)
    if (h < 24) return `${h} hr${h > 1 ? 's' : ''} ago`
    const d = Math.round(h / 24)
    if (d < 7) return `${d} day${d > 1 ? 's' : ''} ago`
    return new Date(date).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })
}
