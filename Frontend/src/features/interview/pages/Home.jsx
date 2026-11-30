import React, { useState, useRef, useMemo, useEffect } from 'react'
import "../style/home.scss"
import { useInterview } from '../hooks/useInterview.js'
import { useNavigate } from 'react-router'
import { useAuth } from '../../auth/hooks/useAuth'
import Topbar from '../../../components/Topbar'
import { Aurora, Icon, ScoreRing, Sparkle, timeAgo, useToast, Toast } from '../../../components/ui'

const MAX_RESUME_BYTES = 3 * 1024 * 1024
const JD_LIMIT = 5000

// Skills we spot in the job description as the user types, just for feedback.
const SKILL_WORDS = [
    'JavaScript', 'TypeScript', 'React', 'Next.js', 'Node.js', 'Express', 'Vue', 'Angular', 'HTML', 'CSS', 'Tailwind', 'Redux',
    'Python', 'Django', 'Flask', 'FastAPI', 'Java', 'Spring', 'Kotlin', 'Go', 'Golang', 'Rust', 'C++', 'C#', '.NET', 'PHP', 'Ruby', 'Swift',
    'SQL', 'PostgreSQL', 'MySQL', 'MongoDB', 'Redis', 'GraphQL', 'REST', 'Kafka', 'Elasticsearch',
    'AWS', 'GCP', 'Azure', 'Docker', 'Kubernetes', 'Terraform', 'CI/CD', 'Linux', 'Git',
    'Machine Learning', 'Deep Learning', 'PyTorch', 'TensorFlow', 'LLM', 'NLP', 'Computer Vision', 'Pandas', 'Spark',
    'System Design', 'Microservices', 'Data Structures', 'Algorithms', 'Testing', 'Agile', 'Leadership', 'Communication',
]

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const detectSkills = (text) => {
    if (text.length < 20) return []
    return SKILL_WORDS.filter(w => new RegExp(`(^|[^a-z0-9])${escapeRe(w.toLowerCase())}([^a-z0-9]|$)`, 'i').test(text)).slice(0, 14)
}

const GEN_STEPS = [
    { label: 'Reading your resume', icon: 'file' },
    { label: 'Decoding the job description', icon: 'briefcase' },
    { label: 'Matching your skills to the role', icon: 'target' },
    { label: 'Writing likely questions & model answers', icon: 'chat' },
    { label: 'Building your day-by-day plan', icon: 'map' },
]

const TIPS = [
    'Tip: answer behavioural questions with Situation, Task, Action, Result.',
    'Tip: for every project on your resume, know one trade-off you made.',
    'Tip: say your thinking out loud during technical questions.',
    'Tip: prepare two questions to ask the interviewer.',
    'Tip: quantify impact. "Cut load time 40%" beats "made it faster".',
]

// Full-screen animation while the AI works (usually ~30s).
const GeneratingOverlay = () => {
    const [ seconds, setSeconds ] = useState(0)
    useEffect(() => {
        const t = setInterval(() => setSeconds(s => s + 1), 1000)
        return () => clearInterval(t)
    }, [])
    const step = Math.min(GEN_STEPS.length - 1, Math.floor(seconds / 6))
    const pct = Math.min(96, Math.round((1 - Math.exp(-seconds / 14)) * 100))
    const tip = TIPS[ Math.floor(seconds / 7) % TIPS.length ]
    return (
        <div className="gen-overlay" role="status" aria-live="polite">
            <div className="gen-card">
                <div className="gen-orbit" aria-hidden="true">
                    <span className="gen-orbit__core"><Sparkle size={26} /></span>
                    <span className="gen-orbit__ring gen-orbit__ring--1"><i /></span>
                    <span className="gen-orbit__ring gen-orbit__ring--2"><i /></span>
                    <span className="gen-orbit__ring gen-orbit__ring--3"><i /></span>
                </div>
                <h2>Crafting your interview plan</h2>
                <p className="gen-card__sub"><span className="mono">{seconds}s</span> · usually about 30 seconds</p>
                <div className="gen-progress"><span style={{ width: `${pct}%` }} /></div>
                <ul className="gen-steps">
                    {GEN_STEPS.map((s, i) => (
                        <li key={s.label} className={i < step ? 'done' : i === step ? 'active' : ''}>
                            <span className="gen-steps__icon">
                                {i < step ? <Icon name="check" size={14} strokeWidth={3} /> : i === step ? <span className="spinner" /> : <Icon name={s.icon} size={14} />}
                            </span>
                            {s.label}
                        </li>
                    ))}
                </ul>
                <p key={tip} className="gen-tip">{tip}</p>
            </div>
        </div>
    )
}

