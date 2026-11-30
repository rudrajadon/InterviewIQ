# InterviewIQ 🎯

**Live:** https://rudrajadon.in/interviewiq/

An AI-powered interview preparation platform that generates personalized interview reports, technical and behavioral questions, skill gap analysis, and tailored preparation roadmaps using Google's Gemini AI.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Node](https://img.shields.io/badge/node-%3E%3D18.0.0-brightgreen)
![React](https://img.shields.io/badge/react-19.2.0-blue)

## ✨ Features

- **AI-Powered Analysis**: Leverages Google Gemini AI to analyze resumes, self-descriptions, and job descriptions
- **Match Score**: Get a personalized match score (0-100) indicating how well you fit the role
- **Technical Questions**: Receive role-specific technical questions with detailed answers and interviewer intentions
- **Behavioral Questions**: Practice behavioral questions tailored to your experience and the target role
- **Skill Gap Analysis**: Identify missing skills with severity ratings (low, medium, high)
- **Preparation Roadmap**: Get a day-by-day preparation plan customized to your needs
- **Resume Generator**: Generate ATS-friendly, tailored resumes in PDF format
- **Secure Authentication**: JWT-based authentication with cookie management and token blacklisting
- **Modern UI**: Clean, responsive interface built with React and SCSS

## 🏗️ Tech Stack

### Backend
- **Node.js & Express**: RESTful API server
- **MongoDB & Mongoose**: Database and ODM
- **Google Gemini AI**: AI-powered interview report generation
- **JWT & bcrypt**: Authentication and password hashing
- **Puppeteer**: PDF generation from HTML
- **Zod**: Schema validation
- **Multer**: File upload handling (resume PDFs)

### Frontend
- **React 19**: UI library
- **React Router**: Client-side routing
- **Vite**: Build tool and dev server
- **Axios**: HTTP client
- **SCSS**: Styling with CSS preprocessing

## 📁 Project Structure

```
interview-ai-yt-main/
├── Backend/
│   ├── src/
│   │   ├── config/          # Database configuration
│   │   ├── controllers/     # Request handlers
│   │   ├── middlewares/     # Auth and file upload middlewares
│   │   ├── models/          # MongoDB schemas
│   │   ├── routes/          # API routes
│   │   └── services/        # AI service integration
│   └── server.js            # Entry point
│
└── Frontend/
    └── src/
        ├── features/
        │   ├── auth/        # Authentication module
        │   └── interview/   # Interview preparation module
        ├── style/           # Global styles
        └── main.jsx         # Entry point
```

## 🚀 Getting Started

### Prerequisites

- Node.js (v18 or higher)
- MongoDB (local or Atlas)
- Google Gemini API Key

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/rudrajadon/InterviewIQ.git
   cd InterviewIQ
   ```

2. **Setup Backend**
   ```bash
   cd Backend
   npm install
   ```

   Create a `.env` file in the Backend directory:
   ```env
   PORT=3000
   MONGODB_URI=your_mongodb_connection_string
   JWT_SECRET=your_jwt_secret_key
   GOOGLE_GENAI_API_KEY=your_google_gemini_api_key
   ```

3. **Setup Frontend**
   ```bash
   cd ../Frontend
   npm install
   ```

   Update the API base URL in `Frontend/src/features/auth/services/auth.api.js` and `Frontend/src/features/interview/services/interview.api.js` if needed (defaults to `http://localhost:3000`).

### Running the Application

1. **Start MongoDB** (if running locally)

2. **Start Backend Server**
   ```bash
   cd Backend
   npm run dev
   ```
   Server runs on `http://localhost:3000`

3. **Start Frontend Development Server**
   ```bash
   cd Frontend
   npm run dev
   ```
   Frontend runs on `http://localhost:5173`

## 📖 API Endpoints

### Authentication
- `POST /api/auth/register` - Register a new user
- `POST /api/auth/login` - Login user
- `POST /api/auth/logout` - Logout user (requires auth)
- `GET /api/auth/user` - Get current user (requires auth)

### Interview
- `POST /api/interview/generate` - Generate interview report (requires auth, file upload)
- `GET /api/interview/reports` - Get all user reports (requires auth)
- `GET /api/interview/:id` - Get specific report (requires auth)
- `GET /api/interview/:id/resume` - Download tailored resume PDF (requires auth)

## 🎨 Screenshots

<!-- Add screenshots here when available -->

## 🔐 Security Features

- Password hashing with bcrypt
- JWT token-based authentication
- HTTP-only cookies for token storage
- Token blacklisting on logout
- Protected routes with authentication middleware
- CORS configuration

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📝 License

This project is licensed under the ISC License.

## 👨‍💻 Author

**Rudra Jadon**
- GitHub: [@rudrajadon](https://github.com/rudrajadon)

## 🙏 Acknowledgments

- Google Gemini AI for powerful AI capabilities
- React team for the amazing UI library
- All contributors who help improve this project

## 📧 Contact

For questions or feedback, please open an issue on GitHub.

---

Made with ❤️ by Rudra Jadon

## 🚀 Deployment (rudrajadon.in/interviewiq)

The repository root is a Vercel project:

- `npm run build` builds `Frontend/` with Vite (base `/interviewiq/`) into `dist/interviewiq`.
- `api/index.js` runs the Express app from `Backend/` as one serverless function, reachable at `/interviewiq/api/*` (same origin as the site, so the login cookie just works).
- Resume PDFs use `puppeteer-core` with `@sparticuz/chromium` on Vercel and regular `puppeteer` locally.
- The portfolio (rudrajadon.in) rewrites `/interviewiq/*` to this project.

Environment variables to set in the Vercel project (never commit them): `MONGO_URI` (MongoDB Atlas; allow 0.0.0.0/0 in Network Access, since Vercel has no fixed IP), `JWT_SECRET`, `GOOGLE_GENAI_API_KEY`. Redeploy after changing them. Optional: `CORS_ORIGIN` (comma-separated, only needed when the frontend runs on another origin; defaults to `http://localhost:5173`).

Local development is unchanged: `cd Backend && npm install && npm run dev`, and `cd Frontend && npm install && npm run dev`.
