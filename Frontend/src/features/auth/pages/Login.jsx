import React, { useState } from 'react'
import { useNavigate, Link, Navigate } from 'react-router'
import "../auth.form.scss"
import { useAuth } from '../hooks/useAuth'
import AuthShell from '../components/AuthShell'
import Field from '../components/Field'
import VerifyStep from '../components/VerifyStep'
import { Icon, PageLoader } from '../../../components/ui'

const Login = () => {

    const { user, loading, handleLogin } = useAuth()
    const navigate = useNavigate()

    const [ email, setEmail ] = useState("")
    const [ password, setPassword ] = useState("")
    const [ error, setError ] = useState("")
    const [ submitting, setSubmitting ] = useState(false)
    const [ pendingEmail, setPendingEmail ] = useState("")

    const handleSubmit = async (e) => {
        e.preventDefault()
        setError("")
        setSubmitting(true)
        const result = await handleLogin({ email, password })
        setSubmitting(false)
        if (result.ok) navigate('/')
        else if (result.needsVerification) setPendingEmail(result.email || email.trim().toLowerCase())
        else setError(result.message)
    }

    if (pendingEmail) {
        return <VerifyStep email={pendingEmail} onBack={() => { setPendingEmail(""); setPassword("") }} backLabel="Back to log in" />
    }

    if (loading && !submitting) return <PageLoader label="Checking your session…" />
    if (user && !submitting) return <Navigate to="/" replace />

    return (
        <AuthShell
            title="Welcome back"
            subtitle="Log in to pick up your interview plans."
            footer={<p>New to InterviewIQ? <Link to="/register">Create an account</Link></p>}
        >
            <form onSubmit={handleSubmit} className="auth-form">
                <Field id="email" label="Email address" icon="mail" type="email" value={email} onChange={setEmail} autoComplete="email" />
                <Field id="password" label="Password" icon="lock" type="password" value={password} onChange={setPassword} autoComplete="current-password" />
                <Link className="auth-forgot" to={`/forgot-password${email ? `?email=${encodeURIComponent(email)}` : ''}`}>Forgot password?</Link>
                {error && <p key={error} className="auth-error" role="alert">{error}</p>}
                <button className="button primary-button block" disabled={submitting}>
                    {submitting ? <><span className="spinner" /> Logging in…</> : <>Log in <Icon name="arrowRight" size={16} /></>}
                </button>
            </form>
        </AuthShell>
    )
}

export default Login
