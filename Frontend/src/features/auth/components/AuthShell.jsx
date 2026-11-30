import React, { useEffect, useState } from 'react'
import { Aurora, Brand, Icon, ScoreRing, Sparkle } from '../../../components/ui'

const DEMO_QUESTIONS = [
    'Walk me through how you would design a rate limiter.',
    'Tell me about a time you disagreed with a teammate.',
    'How does React decide when to re-render?',
    'What trade-offs did you make in your last project?',
]

const DEMO_SCORES = [ 86, 72, 91, 64 ]

// Types the question out letter by letter. Remounted (via key) for each new one.
const Typer = ({ text }) => {
    const [ n, setN ] = useState(0)
    useEffect(() => {
        const t = setInterval(() => setN(v => (v >= text.length ? v : v + 1)), 28)
        return () => clearInterval(t)
    }, [ text ])
    return <>{text.slice(0, n)}<span className="caret" /></>
}

// Live, looping preview of what a report looks like, shown beside the form.
const PreviewCard = () => {
    const [ i, setI ] = useState(0)

    useEffect(() => {
        const next = setTimeout(() => setI(v => (v + 1) % DEMO_QUESTIONS.length), 4200)
        return () => clearTimeout(next)
    }, [ i ])

    return (
        <div className="auth-preview" aria-hidden="true">
            <div className="auth-preview__card">
                <div className="auth-preview__head">
                    <span className="auth-preview__dots"><i /><i /><i /></span>
                    <span className="mono">report.preview</span>
                </div>
                <div className="auth-preview__body">
                    <ScoreRing key={i} score={DEMO_SCORES[ i ]} size={112} stroke={11} />
                    <div className="auth-preview__meta">
                        <span className="auth-preview__kicker">Likely question</span>
                        <p className="auth-preview__q"><Typer key={i} text={DEMO_QUESTIONS[ i ]} /></p>
                        <div className="auth-preview__chips">
                            <span className="chip chip--high">System design</span>
                            <span className="chip chip--medium">Docker</span>
                            <span className="chip chip--low">SQL</span>
                        </div>
                    </div>
                </div>
            </div>
            <div className="auth-preview__float auth-preview__float--a"><Icon name="map" size={14} /> 7-day prep plan</div>
            <div className="auth-preview__float auth-preview__float--b"><Icon name="download" size={14} /> Tailored resume PDF</div>
        </div>
    )
}

const AuthShell = ({ title, subtitle, children, footer }) => (
    <div className="auth-page">
        <Aurora />
        <section className="auth-hero">
            <Brand />
            <div className="auth-hero__copy rise">
                <span className="eyebrow"><Sparkle size={12} /> AI interview coach</span>
                <h1>Walk into every interview <span className="shimmer-text">already prepared.</span></h1>
                <p>Drop in your resume and the job description. Get your match score, the questions you'll likely face with model answers, your skill gaps and a day-by-day plan.</p>
            </div>
            <PreviewCard />
        </section>

        <section className="auth-panel">
            <div className="auth-card rise" style={{ '--i': 2 }}>
                <div className="auth-card__mobile-brand"><Brand /></div>
                <h2>{title}</h2>
                <p className="auth-card__sub">{subtitle}</p>
                {children}
                <div className="auth-card__footer">{footer}</div>
            </div>
        </section>
    </div>
)

export default AuthShell
