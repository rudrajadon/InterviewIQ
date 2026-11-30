import React, { useState } from 'react'
import { useNavigate, Link, Navigate, useSearchParams } from 'react-router'
import "../auth.form.scss"
import { useAuth } from '../hooks/useAuth'
import { useCooldown } from '../hooks/useCooldown'
import { forgotPassword, resendCode } from '../services/auth.api'
import AuthShell from '../components/AuthShell'
import Field from '../components/Field'
import CodeInput from '../components/CodeInput'
import { Icon } from '../../../components/ui'
import { passwordProblem } from '../password'

const ForgotPassword = () => {

    const { user, handleReset } = useAuth()
    const navigate = useNavigate()
    const [ params ] = useSearchParams()

    const [ step, setStep ] = useState('email')
    const [ email, setEmail ] = useState(params.get('email') || "")
    const [ code, setCode ] = useState("")
    const [ attempt, setAttempt ] = useState(0)
    const [ password, setPassword ] = useState("")
    const [ confirm, setConfirm ] = useState("")
    const [ error, setError ] = useState("")
    const [ notice, setNotice ] = useState("")
    const [ submitting, setSubmitting ] = useState(false)
    const [ cooldown, setCooldown ] = useCooldown(0)

    if (user && !submitting) return <Navigate to="/" replace />

    const sendCode = async (e) => {
        e.preventDefault()
        setError("")
        setSubmitting(true)
        try {
            await forgotPassword({ email })
            setStep('code')
            setCooldown(60)
        } catch (err) {
            setError(err.message)
        } finally {
            setSubmitting(false)
        }
    }

    const reset = async (e) => {
        e.preventDefault()
        setError("")
        setNotice("")
        const problem = passwordProblem(password)
        if (problem) return setError(problem)
        if (password !== confirm) return setError("The two passwords don't match.")
        if (code.length !== 6) return setError("Enter the 6-digit code from the email.")
        setSubmitting(true)
        const result = await handleReset({ email, code, password })
        setSubmitting(false)
        if (result.ok) navigate('/', { replace: true })
        else {
            setError(result.message)
            if (/code/i.test(result.message)) { setCode(""); setAttempt(a => a + 1) }
        }
    }

    const resend = async () => {
        setError("")
        setNotice("")
        try {
            await resendCode({ email, purpose: 'reset' })
            setNotice("A new code is on its way.")
            setCooldown(60)
        } catch (err) {
            setError(err.message)
            if (err.retryAfter) setCooldown(err.retryAfter)
        }
    }

    if (step === 'email') {
        return (
            <AuthShell
                title="Reset your password"
                subtitle="Enter your account email and we'll send you a 6-digit code."
                footer={<p>Remembered it? <Link to="/login">Back to log in</Link></p>}
            >
                <form onSubmit={sendCode} className="auth-form">
                    <Field id="email" label="Email address" icon="mail" type="email" value={email} onChange={setEmail} autoComplete="email" />
                    {error && <p key={error} className="auth-error" role="alert">{error}</p>}
                    <button className="button primary-button block" disabled={submitting}>
                        {submitting ? <><span className="spinner" /> Sending…</> : <>Send code <Icon name="arrowRight" size={16} /></>}
                    </button>
                </form>
            </AuthShell>
        )
    }

    return (
        <AuthShell
            title="Choose a new password"
            subtitle={<>If <b className="auth-email">{email}</b> has an account, a code is in its inbox now.</>}
            footer={<p><button type="button" className="link-button" onClick={() => { setStep('email'); setError(""); setNotice("") }}>Use a different email</button></p>}
        >
            <form onSubmit={reset} className="auth-form">
                <CodeInput key={attempt} onChange={setCode} disabled={submitting} invalid={Boolean(error) && /code/i.test(error)} />
                <Field id="password" label="New password" icon="lock" type="password" value={password} onChange={setPassword} autoComplete="new-password" />
                <Field id="confirm" label="Confirm new password" icon="lock" type="password" value={confirm} onChange={setConfirm} autoComplete="new-password" />
                {error && <p key={error} className="auth-error" role="alert">{error}</p>}
                {notice && <p className="auth-notice" role="status">{notice}</p>}
                <button className="button primary-button block" disabled={submitting}>
                    {submitting ? <><span className="spinner" /> Saving…</> : <>Save and log in <Icon name="arrowRight" size={16} /></>}
                </button>
                <p className="auth-hint">
                    No email?{' '}
                    <button type="button" className="link-button" onClick={resend} disabled={cooldown > 0}>
                        {cooldown > 0 ? `Resend in ${cooldown}s` : 'Send a new code'}
                    </button>
                </p>
            </form>
        </AuthShell>
    )
}

export default ForgotPassword
