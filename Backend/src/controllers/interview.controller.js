/* pdf-parse (pdf.js) needs these browser globals; on serverless hosts they come from @napi-rs/canvas */
function loadPdfParse() {
    if (typeof globalThis.DOMMatrix === "undefined") {
        const canvas = require("@napi-rs/canvas")
        for (const name of [ "DOMMatrix", "ImageData", "Path2D" ]) {
            if (typeof globalThis[name] === "undefined" && canvas[name]) globalThis[name] = canvas[name]
        }
    }
    return require("pdf-parse")
}
const { generateInterviewReport, generateResumePdf } = require("../services/ai.service")
const interviewReportModel = require("../models/interviewReport.model")




/**
 * @description Controller to generate interview report based on user self description, resume and job description.
 */
async function generateInterViewReportController(req, res) {

    const { selfDescription = "", jobDescription = "" } = req.body

    if (!jobDescription.trim()) {
        return res.status(400).json({ message: "Please paste the job description." })
    }

    if (!req.file && !selfDescription.trim()) {
        return res.status(400).json({ message: "Please upload your resume (PDF) or write a short self-description." })
    }

    let resumeText = ""
    if (req.file) {
        if (req.file.mimetype !== "application/pdf") {
            return res.status(400).json({ message: "Please upload your resume as a PDF file." })
        }
        try {
            const pdfParse = loadPdfParse()
            const parsed = await (new pdfParse.PDFParse(Uint8Array.from(req.file.buffer))).getText()
            resumeText = parsed.text
        } catch (err) {
            console.error("Could not read resume PDF", err)
            return res.status(400).json({ message: "Could not read that PDF. Please try another file." })
        }
    }

    const interViewReportByAi = await generateInterviewReport({
        resume: resumeText,
        selfDescription,
        jobDescription
    })

    const interviewReport = await interviewReportModel.create({
        user: req.user.id,
        resume: resumeText,
        selfDescription,
        jobDescription,
        ...interViewReportByAi
    })

    res.status(201).json({
        message: "Interview report generated successfully.",
        interviewReport
    })

}

/**
 * @description Controller to get interview report by interviewId.
 */
async function getInterviewReportByIdController(req, res) {

    const { interviewId } = req.params

    const interviewReport = await interviewReportModel.findOne({ _id: interviewId, user: req.user.id })

    if (!interviewReport) {
        return res.status(404).json({
            message: "Interview report not found."
        })
    }

    res.status(200).json({
        message: "Interview report fetched successfully.",
        interviewReport
    })
}


/** 
 * @description Controller to get all interview reports of logged in user.
 */
async function getAllInterviewReportsController(req, res) {
    const interviewReports = await interviewReportModel.find({ user: req.user.id }).sort({ createdAt: -1 }).select("-resume -selfDescription -jobDescription -__v -technicalQuestions -behavioralQuestions -skillGaps -preparationPlan")

    res.status(200).json({
        message: "Interview reports fetched successfully.",
        interviewReports
    })
}


/**
 * @description Controller to generate resume PDF based on user self description, resume and job description.
 */
async function generateResumePdfController(req, res) {
    const { interviewReportId } = req.params

    const interviewReport = await interviewReportModel.findOne({ _id: interviewReportId, user: req.user.id })

    if (!interviewReport) {
        return res.status(404).json({
            message: "Interview report not found."
        })
    }

    const { resume, jobDescription, selfDescription } = interviewReport

    const pdfBuffer = await generateResumePdf({ resume, jobDescription, selfDescription })

    res.set({
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename=resume_${interviewReportId}.pdf`
    })

    // puppeteer returns a Uint8Array; Express would serialize that as JSON, so send real bytes
    res.send(Buffer.from(pdfBuffer))
}

module.exports = { generateInterViewReportController, getInterviewReportByIdController, getAllInterviewReportsController, generateResumePdfController }