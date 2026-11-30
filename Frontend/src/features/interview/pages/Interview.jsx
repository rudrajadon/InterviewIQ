import React, { useState, useEffect, useRef, useLayoutEffect, useCallback } from 'react'
import '../style/interview.scss'
import { useInterview } from '../hooks/useInterview.js'
import { Link, useParams } from 'react-router'
import Topbar from '../../../components/Topbar'
import { Aurora, Icon, PageLoader, ScoreRing, Sparkle, Toast, timeAgo, useCountUp, useReveal, useToast } from '../../../components/ui'

const NAV_ITEMS = [
    { id: 'technical', label: 'Technical', icon: 'code', key: '1' },
    { id: 'behavioral', label: 'Behavioral', icon: 'chat', key: '2' },
    { id: 'roadmap', label: 'Road map', icon: 'map', key: '3' },
]

const SEVERITY = [
    { id: 'high', label: 'Critical' },
    { id: 'medium', label: 'Worth brushing up' },
    { id: 'low', label: 'Minor' },
]

const verdictFor = (score) => (
    score >= 80 ? { title: 'Strong match', text: 'You fit this role well. Polish your stories and go.' } :
        score >= 60 ? { title: 'Good match', text: 'Solid fit with a few gaps worth closing first.' } :
            { title: 'Stretch role', text: 'Doable. Put most of your prep into the gaps below.' }
)

// Practice progress is kept per report in this browser only.
const useProgress = (id) => {
    const key = `interviewiq:progress:${id}`
    const read = () => {
        try { return JSON.parse(localStorage.getItem(key)) || {} } catch { return {} }
    }
    const [ state, setState ] = useState(read)
    const [ loadedKey, setLoadedKey ] = useState(key)
    if (loadedKey !== key) {
        setLoadedKey(key)
        setState(read())
    }
    const toggle = useCallback((itemKey) => {
        setState(prev => {
            const next = { ...prev, [ itemKey ]: !prev[ itemKey ] }
            try { localStorage.setItem(key, JSON.stringify(next)) } catch { /* storage unavailable */ }
            return next
        })
    }, [ key ])
    return [ state, toggle ]
}

// ── Sub-components ────────────────────────────────────────────────────────────
const StatTile = ({ icon, value, label, tone, i }) => {
    const shown = useCountUp(value, 1100)
    return (
        <div className={`stat-tile stat-tile--${tone} rise`} style={{ '--i': i }}>
            <span className="stat-tile__icon"><Icon name={icon} size={16} /></span>
            <strong>{shown}</strong>
            <span>{label}</span>
        </div>
    )
}

const QuestionCard = ({ item, index, open, onToggle, practiced, onPractice, onCopy, kind }) => (
    <div className={`q-card reveal ${open ? 'q-card--open' : ''} ${practiced ? 'q-card--done' : ''}`} style={{ '--i': Math.min(index, 6) }}>
        <button className='q-card__header' onClick={onToggle} aria-expanded={open}>
            <span className={`q-card__index q-card__index--${kind}`}>{practiced ? <Icon name="check" size={13} strokeWidth={3} /> : `Q${index + 1}`}</span>
            <span className='q-card__question'>{item.question}</span>
            <span className='q-card__chevron'><Icon name="chevron" size={18} /></span>
        </button>
        <div className="q-card__collapse">
            <div className="q-card__inner">
                <div className='q-card__body'>
                    <div className='q-card__section'>
                        <span className='q-card__tag q-card__tag--intention'><Icon name="target" size={12} /> Why they ask</span>
                        <p>{item.intention}</p>
                    </div>
                    <div className='q-card__section q-card__section--answer'>
                        <span className='q-card__tag q-card__tag--answer'><Sparkle size={11} /> Model answer</span>
                        <p>{item.answer}</p>
                    </div>
                    <div className="q-card__actions">
                        <button className={`practice-toggle ${practiced ? 'on' : ''}`} onClick={onPractice}>
                            <span className="practice-toggle__box"><Icon name="check" size={12} strokeWidth={3.5} /></span>
                            {practiced ? 'Practiced' : 'Mark as practiced'}
                        </button>
                        <button className="button ghost-button small" onClick={() => onCopy(item.answer)}>
                            <Icon name="copy" size={14} /> Copy answer
                        </button>
                    </div>
                </div>
            </div>
        </div>
    </div>
)

