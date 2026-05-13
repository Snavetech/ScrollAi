const express = require('express');
const multer = require('multer');
const path = require('path');
const { PrismaClient } = require('@prisma/client');
const { processDocument } = require('../services/documentService');
const { v4: uuidv4 } = require('uuid');

const router = express.Router();
const prisma = new PrismaClient();

// Default user ID for MVP (no auth)
const DEFAULT_USER_ID = 'default-user';

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '../../uploads'));
  },
  filename: (req, file, cb) => {
    const uniqueName = `${uuidv4()}-${file.originalname}`;
    cb(null, uniqueName);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['application/pdf', 'text/plain'];
    const allowedExts = ['.pdf', '.txt'];
    const ext = path.extname(file.originalname).toLowerCase();

    if (allowedTypes.includes(file.mimetype) || allowedExts.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error('Only PDF and TXT files are accepted'), false);
    }
  }
});

/**
 * POST /api/documents/upload
 * Upload a document for processing
 */
router.post('/upload', upload.single('file'), async (req, res, next) => {
  try {
    // Ensure default user exists
    await prisma.user.upsert({
      where: { id: DEFAULT_USER_ID },
      create: { id: DEFAULT_USER_ID, email: 'default@antigravity.local' },
      update: {}
    });

    let rawContent = '';
    let sourceType = 'text';
    let filename = null;
    let title = 'Untitled Document';

    if (req.file) {
      // File upload
      filename = req.file.filename;
      sourceType = req.file.originalname.endsWith('.pdf') ? 'pdf' : 'text';
      title = path.basename(req.file.originalname, path.extname(req.file.originalname));

      // For text files, read content immediately
      if (sourceType === 'text') {
        const fs = require('fs');
        rawContent = fs.readFileSync(req.file.path, 'utf-8');
      }
    } else if (req.body.text) {
      // Direct text paste
      rawContent = req.body.text;
      title = req.body.title || 'Pasted Text';
      sourceType = 'text';
    } else {
      return res.status(400).json({ error: 'No file or text provided' });
    }

    const difficulty = req.body.difficulty || 'medium';

    // Create document record
    const document = await prisma.document.create({
      data: {
        userId: DEFAULT_USER_ID,
        title,
        sourceType,
        filename,
        rawContent,
        difficulty,
        status: 'PENDING'
      }
    });

    // Process document asynchronously
    processDocument(document.id).catch(err => {
      console.error(`[ROUTE] Background processing failed for ${document.id}:`, err.message);
    });

    res.status(201).json({
      id: document.id,
      title: document.title,
      status: document.status,
      message: 'Document uploaded and processing started'
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/documents/upload-text
 * Upload plain text directly
 */
router.post('/upload-text', async (req, res, next) => {
  try {
    const { text, title, difficulty } = req.body;

    if (!text || text.trim().length === 0) {
      return res.status(400).json({ error: 'Text content is required' });
    }

    // Ensure default user exists
    await prisma.user.upsert({
      where: { id: DEFAULT_USER_ID },
      create: { id: DEFAULT_USER_ID, email: 'default@antigravity.local' },
      update: {}
    });

    const document = await prisma.document.create({
      data: {
        userId: DEFAULT_USER_ID,
        title: title || 'Pasted Text',
        sourceType: 'text',
        rawContent: text,
        difficulty: difficulty || 'medium',
        status: 'PENDING'
      }
    });

    // Process asynchronously
    processDocument(document.id).catch(err => {
      console.error(`[ROUTE] Background processing failed for ${document.id}:`, err.message);
    });

    res.status(201).json({
      id: document.id,
      title: document.title,
      status: document.status,
      message: 'Text uploaded and processing started'
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/documents/:id/status
 * Check document processing status
 */
router.get('/:id/status', async (req, res, next) => {
  try {
    const document = await prisma.document.findUnique({
      where: { id: req.params.id },
      select: {
        id: true,
        title: true,
        status: true,
        totalCards: true,
        errorMessage: true,
        difficulty: true,
        createdAt: true
      }
    });

    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    res.json(document);
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/documents
 * List all documents for the default user
 */
router.get('/', async (req, res, next) => {
  try {
    const documents = await prisma.document.findMany({
      where: { userId: DEFAULT_USER_ID },
      select: {
        id: true,
        title: true,
        status: true,
        totalCards: true,
        difficulty: true,
        sourceType: true,
        createdAt: true
      },
      orderBy: { createdAt: 'desc' }
    });

    res.json({ documents });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
