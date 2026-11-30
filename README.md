# InterviewIQ

**Live:** [rudrajadon.in/interviewiq](https://rudrajadon.in/interviewiq/)

InterviewIQ turns a job description and your resume into an interview prep plan. Paste the job, upload your resume (or write a short summary), and about 30 seconds later you get:

- a **match score** for the role,
- the **technical and behavioral questions** you're likely to be asked, each with why the interviewer asks it and a model answer,
- your **skill gaps**, ranked by how much they matter,
- a **day-by-day preparation plan**,
- and a **resume rewritten for that job**, downloadable as a PDF.

![Interview plan report](docs/screenshots/report.jpg)

## Features

- **Resume parsing.** Upload a PDF (up to 3 MB). The text is extracted on the server with `pdf-parse`. A short self-description works too, on its own or alongside the resume.
- **AI report.** Google Gemini reads the job, the resume and the self-description and returns a structured report. Its output is constrained to a JSON schema generated from Zod, and Mongoose validates it again before it is saved.
- **Practice tools.** Expand any question to see the intention and model answer, copy the answer, and mark it as practiced. Road map tasks can be ticked off. Progress is saved per report in the browser.
- **Tailored resume PDF.** The AI writes an HTML resume aimed at the job, and Puppeteer renders it to PDF.
- **History.** Every report you generate is saved to your account and listed on the home page.
- **Accounts.** Sign up with email and password, then confirm the email with a 6-digit code before the account works. Forgot-password resets with a code too. Passwords are hashed with bcrypt, codes are stored only as keyed hashes and expire in 15 minutes, logins lock for 15 minutes after 8 wrong passwords, sessions are 7-day JWTs in HTTP-only cookies, logging out blacklists the token, and a password reset signs out every other device.

| New plan | Road map |
| --- | --- |
| ![New plan form](docs/screenshots/new-plan.jpg) | ![Road map](docs/screenshots/roadmap.jpg) |

## Tech stack

| | |
| --- | --- |
| **Frontend** | React 19, React Router 7, Vite, SCSS, Axios |
| **Backend** | Node.js, Express 5, Mongoose (MongoDB), Multer, Zod |
| **AI** | Google Gemini via `@google/genai` |
| **PDF** | `pdf-parse` to read resumes; Puppeteer to write them (`puppeteer-core` + `@sparticuz/chromium` on Vercel) |
| **Auth** | Email codes (Nodemailer or Resend), JWT in HTTP-only cookies, bcryptjs, token blacklist |
| **Hosting** | Vercel (static site + one serverless function), MongoDB Atlas |

## Project structure

```
InterviewIQ/
├── api/index.js          # Vercel function: runs the Express app from Backend/
├── vercel.json           # Rewrites for /interviewiq and /interviewiq/api
├── package.json          # Vercel build: builds Frontend into dist/interviewiq
├── Backend/
│   ├── server.js         # Local entry point (loads .env, connects to MongoDB)
│   └── src/
│       ├── app.js        # Express app, CORS, routes mounted at /api and /interviewiq/api
│       ├── config/       # MongoDB connection
│       ├── controllers/  # Auth and interview handlers
│       ├── middlewares/  # Auth (JWT) and file upload (Multer, 3 MB PDF limit)
│       ├── models/       # User, InterviewReport, token blacklist
│       ├── routes/       # /api/auth and /api/interview
│       └── services/     # Gemini prompts and PDF rendering
└── Frontend/
    └── src/
        ├── components/   # Shared UI (top bar, score ring, toasts)
        ├── features/
        │   ├── auth/     # Login, register, session context
        │   └── interview/# Home (new plan + history) and report pages
        └── style/        # Design tokens and shared styles
```

## Running locally

You need Node.js 22 or newer, a MongoDB database (local or Atlas) and a Google Gemini API key.

```bash
git clone https://github.com/rudrajadon/InterviewIQ.git
cd InterviewIQ
```

**Backend** (runs on http://localhost:3000):

```bash
cd Backend
npm install
# create Backend/.env with the variables below
npm run dev
```

**Frontend** (runs on http://localhost:5173 and talks to the backend on port 3000):

```bash
cd Frontend
npm install
npm run dev
```

### Environment variables

Put these in `Backend/.env` for local development, or in the Vercel project settings for production. Never commit real values.

| Variable | Required | What it is |
| --- | --- | --- |
| `MONGO_URI` | yes | MongoDB connection string. On Atlas, allow `0.0.0.0/0` under Network Access when deploying to Vercel, since Vercel has no fixed IP. |
| `JWT_SECRET` | yes | Any long random string, used to sign session tokens. |
| `GOOGLE_GENAI_API_KEY` | yes | Google Gemini API key. |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | yes in production (or Resend below) | Mail server for sign-in codes. For Gmail: `smtp.gmail.com`, `465`, your Gmail address, and a Google [app password](https://myaccount.google.com/apppasswords) (needs 2-step verification). |
| `RESEND_API_KEY` + `MAIL_FROM` | alternative to SMTP | Send codes through [Resend](https://resend.com) instead. `MAIL_FROM` must be on a domain verified in Resend, e.g. `InterviewIQ <no-reply@rudrajadon.in>`. |
| `MAIL_FROM` | no | Sender shown on the emails. Defaults to `InterviewIQ <SMTP_USER>`. |
| `PORT` | no | Local backend port. Defaults to `3000`. |
| `CORS_ORIGIN` | no | Comma-separated allowed origins, only needed when the frontend is served from another origin. Defaults to `http://localhost:5173`. |

Without any mail settings, local development prints each code in the backend terminal instead of emailing it. Production refuses to send codes until mail is set up.

The frontend also reads an optional `VITE_API_URL` if you want it to call an API on a different origin.

## API

All routes are served under `/api` (and also under `/interviewiq/api` in production). Routes marked 🔒 need the session cookie.

| Method | Route | Description |
| --- | --- | --- |
| `POST` | `/api/auth/register` | Create an unconfirmed account and email a code (`username`, `email`, `password`) |
| `POST` | `/api/auth/verify-email` | Confirm the code and start a session (`email`, `code`) |
| `POST` | `/api/auth/resend-code` | Send a new code (`email`, `purpose`: `verify` or `reset`) |
| `POST` | `/api/auth/login` | Log in (`email`, `password`). Answers `403` with `needsVerification` if the email isn't confirmed yet |
| `POST` | `/api/auth/forgot-password` | Email a reset code (`email`) |
| `POST` | `/api/auth/reset-password` | Set a new password with the code (`email`, `code`, `password`) |
| `POST` | `/api/auth/logout` | Log out and blacklist the token |
| `GET` | `/api/auth/get-me` | Current user, or `{ user: null }` when signed out |
| `POST` | `/api/interview` 🔒 | Generate a report. Multipart form: `jobDescription`, `selfDescription`, `resume` (PDF) |
| `GET` | `/api/interview` 🔒 | List your reports |
| `GET` | `/api/interview/report/:interviewId` 🔒 | Get one report |
| `POST` | `/api/interview/resume/pdf/:interviewReportId` 🔒 | Download the tailored resume as a PDF |

## Deployment

The repository root is a Vercel project:

- `npm run build` builds `Frontend/` with Vite (base path `/interviewiq/`) into `dist/interviewiq`.
- `api/index.js` runs the Express app as a single serverless function at `/interviewiq/api/*`, on the same origin as the site so the login cookie just works.
- The portfolio at rudrajadon.in rewrites `/interviewiq/*` to this project.
- Pushing to `main` deploys to production. After changing environment variables, redeploy.

## License

ISC

## Author

Built by **Rudra Pratap Singh Jadon**. [Portfolio](https://rudrajadon.in) · [GitHub](https://github.com/rudrajadon)
