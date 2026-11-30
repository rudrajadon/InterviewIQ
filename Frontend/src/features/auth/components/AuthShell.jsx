import React, { useEffect, useState } from 'react'
import { Brand, ScoreRing } from '../../../components/ui'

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
                <div className="auth-preview__head">Sample report</div>
                <div className="auth-preview__body">
                    <ScoreRing key={i} score={DEMO_SCORES[ i ]} size={104} stroke={8} />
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
        </div>
    )
}

const AuthShell = ({ title, subtitle, children, footer }) => (
    <div className="auth-page">
        <section className="auth-hero">
            <Brand />
            <div className="auth-hero__copy rise">
                <span className="eyebrow">Interview prep, built around one job</span>
                <h1>Walk into every interview <span className="mark">already prepared.</span></h1>
                <p>Drop in your resume and the job description. Get your match score, the questions you'll likely face with model answers, your skill gaps and a day-by-day plan.</p>
            </div>
            <PreviewCard />
            <ol className="auth-hero__list">
                <li><b>01</b> Match score against the role</li>
                <li><b>02</b> Likely questions, with model answers</li>
                <li><b>03</b> Day-by-day prep plan and a tailored resume</li>
            </ol>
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