const Home = () => {

    const { loading, generateReport, reports } = useInterview()
    const { user } = useAuth()
    const [ jobDescription, setJobDescription ] = useState("")
    const [ selfDescription, setSelfDescription ] = useState("")
    const [ resumeFile, setResumeFile ] = useState(null)
    const [ dragging, setDragging ] = useState(false)
    const [ error, setError ] = useState("")
    const [ generating, setGenerating ] = useState(false)
    const [ toast, showToast ] = useToast()
    const resumeInputRef = useRef()

    const navigate = useNavigate()

    const skills = useMemo(() => detectSkills(jobDescription), [ jobDescription ])
    const hasJob = jobDescription.trim().length > 0
    const hasProfile = Boolean(resumeFile) || selfDescription.trim().length > 0
    const readiness = (hasJob ? 50 : Math.min(45, jobDescription.length)) + (resumeFile ? 50 : selfDescription.trim() ? 40 : 0)

    const pickResume = (file) => {
        if (!file) return
        const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name)
        if (!isPdf) {
            setResumeFile(null)
            setError("Please upload your resume as a PDF file.")
            return
        }
        if (file.size > MAX_RESUME_BYTES) {
            setResumeFile(null)
            setError("That PDF is larger than 3 MB. Please upload a smaller file.")
            return
        }
        setError("")
        setResumeFile(file)
        showToast(`Resume attached: ${file.name}`)
    }

    const clearResume = (e) => {
        e.preventDefault()
        e.stopPropagation()
        setResumeFile(null)
        if (resumeInputRef.current) resumeInputRef.current.value = ""
    }

    const handleDrop = (e) => {
        e.preventDefault()
        setDragging(false)
        pickResume(e.dataTransfer.files[ 0 ])
    }

    const handleGenerateReport = async () => {
        if (!jobDescription.trim()) {
            setError("Please paste the job description first.")
            return
        }
        if (!resumeFile && !selfDescription.trim()) {
            setError("Please upload your resume (PDF) or write a short self-description.")
            return
        }
        setError("")
        setGenerating(true)
        try {
            const data = await generateReport({ jobDescription, selfDescription, resumeFile })
            navigate(`/interview/${data._id}`)
        } catch (err) {
            setGenerating(false)
            setError(err.message || "Could not generate the report. Please try again.")
        }
    }

    const firstName = (user?.username || '').split(/[\s._-]/)[ 0 ]
    const steps = [
        { label: 'Paste the job', done: hasJob },
        { label: 'Add your profile', done: hasProfile },
        { label: 'Get your plan', done: false },
    ]

    return (
        <div className='home-page'>
            <Aurora />
            <Topbar />
            {generating && <GeneratingOverlay />}

            <main className='home-main'>
                {/* Hero */}
                <header className='page-header rise'>
                    <span className="eyebrow"><Sparkle size={12} /> {firstName ? `Hey ${firstName}, let's prep` : "Let's prep"}</span>
                    <h1>Create your custom <span className='shimmer-text'>interview plan</span></h1>
                    <p>Our AI reads the job and your profile, then builds a winning strategy: match score, likely questions with model answers, skill gaps and a prep roadmap.</p>
                    <ol className="stepper">
                        {steps.map((s, i) => (
                            <li key={s.label} className={s.done ? 'done' : (i === 0 || steps[ i - 1 ].done) ? 'current' : ''}>
                                <span className="stepper__num">{s.done ? <Icon name="check" size={13} strokeWidth={3} /> : i + 1}</span>
                                {s.label}
                            </li>
                        ))}
                    </ol>
                </header>

                {/* Builder */}
                <div className='builder'>
                    <section className='panel glass rise' style={{ '--i': 1 }}>
                        <div className='panel__header'>
                            <span className='panel__icon panel__icon--violet'><Icon name="briefcase" /></span>
                            <div>
                                <h2>Target job description</h2>
                                <p>Paste the full posting. More detail, sharper questions.</p>
                            </div>
                            <span className='badge badge--required'>Required</span>
                        </div>
                        <div className="textarea-wrap">
                            <textarea
                                value={jobDescription}
                                onChange={(e) => { setJobDescription(e.target.value); if (error) setError("") }}
                                className='panel__textarea'
                                placeholder={`Paste the full job description here...\ne.g. 'Senior Frontend Engineer at Google requires proficiency in React, TypeScript, and large-scale system design...'`}
                                maxLength={JD_LIMIT}
                            />
                            <div className='char-counter'>
                                <span className="char-counter__bar"><i style={{ width: `${(jobDescription.length / JD_LIMIT) * 100}%` }} /></span>
                                <span className="mono">{jobDescription.length.toLocaleString()} / {JD_LIMIT.toLocaleString()}</span>
                            </div>
                        </div>
                        <div className={`detected ${skills.length ? 'detected--on' : ''}`}>
                            <span className="detected__label"><Icon name="bolt" size={13} /> {skills.length ? `${skills.length} skills spotted` : 'Skills we spot will appear here'}</span>
                            <div className="detected__chips">
                                {skills.map((s, i) => <span key={s} className="chip chip--lime pop" style={{ '--i': i }}>{s}</span>)}
                            </div>
                        </div>
                    </section>

                    <section className='panel glass rise' style={{ '--i': 2 }}>
                        <div className='panel__header'>
                            <span className='panel__icon panel__icon--lime'><Icon name="user" /></span>
                            <div>
                                <h2>Your profile</h2>
                                <p>Resume, a quick summary, or both.</p>
                            </div>
                        </div>

                        <div className='upload-section'>
                            <span className='section-label'>
                                Upload resume
                                <span className='badge badge--best'>Best results</span>
                            </span>
                            <label
                                className={`dropzone${dragging ? ' dropzone--active' : ''}${resumeFile ? ' dropzone--filled' : ''}`}
                                htmlFor='resume'
                                onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
                                onDragLeave={() => setDragging(false)}
                                onDrop={handleDrop}>
                                {resumeFile ? (
                                    <div className="file-pill">
                                        <span className="file-pill__icon"><Icon name="file" size={20} /></span>
                                        <span className="file-pill__meta">
                                            <strong>{resumeFile.name}</strong>
                                            <small>{(resumeFile.size / 1024).toFixed(0)} KB · click to change</small>
                                        </span>
                                        <button className="icon-button" onClick={clearResume} aria-label="Remove resume"><Icon name="x" size={15} /></button>
                                    </div>
                                ) : (
                                    <>
                                        <span className='dropzone__icon'><Icon name="upload" size={26} /></span>
                                        <p className='dropzone__title'>{dragging ? 'Drop it like it\'s hot' : <>Drag & drop or <u>browse</u></>}</p>
                                        <p className='dropzone__subtitle'>PDF only · max 3 MB</p>
                                    </>
                                )}
                                <input ref={resumeInputRef} hidden type='file' id='resume' name='resume' accept='application/pdf,.pdf' onChange={(e) => pickResume(e.target.files[ 0 ])} />
                            </label>
                        </div>

                        <div className='or-divider'><span>and / or</span></div>

                        <div className='self-description'>
                            <label className='section-label' htmlFor='selfDescription'>Quick self-description</label>
                            <textarea
                                value={selfDescription}
                                onChange={(e) => { setSelfDescription(e.target.value); if (error) setError("") }}
                                id='selfDescription'
                                name='selfDescription'
                                className='panel__textarea panel__textarea--short'
                                placeholder="Briefly describe your experience, key skills, and years of experience if you don't have a resume handy..."
                            />
                        </div>

                        <div className='info-box'>
                            <Icon name="layers" size={16} />
                            <p>Either a <strong>resume</strong> or a <strong>self-description</strong> is needed to personalise your plan.</p>
                        </div>
                    </section>
                </div>

                {/* Generate bar */}
                <div className='generate-bar glass rise' style={{ '--i': 3 }}>
                    <div className="readiness">
                        <ScoreRing score={readiness} size={46} stroke={5} animate={false} label={false} tone="high" />
                        <div>
                            <strong>{readiness >= 100 ? 'Ready to go!' : readiness >= 50 ? 'Almost there' : 'Getting started'}</strong>
                            <span><Icon name="clock" size={12} /> AI-powered · about 30s</span>
                        </div>
                    </div>
                    {error && <p key={error} className='form-error' role='alert'>{error}</p>}
                    <button onClick={handleGenerateReport} className={`button lime-button generate-btn ${hasJob && hasProfile ? 'is-ready' : ''}`} disabled={generating}>
                        <Sparkle size={16} />
                        Generate my interview strategy
                    </button>
                </div>

                {/* Recent reports */}
                <section className='recent-reports'>
                    <div className="recent-reports__head">
                        <h2>My recent interview plans</h2>
                        {reports.length > 0 && <span className="chip chip--plain">{reports.length}</span>}
                    </div>
                    {loading && reports.length === 0 ? (
                        <ul className='reports-list'>
                            {[ 0, 1, 2 ].map(i => <li key={i} className='report-item report-item--skeleton' />)}
                        </ul>
                    ) : reports.length > 0 ? (
                        <ul className='reports-list'>
                            {reports.map((report, i) => (
                                <li key={report._id} className='report-item rise' style={{ '--i': Math.min(i, 8) }}>
                                    <button onClick={() => navigate(`/interview/${report._id}`)}>
                                        <ScoreRing score={report.matchScore ?? 0} size={58} stroke={6} />
                                        <span className="report-item__meta">
                                            <h3>{report.title || 'Untitled position'}</h3>
                                            <span className='report-meta'>{timeAgo(report.createdAt)}</span>
                                        </span>
                                        <span className="report-item__go"><Icon name="arrowRight" size={16} /></span>
                                    </button>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <div className="empty-state">
                            <Icon name="flag" size={20} />
                            <p>No plans yet. Your first one will show up here.</p>
                        </div>
                    )}
                </section>
            </main>
            <Toast toast={toast} />
        </div>
    )
}

export default Home