const QuestionList = ({ items, kind, progress, toggleProgress, onCopy }) => {
    const [ openSet, setOpenSet ] = useState(() => new Set([ 0 ]))
    const allOpen = openSet.size === items.length && items.length > 0
    const toggle = (i) => setOpenSet(prev => {
        const next = new Set(prev)
        next.has(i) ? next.delete(i) : next.add(i)
        return next
    })
    const done = items.filter((_, i) => progress[ `${kind}-${i}` ]).length
    const ref = useReveal([ kind, items.length ])
    return (
        <section ref={ref}>
            <div className='content-header'>
                <div>
                    <h2>{kind === 'technical' ? 'Technical questions' : 'Behavioral questions'}</h2>
                    <p>{done} of {items.length} practiced · tap a question to see the model answer</p>
                </div>
                <button className="button ghost-button small" onClick={() => setOpenSet(allOpen ? new Set() : new Set(items.map((_, i) => i)))}>
                    {allOpen ? 'Collapse all' : 'Expand all'}
                </button>
            </div>
            <div className='q-list'>
                {items.map((q, i) => (
                    <QuestionCard
                        key={`${kind}-${i}`}
                        item={q}
                        index={i}
                        kind={kind}
                        open={openSet.has(i)}
                        onToggle={() => toggle(i)}
                        practiced={Boolean(progress[ `${kind}-${i}` ])}
                        onPractice={() => toggleProgress(`${kind}-${i}`)}
                        onCopy={onCopy}
                    />
                ))}
            </div>
        </section>
    )
}

const RoadMap = ({ plan, progress, toggleProgress }) => {
    const ref = useReveal([ plan.length ])
    return (
        <section ref={ref}>
            <div className='content-header'>
                <div>
                    <h2>Preparation road map</h2>
                    <p>{plan.length}-day plan · tick tasks off as you go</p>
                </div>
            </div>
            <div className='roadmap-list'>
                {plan.map((day, di) => {
                    const doneCount = day.tasks.filter((_, ti) => progress[ `task-${day.day}-${ti}` ]).length
                    const complete = day.tasks.length > 0 && doneCount === day.tasks.length
                    return (
                        <div key={day.day} className={`roadmap-day reveal ${complete ? 'roadmap-day--done' : ''}`} style={{ '--i': Math.min(di, 6) }}>
                            <span className="roadmap-day__dot">{complete ? <Icon name="check" size={13} strokeWidth={3} /> : day.day}</span>
                            <div className="roadmap-day__card">
                                <div className='roadmap-day__header'>
                                    <span className='roadmap-day__badge'>Day {day.day}</span>
                                    <h3 className='roadmap-day__focus'>{day.focus}</h3>
                                    <span className="roadmap-day__count mono">{doneCount}/{day.tasks.length}</span>
                                </div>
                                <div className="roadmap-day__bar"><i style={{ width: `${day.tasks.length ? (doneCount / day.tasks.length) * 100 : 0}%` }} /></div>
                                <ul className='roadmap-day__tasks'>
                                    {day.tasks.map((task, ti) => {
                                        const k = `task-${day.day}-${ti}`
                                        const on = Boolean(progress[ k ])
                                        return (
                                            <li key={ti}>
                                                <button className={`task ${on ? 'task--on' : ''}`} onClick={() => toggleProgress(k)} aria-pressed={on}>
                                                    <span className="task__box"><Icon name="check" size={12} strokeWidth={3.5} /></span>
                                                    <span className="task__text">{task}</span>
                                                </button>
                                            </li>
                                        )
                                    })}
                                </ul>
                            </div>
                        </div>
                    )
                })}
            </div>
        </section>
    )
}

