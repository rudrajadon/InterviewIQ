import { useContext, useEffect } from "react";
import { AuthContext } from "../auth.context";
import { login, register, logout, getMe, verifyEmail, resetPassword } from "../services/auth.api";



export const useAuth = () => {

    const context = useContext(AuthContext)
    const { user, setUser, loading, setLoading } = context

    // Every action returns { ok, message, needsVerification?, email? } so the
    // page can show what went wrong or move to the code step.
    const run = async (call) => {
        setLoading(true)
        try {
            const data = await call()
            if (data?.user) setUser(data.user)
            return { ok: true, ...data }
        } catch (err) {
            return { ok: false, message: err.message, needsVerification: err.needsVerification, email: err.email }
        } finally {
            setLoading(false)
        }
    }

    const handleLogin = ({ email, password }) => run(() => login({ email, password }))

    const handleRegister = ({ username, email, password }) => run(() => register({ username, email, password }))

    const handleVerify = ({ email, code }) => run(() => verifyEmail({ email, code }))

    const handleReset = ({ email, code, password }) => run(() => resetPassword({ email, code, password }))

    const handleLogout = async () => {
        setLoading(true)
        try {
            await logout()
            setUser(null)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => {

        const getAndSetUser = async () => {
            try {

                const data = await getMe()
                setUser(data?.user ?? null)
            } catch (err) { } finally {
                setLoading(false)
            }
        }

        getAndSetUser()

    }, [])

    return { user, loading, handleRegister, handleLogin, handleVerify, handleReset, handleLogout }
}
