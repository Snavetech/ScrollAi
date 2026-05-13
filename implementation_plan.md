# 🌌 Project Antigravity — Phase 1 MVP Implementation Plan

Building the scroll-native AI learning ecosystem from the [PRD](file:///C:/Users/Ismail/.gemini/antigravity/brain/62348ae4-dcae-45ae-9662-ff490397e938/implementation_plan.md).

## Scope

Phase 1 MVP features (from PRD §5.1):
1. **Document Upload** — PDF and plain text upload with processing pipeline
2. **AI Concept Extraction** — Break documents into atomic concept cards via Gemini
3. **Scroll Learning Feed** — Vertical scroll interface, one idea per card
4. **Split-Reveal Cards** — Question → Hint → Answer interaction
5. **Micro-Quiz System** — MCQ questions every 5–7 cards
6. **Basic Progress Tracking** — Cards completed, quiz score, session count
7. **Difficulty Selection** — Easy / Medium / Hard
8. **Session Completion** — Clear "session complete" ending screen

---

## User Review Required

> [!IMPORTANT]
> **Database Choice for MVP:** Using **SQLite via Prisma** instead of PostgreSQL to eliminate external DB setup during development. Trivially swappable to PostgreSQL for production by changing one line in `schema.prisma`.

> [!IMPORTANT]
> **AI API Key:** You'll need a **Google Gemini API key** set as `GEMINI_API_KEY` in the backend `.env`. We'll use the free tier Gemini 2.0 Flash model.

> [!WARNING]
> **No Redis for MVP:** Caching will use in-memory stores. Redis is deferred to Phase 2.

> [!WARNING]
> **No Auth for MVP:** Authentication is deferred. A single default user is assumed for simplicity.

---

## Tech Stack (MVP)

| Layer | Technology | Rationale |
|---|---|---|
| **Frontend** | Next.js 15 (App Router) | Scroll-native React, SSR, file-based routing |
| **Styling** | Vanilla CSS (CSS Modules) | Full control, dark theme, per PRD design system |
| **Backend** | Node.js + Express | REST API, file handling, AI orchestration |
| **AI** | Google Gemini API (`@google/generative-ai`) | Concept extraction, quiz gen, simplification |
| **ORM** | Prisma | Type-safe queries, easy schema migrations |
| **Database** | SQLite (MVP) → PostgreSQL (prod) | Zero-config local dev |
| **File Parsing** | `pdf-parse`, raw text | PDF extraction |
| **File Storage** | Local filesystem (`/uploads`) | MVP simplicity |

---

## Project Structure

```
Scrollai/
├── frontend/                    # Next.js 15 App
│   ├── app/
│   │   ├── layout.js            # Root layout + fonts
│   │   ├── page.js              # Landing / Upload page
│   │   ├── globals.css          # Design system tokens
│   │   ├── feed/
│   │   │   └── [documentId]/
│   │   │       └── page.js      # Scroll learning feed
│   │   └── session/
│   │       └── complete/
│   │           └── page.js      # Session completion screen
│   ├── components/
│   │   ├── UploadZone.js        # Document upload UI
│   │   ├── ConceptCard.js       # Learning card component
│   │   ├── QuizCard.js          # MCQ quiz card
│   │   ├── SplitRevealCard.js   # Q→Hint→Answer card
│   │   ├── ProgressBar.js       # Session progress indicator
│   │   ├── DifficultySelector.js# Easy/Med/Hard selector
│   │   └── SessionSummary.js    # End-of-session summary
│   ├── lib/
│   │   └── api.js               # Backend API client
│   └── package.json
│
├── backend/                     # Express API Server
│   ├── src/
│   │   ├── index.js             # Express app entry
│   │   ├── routes/
│   │   │   ├── documents.js     # Upload + processing routes
│   │   │   ├── feed.js          # Card feed routes
│   │   │   ├── quiz.js          # Quiz answer routes
│   │   │   ├── progress.js      # Progress tracking routes
│   │   │   └── session.js       # Session management routes
│   │   ├── services/
│   │   │   ├── aiService.js     # Gemini API integration
│   │   │   ├── documentService.js # File parsing + ingestion
│   │   │   ├── cardService.js   # Card generation + ordering
│   │   │   └── quizService.js   # Quiz generation
│   │   ├── middleware/
│   │   │   └── errorHandler.js  # Global error handling
│   │   └── utils/
│   │       └── parsers.js       # PDF/text parsers
│   ├── prisma/
│   │   └── schema.prisma        # Database schema
│   ├── uploads/                 # Uploaded files
│   ├── .env                     # API keys
│   └── package.json
│
└── README.md
```

---

## Proposed Changes

### Step 1: Backend Scaffolding

#### [NEW] backend/package.json
Initialize Node.js project with Express, Prisma, Gemini SDK, PDF parsing, CORS, multer for file uploads.

#### [NEW] backend/src/index.js
Express server with CORS, JSON parsing, file upload middleware, route mounting, error handler. Runs on port 3001.

#### [NEW] backend/.env
Environment variables: `GEMINI_API_KEY`, `DATABASE_URL`, `PORT`.

---

### Step 2: Database Schema (Prisma)

#### [NEW] backend/prisma/schema.prisma
Core entities from PRD §4.4:
- `User` — id, email, preferences
- `Document` — id, userId, sourceType, filename, status (PENDING/PROCESSING/READY/FAILED)
- `Topic` — id, documentId, title, order
- `Concept` — id, topicId, content, difficulty, simplifications (JSON)
- `Card` — id, conceptId, type (LEARN/QUIZ/RECALL), content (JSON), level, order
- `Progress` — userId, conceptId, masteryScore, lastSeen, nextReview
- `Session` — userId, documentId, startTime, endTime, cardsCompleted, quizScore, status
- `Quiz` — id, conceptId, question, options (JSON), correctAnswer, difficulty

---

### Step 3: AI Service (Gemini Integration)

#### [NEW] backend/src/services/aiService.js
Core AI orchestration:
- `extractConcepts(text, difficulty)` — Sends document text to Gemini, returns structured JSON of topics/concepts
- `generateQuizQuestions(concept)` — Generates MCQ questions for a concept
- `simplifyContent(concept, level)` — Produces 3-level simplifications
- All prompts engineered to return strict JSON for reliable parsing
- Token management and rate limiting

---

### Step 4: Document Processing Pipeline

#### [NEW] backend/src/utils/parsers.js
- `parsePDF(buffer)` — Extracts text from PDF using `pdf-parse`
- `parseText(string)` — Passthrough for plain text
- `chunkText(text, maxChars)` — Splits long documents into processable chunks

#### [NEW] backend/src/services/documentService.js
- `processDocument(documentId)` — Full pipeline: parse → chunk → AI extract → store concepts → generate cards
- Status updates (PENDING → PROCESSING → READY)
- Error handling with FAILED status

#### [NEW] backend/src/services/cardService.js
- `generateFeed(documentId)` — Builds ordered card feed from concepts
- Interleaves quiz cards every 5–7 learning cards
- Applies difficulty filtering

---

### Step 5: API Routes

#### [NEW] backend/src/routes/documents.js
- `POST /api/documents/upload` — Multer file upload, triggers processing pipeline
- `GET /api/documents/:id/status` — Returns processing status and progress

#### [NEW] backend/src/routes/feed.js
- `GET /api/feed/:documentId` — Returns ordered card feed with pagination
- Query params: `difficulty`, `cursor`

#### [NEW] backend/src/routes/quiz.js
- `POST /api/quiz/answer` — Submit answer, returns correct/incorrect + explanation
- Updates concept mastery score

#### [NEW] backend/src/routes/progress.js
- `GET /api/progress/overview` — Aggregate stats (total cards, quizzes, sessions)
- `GET /api/progress/:conceptId` — Per-concept mastery detail

#### [NEW] backend/src/routes/session.js
- `GET /api/session/start` — Creates new learning session
- `POST /api/session/end` — Closes session with summary data

---

### Step 6: Frontend Scaffolding

#### [NEW] frontend/ (Next.js App)
Scaffold via `npx create-next-app@latest` with App Router, no Tailwind, no src dir.

#### [NEW] frontend/app/globals.css
Full design system from PRD §7:
- CSS custom properties for the dark color palette (#0F0F14 background, #6C5CE7 primary, etc.)
- Typography scale using Inter font
- Card styles with glassmorphism effects
- Smooth transition/animation tokens
- Responsive breakpoints

---

### Step 7: Frontend Components + Pages

#### [NEW] frontend/components/UploadZone.js
- Drag-and-drop file upload with visual feedback
- File type validation (PDF, TXT)
- Upload progress indicator with animated states
- Triggers backend upload → redirects to processing → feed

#### [NEW] frontend/components/ConceptCard.js
- Single-concept learning card
- Smooth scroll-snap behavior
- Glassmorphic dark surface styling
- Difficulty badge, topic breadcrumb

#### [NEW] frontend/components/SplitRevealCard.js
- Three-stage reveal: Question → tap for Hint → tap for Answer
- Micro-animations on each reveal stage
- Visual distinction from learning cards

#### [NEW] frontend/components/QuizCard.js
- Multiple-choice question card
- Option selection with instant visual feedback (correct/incorrect)
- Explanation reveal after answering
- Score contribution display

#### [NEW] frontend/components/ProgressBar.js
- Floating progress indicator showing position in feed
- Cards completed / total count
- Animated fill with gradient

#### [NEW] frontend/components/DifficultySelector.js
- Easy / Medium / Hard toggle
- Visual differentiation per level
- Persists selection in feed context

#### [NEW] frontend/components/SessionSummary.js
- End-of-session statistics display
- Cards completed, quiz accuracy, time spent
- "Session Complete" celebration animation
- Option to start new session or upload new document

#### [NEW] frontend/app/page.js
Landing page with:
- Hero section with animated branding
- Upload zone prominently centered
- Recent documents list (if any)

#### [NEW] frontend/app/feed/[documentId]/page.js
Core learning experience:
- Full-screen vertical scroll feed
- Scroll-snap to each card
- Floating progress bar
- Difficulty selector in header
- Quiz cards interleaved
- Session completion trigger at end

#### [NEW] frontend/app/session/complete/page.js
Session completion page:
- Summary statistics
- Mastery improvements
- Next steps / return to home

---

### Step 8: Frontend API Client

#### [NEW] frontend/lib/api.js
Centralized fetch wrapper:
- `uploadDocument(file, difficulty)`
- `getDocumentStatus(id)`
- `getFeed(documentId, difficulty, cursor)`
- `submitQuizAnswer(quizId, answer)`
- `getProgress()`
- `startSession(documentId)`
- `endSession(sessionId, stats)`

---

## Verification Plan

### Automated Tests
```bash
# Backend
cd backend && npm run dev          # Server starts on :3001
curl -X POST http://localhost:3001/api/documents/upload -F "file=@test.pdf"

# Frontend
cd frontend && npm run dev         # Dev server on :3000
```

### Manual Verification
1. **Upload Flow**: Upload a PDF → verify processing status transitions → verify cards generated
2. **Scroll Feed**: Navigate to feed → scroll through cards → verify scroll-snap and card rendering
3. **Quiz**: Answer quiz questions → verify correct/incorrect feedback → verify score tracking
4. **Split-Reveal**: Tap through Q→H→A stages → verify animations
5. **Session End**: Complete all cards → verify session summary screen
6. **Visual Quality**: Verify dark theme, glassmorphism, animations match PRD design spec

### Browser Recording
- Record complete user flow: Upload → Feed → Quiz → Session Complete
