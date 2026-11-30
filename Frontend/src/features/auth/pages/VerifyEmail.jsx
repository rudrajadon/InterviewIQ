import React from 'react'
import { Navigate, useNavigate, useSearchParams } from 'react-router'
import "../auth.form.scss"
import { useAuth } from '../hooks/useAuth'
import VerifyStep from '../components/VerifyStep'

// Direct link to the code step, e.g. /verify-email?email=you@example.com
const VerifyEmail = () => {
    const { user } = useAuth()
    const navigate = useNavigate()
    const [ params ] = useSearchParams()
    const email = params.get('email') || ''

    if (!email) return <Navigate to="/register" replace />
    if (user) return <Navigate to="/" replace />

    return <VerifyStep email={email} onBack={() => navigate('/register')} />
}

export default VerifyEmail
