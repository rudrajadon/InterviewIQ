const { GoogleGenAI } = require("@google/genai")
const { z } = require("zod")
const { zodToJsonSchema } = require("zod-to-json-schema")

async function launchBrowser() {
    if (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME) {
        const chromiumModule = await import("@sparticuz/chromium")
        const chromium = chromiumModule.default || chromiumModule
        const puppeteerModule = await import("puppeteer-core")
        const puppeteer = puppeteerModule.default || puppeteerModule
        return puppeteer.launch({
            args: chromium.args,
            executablePath: await chromium.executablePath(),
            headless: true
        })
    }
    const puppeteer = require("puppeteer")
    return puppeteer.launch()
}

const ai = new GoogleGenAI({
    apiKey: process.env.GOOGLE_GENAI_API_KEY
})

/*
 * Gemini models are often overloaded (HTTP 503 "high demand") or slow, and
 * which one is affected changes from day to day. So each call walks a chain
 * of models: every attempt gets its own time limit, an overloaded or missing
 * model is skipped right away, and the whole chain stays inside one overall
 * budget so the user gets an answer (or a clear error) well before the
 * serverless function is killed (300 s on Vercel) or the browser gives up
 * (240 s).
 */
const MODELS = [
    { model: "gemini-2.5-flash", thinkingConfig: { thinkingBudget: 0 }, timeoutMs: 60 * 1000 },
    { model: "gemini-flash-latest", thinkingConfig: { thinkingBudget: 512 }, timeoutMs: 60 * 1000 },
    { model: "gemini-flash-lite-latest", thinkingConfig: { thinkingBudget: 0 }, timeoutMs: 45 * 1000 },
    { model: "gemini-2.5-flash-lite", thinkingConfig: { thinkingBudget: 0 }, timeoutMs: 45 * 1000 },
    { model: "gemini-3-flash-preview", thinkingConfig: { thinkingLevel: "LOW" }, timeoutMs: 60 * 1000 },
]
const TOTAL_BUDGET_MS = Number(process.env.AI_TOTAL_BUDGET_MS) || 220 * 1000
const MIN_ATTEMPT_MS = 15 * 1000

function withTimeout(promise, ms, controller) {
    let timer
    const timeout = new Promise((_, reject) => {
        timer = setTimeout(() => {
            controller.abort()
            reject(new Error(`timed out after ${Math.round(ms / 1000)}s`))
        }, ms)
    })
    return Promise.race([ promise, timeout ]).finally(() => clearTimeout(timer))
}

async function generateJson({ prompt, schema, label }) {
    const deadline = Date.now() + TOTAL_BUDGET_MS
    const errors = []
    for (const { model, thinkingConfig, timeoutMs } of MODELS) {
        const remaining = deadline - Date.now()
        if (remaining < MIN_ATTEMPT_MS) break
        const limit = Math.min(timeoutMs, remaining)
        const startedAt = Date.now()
        const controller = new AbortController()
        try {
            const response = await withTimeout(ai.models.generateContent({
                model,
                contents: prompt,
                config: {
                    responseMimeType: "application/json",
                    responseSchema: zodToJsonSchema(schema),
                    thinkingConfig,
                    abortSignal: controller.signal,
                }
            }), limit, controller)
            const data = JSON.parse(response.text)
            console.log(`${label}: ${model} answered in ${Date.now() - startedAt} ms`)
            return data
        } catch (err) {
            const message = String(err?.message || err)
            errors.push(`${model}: ${message.slice(0, 200)}`)
            console.error(`${label}: ${model} failed after ${Date.now() - startedAt} ms:`, message)
        }
    }
    console.error(`${label}: every model failed`, errors)
    const err = new Error("The AI service is busy right now. Please try again in a minute.")
    err.status = 503
    throw err
}


