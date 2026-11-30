import React, { useState } from 'react'
import { useNavigate, Link, Navigate } from 'react-router'
import "../auth.form.scss"
import { useAuth } from '../hooks/useAuth'
import AuthShell from '../components/AuthShell'
import Field from '../components/Field'
import VerifyStep from '../components/VerifyStep'
import { Icon, PageLoader } from '../../../components/ui'
import { passwordProblem, strengthOf, STRENGTH_LABELS } from '../password'

const Register = () => {

    const navigate = useNavigate()
    const [ username, setUsername ] = useState("")
    const [ email, setEmail ] = useState("")
    const [ password, setPassword ] = useState("")
    const [ confirm, setConfirm ] = useState("")
    const [ pendingEmail, setPendingEmail ] = useState("")
    const [ error, setError ] = useState("")
    const [ submitting, setSubmitting ] = useState(false)

    const { user, loading, handleRegister } = useAuth()

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError("")
        if (!/^[a-zA-Z0-9_.]{3,30}$/.test(username.trim())) {
            return setError("Username must be 3 to 30 characters: letters, numbers, dots or underscores.")
        }
        const problem = passwordProblem(password)
        if (problem) return setError(problem)
        if (password !== confirm) return setError("The two passwords don't match.")
        setSubmitting(true)
        const result = await handleRegister({ username: username.trim(), email, password })
        setSubmitting(false)
        if (result.ok && result.user) navigate("/")
        else if (result.ok || result.needsVerification) setPendingEmail(result.email || email.trim().toLowerCase())
        else setError(result.message)
    }

    if (pendingEmail) {
        return <VerifyStep email={pendingEmail} onBack={() => { setPendingEmail(""); setPassword(""); setConfirm("") }} />
    }

    if (loading && !submitting) return <PageLoader label="Checking your session…" />
    if (user && !submitting) return <Navigate to="/" replace />

    const strength = strengthOf(password)

    return (
        <AuthShell
            title="Create your account"
            subtitle="We'll email you a code to confirm it's really you."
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
                <Field id="confirm" label="Confirm password" icon="lock" type="password" value={confirm} onChange={setConfirm} autoComplete="new-password" />
                {error && <p key={error} className="auth-error" role="alert">{error}</p>}
                <button className="button primary-button block" disabled={submitting}>
                    {submitting ? <><span className="spinner" /> Creating account…</> : <>Create account <Icon name="arrowRight" size={16} /></>}
                </button>
            </form>
        </AuthShell>
    )
}

export default Register
