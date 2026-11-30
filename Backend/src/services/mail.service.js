const nodemailer = require("nodemailer")

/**
 * Sends the 6-digit sign-in codes.
 *
 * Two ways to send, checked in this order:
 *  1. Resend (https://resend.com): set RESEND_API_KEY and MAIL_FROM.
 *  2. Any SMTP server, for example Gmail with an app password:
 *     SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS and optionally MAIL_FROM.
 *
 * With neither set, local development prints the code in the terminal, and
 * production refuses (so nobody can get past verification without an inbox).
 */

const isProduction = process.env.NODE_ENV === "production" || Boolean(process.env.VERCEL)

function mailFrom() {
    return process.env.MAIL_FROM || (process.env.SMTP_USER ? `InterviewIQ <${process.env.SMTP_USER}>` : "")
}

function isMailConfigured() {
    if (process.env.RESEND_API_KEY && process.env.MAIL_FROM) return true
    return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS)
}

let transporter = null
function smtp() {
    if (!transporter) {
        const port = Number(process.env.SMTP_PORT || 465)
        transporter = nodemailer.createTransport({
            host: process.env.SMTP_HOST,
            port,
            secure: port === 465,
            auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
        })
    }
    return transporter
}

const COPY = {
    verify: {
        subject: (code) => `${code} is your InterviewIQ verification code`,
        heading: "Confirm your email",
        body: "Enter this code to finish creating your InterviewIQ account."
    },
    reset: {
        subject: (code) => `${code} is your InterviewIQ password reset code`,
        heading: "Reset your password",
        body: "Enter this code to choose a new password for your InterviewIQ account."
    }
}

function renderEmail({ purpose, code, username, minutes }) {
    const copy = COPY[ purpose ]
    const name = String(username || "there").replace(/[<>&"]/g, "")
    const text = [
        `Hi ${name},`,
        "",
        copy.body,
        "",
        `    ${code}`,
        "",
        `The code expires in ${minutes} minutes. If you didn't ask for it, you can ignore this email: nothing changes on your account.`,
        "",
        "InterviewIQ · rudrajadon.in/interviewiq"
    ].join("\n")

    const html = `<!doctype html>
<html><body style="margin:0;padding:0;background:#f6f5f0;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f6f5f0;padding:40px 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#14180f;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:460px;background:#ffffff;border:1px solid #e3e2da;border-radius:14px;">
        <tr><td style="padding:28px 32px 0;">
          <span style="display:inline-block;width:28px;height:28px;line-height:28px;text-align:center;border-radius:8px;background:#14180f;color:#b6f24c;font-weight:700;font-size:13px;">iq</span>
          <span style="font-weight:600;font-size:15px;vertical-align:middle;margin-left:8px;">InterviewIQ</span>
        </td></tr>
        <tr><td style="padding:24px 32px 8px;">
          <h1 style="margin:0 0 8px;font-family:Georgia,'Times New Roman',serif;font-weight:400;font-size:28px;line-height:1.15;">${copy.heading}</h1>
          <p style="margin:0;color:#3a3f35;font-size:15px;line-height:1.6;">Hi ${name}, ${copy.body.charAt(0).toLowerCase() + copy.body.slice(1)}</p>
        </td></tr>
        <tr><td style="padding:20px 32px;">
          <div style="background:#f6f5f0;border:1px solid #e3e2da;border-radius:10px;padding:18px;text-align:center;font-family:'SFMono-Regular',Menlo,Consolas,monospace;font-size:32px;font-weight:600;letter-spacing:10px;">${code}</div>
        </td></tr>
        <tr><td style="padding:0 32px 28px;color:#6f7468;font-size:13px;line-height:1.6;">
          The code expires in ${minutes} minutes. If you didn't ask for it, you can ignore this email. Nothing changes on your account.
        </td></tr>
      </table>
      <p style="margin:16px 0 0;color:#6f7468;font-size:12px;">InterviewIQ · rudrajadon.in/interviewiq</p>
    </td></tr>
  </table>
</body></html>`

    return { subject: copy.subject(code), text, html }
}

/**
 * @returns {Promise<void>} resolves once the provider accepted the email
 */
async function sendCodeEmail({ to, purpose, code, username, minutes }) {
    const message = renderEmail({ purpose, code, username, minutes })

    if (!isMailConfigured()) {
        if (isProduction) {
            const err = new Error("Email is not set up on the server yet, so we can't send your code. Please try again later.")
            err.status = 503
            throw err
        }
        console.log(`\n[dev mail] ${purpose} code for ${to}: ${code}\n`)
        return
    }

    if (process.env.RESEND_API_KEY && process.env.MAIL_FROM) {
        const res = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${process.env.RESEND_API_KEY}`,
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ from: process.env.MAIL_FROM, to: [ to ], ...message })
        })
        if (!res.ok) {
            console.error("Resend rejected the email", res.status, await res.text().catch(() => ""))
            throw mailError()
        }
        return
    }

    try {
        await smtp().sendMail({ from: mailFrom(), to, ...message })
    } catch (err) {
        console.error("SMTP send failed", err)
        throw mailError()
    }
}

function mailError() {
    const err = new Error("We couldn't send the email just now. Please try again in a minute.")
    err.status = 502
    return err
}

module.exports = { sendCodeEmail, isMailConfigured }
