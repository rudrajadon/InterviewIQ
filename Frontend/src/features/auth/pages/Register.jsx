import React, { useState } from 'react'
import { useNavigate, Link, Navigate } from 'react-router'
import "../auth.form.scss"
import { useAuth } from '../hooks/useAuth'
import AuthShell from '../components/AuthShell'
import Field from '../components/Field'
import { Icon, PageLoader } from '../../../components/ui'

const strengthOf = (pw) => {
    let s = 0
    if (pw.length >= 6) s++
    if (pw.length >= 10) s++
    if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++
    if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) s++
    return s
}

const STRENGTH_LABELS = [ 'Too short', 'Weak', 'Okay', 'Good', 'Strong' ]

const Register = () => {

    const navigate = useNavigate()
    const [ username, setUsername ] = useState("")
    const [ email, setEmail ] = useState("")
    const [ password, setPassword ] = useState("")
    const [ error, setError ] = useState("")
    const [ submitting, setSubmitting ] = useState(false)

    const { user, loading, handleRegister } = useAuth()

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError("")
        setSubmitting(true)
        const result = await handleRegister({ username, email, password })
        setSubmitting(false)
        if (result.ok) navigate("/")
        else setError(result.message)
    }

    if (loading && !submitting) return <PageLoader label="Checking your session…" />
    if (user && !submitting) return <Navigate to="/" replace />

    const strength = strengthOf(password)

    return (
        <AuthShell
            title="Create your account"
            subtitle="It takes 20 seconds. Your first plan is a minute away."
            footer={<p>Already have an account? <Link to="/login">Log in</Link></p>}
        >
            <form onSubmit={handleSubmit} className="auth-form">
                <Field id="username" label="Username" icon="user" value={username} onChange={setUsername} autoComplete="username" />
                <Field id="email" label="Email address" icon="mail" type="email" value={email} onChange={setEmail} autoComplete="email" />
                <Field id="password" label="Password" icon="lock" type="password" value={password} onChange={setPassword} autoComplete="new-password" />
                {password && (
                    <div className={`strength strength--${strength}`} aria-live="polite">
                        <div className="strength__bars">{[ 1, 2, 3, 4 ].map(n => <i key={n} className={n <= strength ? 'on' : ''} />)}</div>
                        <span>{STRENGTH_LABELS[ strength ]}</span>
                    </div>
                )}
                {error && <p key={error} className="auth-error" role="alert">{error}</p>}
                <button className="button primary-button block" disabled={submitting}>
                    {submitting ? <><span className="spinner" /> Creating account…</> : <>Create account <Icon name="arrowRight" size={16} /></>}
                </button>
            </form>
        </AuthShell>
    )
}

export default Register
