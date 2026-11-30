import axios from "axios"


const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? "http://localhost:3000" : import.meta.env.BASE_URL.replace(/\/$/, "")),
    withCredentials: true
})

// Keeps the server's message and any extra fields (needsVerification, email, retryAfter).
const toError = (err, fallback) => {
    const data = err?.response?.data || {}
    const error = new Error(data.message || fallback)
    Object.assign(error, data, { status: err?.response?.status })
    return error
}

const post = async (url, body, fallback) => {
    try {
        const response = await api.post(url, body)
        return response.data
    } catch (err) {
        throw toError(err, fallback)
    }
}

export const register = ({ username, email, password }) =>
    post('/api/auth/register', { username, email, password }, "Could not create your account. Please try again.")

export const login = ({ email, password }) =>
    post("/api/auth/login", { email, password }, "Could not log you in. Please try again.")

export const verifyEmail = ({ email, code }) =>
    post("/api/auth/verify-email", { email, code }, "Could not check that code. Please try again.")

export const resendCode = ({ email, purpose }) =>
    post("/api/auth/resend-code", { email, purpose }, "Could not send a new code. Please try again.")

export const forgotPassword = ({ email }) =>
    post("/api/auth/forgot-password", { email }, "Could not send a reset code. Please try again.")

export const resetPassword = ({ email, code, password }) =>
    post("/api/auth/reset-password", { email, code, password }, "Could not reset your password. Please try again.")

export async function logout() {
    try {
        const response = await api.post("/api/auth/logout")
        return response.data
    } catch {
        return null
    }
}

export async function getMe() {
    try {
        const response = await api.get("/api/auth/get-me")
        return response.data
    } catch {
        return null
    }
}
