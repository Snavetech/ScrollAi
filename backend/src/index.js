require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const errorHandler = require('./middleware/errorHandler');

// Route imports
const documentsRoutes = require('./routes/documents');
const feedRoutes = require('./routes/feed');
const quizRoutes = require('./routes/quiz');
const progressRoutes = require('./routes/progress');
const sessionRoutes = require('./routes/session');

const app = express();
const PORT = process.env.PORT || 3001;

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// Middleware
app.use(cors({
  origin: ['http://localhost:3000', 'http://localhost:3001'],
  credentials: true
}));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    name: 'Project Antigravity API',
    version: '1.0.0',
    timestamp: new Date().toISOString()
  });
});

// API Routes
app.use('/api/documents', documentsRoutes);
app.use('/api/feed', feedRoutes);
app.use('/api/quiz', quizRoutes);
app.use('/api/progress', progressRoutes);
app.use('/api/session', sessionRoutes);

// Error handling
app.use(errorHandler);

// Start server
app.listen(PORT, () => {
  console.log(`
  ┌─────────────────────────────────────────┐
  │                                         │
  │   🌌 Project Antigravity API Server     │
  │                                         │
  │   Running on: http://localhost:${PORT}     │
  │   Status:     Ready                     │
  │                                         │
  └─────────────────────────────────────────┘
  `);
});

module.exports = app;
