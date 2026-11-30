// Same rules the server enforces, checked first so the form can say why.
export const passwordProblem = (pw) => {
    if (pw.length < 8) return "Password must be at least 8 characters."
    if (pw.length > 72) return "Password must be 72 characters or fewer."
    if (!/[a-zA-Z]/.test(pw) || !/\d/.test(pw)) return "Password must include at least one letter and one number."
    return ""
}

export const strengthOf = (pw) => {
    if (passwordProblem(pw)) return pw.length >= 8 ? 1 : 0
    let s = 2
    if (pw.length >= 12) s++
    if (/[A-Z]/.test(pw) && /[a-z]/.test(pw) && /[^A-Za-z0-9]/.test(pw)) s++
    return s
}

export const STRENGTH_LABELS = [ 'Too short', 'Add a letter and a number', 'Okay', 'Good', 'Strong' ]
