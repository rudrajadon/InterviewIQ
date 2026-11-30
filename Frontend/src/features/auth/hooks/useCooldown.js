import { useEffect, useState } from "react";

// Seconds left before "Resend code" can be pressed again.
export const useCooldown = (initial = 0) => {
    const [ left, setLeft ] = useState(initial)
    useEffect(() => {
        if (left <= 0) return
        const t = setTimeout(() => setLeft(v => v - 1), 1000)
        return () => clearTimeout(t)
    }, [ left ])
    return [ left, setLeft ]
}
