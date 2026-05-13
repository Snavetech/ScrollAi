# 🌌 Project Antigravity

> **Scroll to Mastery** — AI-powered scroll-native learning ecosystem that transforms any document into adaptive, retention-optimized micro-learning experiences.

## Quick Start

### Prerequisites
- Node.js 18+
- A [Google Gemini API key](https://makersuite.google.com/app/apikey)

### 1. Backend Setup
```bash
cd backend
npm install
```

Create `.env` file (or edit the existing one):
```env
PORT=3001
DATABASE_URL="file:./dev.db"
GEMINI_API_KEY="your-gemini-api-key-here"
```

Initialize the database:
```bash
npx prisma migrate dev --name init
```

Start the server:
```bash
npm run dev
```

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

### 3. Open the App
Visit [http://localhost:3000](http://localhost:3000)

## How It Works

1. **Upload** a PDF or paste text
2. **AI processes** your content — extracting atomic concepts, generating quiz questions, and creating split-reveal cards
3. **Scroll** through your personalized learning feed
4. **Learn** via concept cards, split-reveal interactions, and micro-quizzes
5. **Track** your progress and complete learning sessions

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 15 (App Router) |
| Backend | Node.js + Express |
| AI | Google Gemini API |
| Database | SQLite (via Prisma) |
| Styling | Vanilla CSS (dark theme) |

## Project Structure

```
├── frontend/          # Next.js app
│   ├── app/           # Pages (landing, feed, session)
│   ├── components/    # UI components
│   └── lib/           # API client
│
├── backend/           # Express API
│   ├── src/
│   │   ├── routes/    # API endpoints
│   │   ├── services/  # AI, document, card, quiz services
│   │   └── utils/     # Parsers
│   └── prisma/        # Database schema
```

---

*Every scroll brings you closer to mastery ✨*
