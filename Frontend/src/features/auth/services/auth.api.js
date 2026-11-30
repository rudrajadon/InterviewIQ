import axios from "axios"


const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL ?? (import.meta.env.DEV ? "http://localhost:3000" : import.meta.env.BASE_URL.replace(/\/$/, "")),
    withCredentials: true
})

const toError = (err, fallback) => new Error(err?.response?.data?.message || fallback)

export async function register({ username, email, password }) {
    try {
        const response = await api.post('/api/auth/register', {
            username, email, password
        })
        return response.data
    } catch (err) {
        throw toError(err, "Could not create your account. Please try again.")
    }
}

export async function login({ email, password }) {
    try {
        const response = await api.post("/api/auth/login", {
            email, password
        })
        return response.data
    } catch (err) {
        throw toError(err, "Could not log you in. Please try again.")
    }
}

export async function logout() {
    try {
        const response = await api.get("/api/auth/logout")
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
