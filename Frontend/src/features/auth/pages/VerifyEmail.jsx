import React, { useState } from 'react'
import { useNavigate, Link, Navigate, useSearchParams } from 'react-router'
import "../auth.form.scss"
import { useAuth } from '../hooks/useAuth'
import { useCooldown } from '../hooks/useCooldown'
import { resendCode } from '../services/auth.api'
import AuthShell from '../components/AuthShell'
import CodeInput from '../components/CodeInput'
import { Icon } from '../../../components/ui'

const VerifyEmail = () => {

    const { user, handleVerify } = useAuth()
    const navigate = useNavigate()
    const [ params ] = useSearchParams()
    const email = params.get('email') || ''

    const [ code, setCode ] = useState("")
    const [ attempt, setAttempt ] = useState(0)
    const [ error, setError ] = useState("")
    const [ notice, setNotice ] = useState("")
    const [ submitting, setSubmitting ] = useState(false)
    const [ cooldown, setCooldown ] = useCooldown(60)

    if (!email) return <Navigate to="/register" replace />
    if (user && !submitting) return <Navigate to="/" replace />

    const submit = async (value = code) => {
        if (value.length !== 6 || submitting) return
        setError("")
        setNotice("")
        setSubmitting(true)
        const result = await handleVerify({ email, code: value })
        setSubmitting(false)
        if (result.ok) navigate('/', { replace: true })
        else {
            setError(result.message)
            setCode("")
            setAttempt(a => a + 1)
        }
    }

    const resend = async () => {
        setError("")
        setNotice("")
        try {
            await resendCode({ email, purpose: 'verify' })
            setNotice("A new code is on its way.")
            setCooldown(60)
        } catch (err) {
            setError(err.message)
            if (err.retryAfter) setCooldown(err.retryAfter)
        }
    }

    return (
        <AuthShell
            title="Check your inbox"
            subtitle={<>We sent a 6-digit code to <b className="auth-email">{email}</b>. It expires in 15 minutes.</>}
            footer={<p>Wrong email? <Link to="/register">Start again</Link></p>}
        >
            <form onSubmit={(e) => { e.preventDefault(); submit() }} className="auth-form">
                <CodeInput key={attempt} onChange={setCode} onComplete={submit} disabled={submitting} invalid={Boolean(error)} />
                {error && <p key={error} className="auth-error" role="alert">{error}</p>}
                {notice && <p className="auth-notice" role="status">{notice}</p>}
                <button className="button primary-button block" disabled={submitting || code.length !== 6}>
                    {submitting ? <><span className="spinner" /> Checking…</> : <>Confirm email <Icon name="arrowRight" size={16} /></>}
                </button>
                <p className="auth-hint">
                    Didn't get it? Check spam, or{' '}
                    <button type="button" className="link-button" onClick={resend} disabled={cooldown > 0}>
                        {cooldown > 0 ? `resend in ${cooldown}s` : 'send a new code'}
                    </button>
                </p>
            </form>
        </AuthShell>
    )
}

export default VerifyEmail