// Tabs with a sliding highlight under the active one.
const Tabs = ({ items, active, onChange, counts }) => {
    const wrap = useRef(null)
    const [ indicator, setIndicator ] = useState({ left: 0, width: 0 })
    useLayoutEffect(() => {
        const measure = () => {
            const el = wrap.current?.querySelector(`[data-id="${active}"]`)
            if (el) setIndicator({ left: el.offsetLeft, width: el.offsetWidth })
        }
        measure()
        window.addEventListener('resize', measure)
        return () => window.removeEventListener('resize', measure)
    }, [ active ])
    return (
        <div className="tabs" ref={wrap} role="tablist">
            <span className="tabs__indicator" style={{ transform: `translateX(${indicator.left}px)`, width: indicator.width }} />
            {items.map(item => (
                <button
                    key={item.id}
                    data-id={item.id}
                    role="tab"
                    aria-selected={active === item.id}
                    className={`tabs__item ${active === item.id ? 'tabs__item--active' : ''}`}
                    onClick={() => onChange(item.id)}
                    title={`Press ${item.key}`}
                >
                    <Icon name={item.icon} size={15} />
                    {item.label}
                    <span className="tabs__count">{counts[ item.id ]}</span>
                </button>
            ))}
        </div>
    )
}

// ── Main Component ────────────────────────────────────────────────────────────
const Interview = () => {
    const [ activeNav, setActiveNav ] = useState('technical')
    const [ downloading, setDownloading ] = useState(false)
    const { report, loading, getResumePdf } = useInterview()
    const { interviewId } = useParams()
    const [ progress, toggleProgress ] = useProgress(interviewId)
    const [ toast, showToast ] = useToast()

    // Keyboard shortcuts: 1 / 2 / 3 switch sections.
    useEffect(() => {
        const onKey = (e) => {
            if (e.target.closest('input, textarea') || e.metaKey || e.ctrlKey || e.altKey) return
            const item = NAV_ITEMS.find(n => n.key === e.key)
            if (item) setActiveNav(item.id)
        }
        window.addEventListener('keydown', onKey)
        return () => window.removeEventListener('keydown', onKey)
    }, [])

    const isStale = report?._id && String(report._id) !== String(interviewId)
    if (loading || !report || isStale) {
        return <PageLoader label="Loading your interview plan…" />
    }

    const technical = report.technicalQuestions ?? []
    const behavioral = report.behavioralQuestions ?? []
    const plan = report.preparationPlan ?? []
    const gaps = report.skillGaps ?? []
    const verdict = verdictFor(report.matchScore)

    const totalItems = technical.length + behavioral.length + plan.reduce((n, d) => n + d.tasks.length, 0)
    const doneItems = Object.values(progress).filter(Boolean).length
    const pct = totalItems ? Math.min(100, Math.round((doneItems / totalItems) * 100)) : 0

    const gapCounts = SEVERITY.reduce((acc, s) => ({ ...acc, [ s.id ]: gaps.filter(g => g.severity === s.id).length }), {})

    const handleDownload = async () => {
        setDownloading(true)
        try {
            await getResumePdf(interviewId)
            showToast('Your tailored resume is downloading')
        } catch (err) {
            showToast(err.message, 'error')
        } finally {
            setDownloading(false)
        }
    }

    const handleCopy = async (text) => {
        try {
            await navigator.clipboard.writeText(text)
            showToast('Answer copied to clipboard')
        } catch {
            showToast('Could not copy. Select the text instead.', 'error')
        }
    }

    return (
        <div className='interview-page'>
            <Aurora />
            <Topbar />

            <main className='interview-main'>
                {/* ── Hero ── */}
                <section className={`report-hero glass rise tone-${report.matchScore >= 80 ? 'high' : report.matchScore >= 60 ? 'mid' : 'low'}`}>
                    <div className="report-hero__copy">
                        <Link to="/" className="back-link"><Icon name="arrowLeft" size={15} /> All plans</Link>
                        <span className="eyebrow"><Sparkle size={12} /> Interview plan</span>
                        <h1>{report.title || 'Your interview plan'}</h1>
                        <p className="report-hero__date">Generated {timeAgo(report.createdAt)}</p>
                        <div className="report-hero__stats">
                            <StatTile icon="code" value={technical.length} label="technical Qs" tone="violet" i={2} />
                            <StatTile icon="chat" value={behavioral.length} label="behavioral Qs" tone="sky" i={3} />
                            <StatTile icon="map" value={plan.length} label="prep days" tone="lime" i={4} />
                            <StatTile icon="target" value={gaps.length} label="skill gaps" tone="coral" i={5} />
                        </div>
                    </div>
                    <div className="report-hero__score">
                        <ScoreRing score={report.matchScore} size={188} stroke={16} />
                        <strong>{verdict.title}</strong>
                        <p>{verdict.text}</p>
                    </div>
                </section>

                <div className="report-grid">
                    {/* ── Content ── */}
                    <div className="report-content">
                        <Tabs
                            items={NAV_ITEMS}
                            active={activeNav}
                            onChange={setActiveNav}
                            counts={{ technical: technical.length, behavioral: behavioral.length, roadmap: `${plan.length}d` }}
                        />
                        <div key={activeNav} className="tab-panel">
                            {activeNav === 'technical' && <QuestionList items={technical} kind="technical" progress={progress} toggleProgress={toggleProgress} onCopy={handleCopy} />}
                            {activeNav === 'behavioral' && <QuestionList items={behavioral} kind="behavioral" progress={progress} toggleProgress={toggleProgress} onCopy={handleCopy} />}
                            {activeNav === 'roadmap' && <RoadMap plan={plan} progress={progress} toggleProgress={toggleProgress} />}
                        </div>
                    </div>

                    {/* ── Sidebar ── */}
                    <aside className='report-sidebar'>
                        <div className="side-card side-card--resume rise" style={{ '--i': 3 }}>
                            <span className="side-card__kicker"><Sparkle size={12} /> Tailored for this role</span>
                            <h3>Download a resume rewritten for this job</h3>
                            <button onClick={handleDownload} className='button lime-button block' disabled={downloading}>
                                {downloading ? <><span className="spinner" /> Crafting PDF…</> : <><Icon name="download" size={16} /> Download resume</>}
                            </button>
                            {downloading && <p className="side-card__hint">This can take up to a minute.</p>}
                        </div>

                        <div className="side-card glass rise" style={{ '--i': 4 }}>
                            <div className="side-card__head">
                                <h3>Your prep progress</h3>
                                <span className="mono">{pct}%</span>
                            </div>
                            <div className="progress-bar"><i style={{ width: `${pct}%` }} /></div>
                            <p className="side-card__hint">{doneItems} of {totalItems} questions and tasks done. Saved in this browser.</p>
                        </div>

                        <div className='side-card glass rise' style={{ '--i': 5 }}>
                            <div className="side-card__head">
                                <h3>Skill gaps</h3>
                                <span className="mono">{gaps.length}</span>
                            </div>
                            {gaps.length > 0 && (
                                <div className="gap-bar" aria-hidden="true">
                                    {SEVERITY.map(s => gapCounts[ s.id ] > 0 && (
                                        <i key={s.id} className={`gap-bar__seg gap-bar__seg--${s.id}`} style={{ flexGrow: gapCounts[ s.id ] }} />
                                    ))}
                                </div>
                            )}
                            {SEVERITY.map(s => gapCounts[ s.id ] > 0 && (
                                <div key={s.id} className="gap-group">
                                    <span className={`gap-group__label gap-group__label--${s.id}`}>{s.label} · {gapCounts[ s.id ]}</span>
                                    <div className='skill-gaps__list'>
                                        {gaps.filter(g => g.severity === s.id).map((gap, i) => (
                                            <span key={i} className={`chip chip--${gap.severity} pop`} style={{ '--i': i }}>{gap.skill}</span>
                                        ))}
                                    </div>
                                </div>
                            ))}
                            {gaps.length === 0 && <p className="side-card__hint">No gaps found. Nice.</p>}
                        </div>

                        <p className="shortcut-hint">Press <kbd>1</kbd> <kbd>2</kbd> <kbd>3</kbd> to switch sections</p>
                    </aside>
                </div>
            </main>
            <Toast toast={toast} />
        </div>
    )
}

export default Interview