const interviewReportSchema = z.object({
    matchScore: z.number().describe("A score between 0 and 100 indicating how well the candidate's profile matches the job describe"),
    technicalQuestions: z.array(z.object({
        question: z.string().describe("The technical question can be asked in the interview"),
        intention: z.string().describe("The intention of interviewer behind asking this question"),
        answer: z.string().describe("How to answer this question, what points to cover, what approach to take etc.")
    })).describe("Technical questions that can be asked in the interview along with their intention and how to answer them"),
    behavioralQuestions: z.array(z.object({
        question: z.string().describe("The technical question can be asked in the interview"),
        intention: z.string().describe("The intention of interviewer behind asking this question"),
        answer: z.string().describe("How to answer this question, what points to cover, what approach to take etc.")
    })).describe("Behavioral questions that can be asked in the interview along with their intention and how to answer them"),
    skillGaps: z.array(z.object({
        skill: z.string().describe("The skill which the candidate is lacking"),
        severity: z.enum([ "low", "medium", "high" ]).describe("The severity of this skill gap, i.e. how important is this skill for the job and how much it can impact the candidate's chances")
    })).describe("List of skill gaps in the candidate's profile along with their severity"),
    preparationPlan: z.array(z.object({
        day: z.number().describe("The day number in the preparation plan, starting from 1"),
        focus: z.string().describe("The main focus of this day in the preparation plan, e.g. data structures, system design, mock interviews etc."),
        tasks: z.array(z.string()).describe("List of tasks to be done on this day to follow the preparation plan, e.g. read a specific book or article, solve a set of problems, watch a video etc.")
    })).describe("A day-wise preparation plan for the candidate to follow in order to prepare for the interview effectively"),
    title: z.string().describe("The title of the job for which the interview report is generated"),
})

async function generateInterviewReport({ resume, selfDescription, jobDescription }) {


    const prompt = `Generate an interview report for a candidate with the following details:
                        Resume: ${resume}
                        Self Description: ${selfDescription}
                        Job Description: ${jobDescription}
`

    return generateJson({ prompt, schema: interviewReportSchema, label: "Interview report" })


}



async function generatePdfFromHtml(htmlContent) {
    const browser = await launchBrowser()
    const page = await browser.newPage();
    await page.setContent(htmlContent, { waitUntil: "load", timeout: 20000 })

    const pdfBuffer = await page.pdf({
        format: "A4", margin: {
            top: "20mm",
            bottom: "20mm",
            left: "15mm",
            right: "15mm"
        }
    })

    await browser.close()

    return pdfBuffer
}

async function generateResumePdf({ resume, selfDescription, jobDescription }) {

    const startedAt = Date.now()

    const resumePdfSchema = z.object({
        html: z.string().describe("The HTML content of the resume which can be converted to PDF using any library like puppeteer")
    })

    const prompt = `Generate resume for a candidate with the following details:
                        Resume: ${resume}
                        Self Description: ${selfDescription}
                        Job Description: ${jobDescription}

                        the response should be a JSON object with a single field "html" which contains the HTML content of the resume which can be converted to PDF using any library like puppeteer.
                        The resume should be tailored for the given job description and should highlight the candidate's strengths and relevant experience. The HTML content should be well-formatted and structured, making it easy to read and visually appealing.
                        The content of resume should be not sound like it's generated by AI and should be as close as possible to a real human-written resume.
                        you can highlight the content using some colors or different font styles but the overall design should be simple and professional.
                        The content should be ATS friendly, i.e. it should be easily parsable by ATS systems without losing important information.
                        The resume should not be so lengthy, it should ideally be 1-2 pages long when converted to PDF. Focus on quality rather than quantity and make sure to include all the relevant information that can increase the candidate's chances of getting an interview call for the given job description.
                    `

    const jsonContent = await generateJson({ prompt, schema: resumePdfSchema, label: "Resume HTML" })

    const pdfBuffer = await generatePdfFromHtml(jsonContent.html)
    console.log(`Resume PDF ready in ${Date.now() - startedAt} ms`)

    return pdfBuffer

}

module.exports = { generateInterviewReport, generateResumePdf }