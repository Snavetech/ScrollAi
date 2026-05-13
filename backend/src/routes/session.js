const express = require('express');
const { PrismaClient } = require('@prisma/client');

const router = express.Router();
const prisma = new PrismaClient();
const DEFAULT_USER_ID = 'default-user';

/**
 * POST /api/session/start
 * Start a new learning session
 */
router.post('/start', async (req, res, next) => {
  try {
    const { documentId, difficulty } = req.body;

    if (!documentId) {
      return res.status(400).json({ error: 'documentId is required' });
    }

    // Check document exists and is ready
    const document = await prisma.document.findUnique({
      where: { id: documentId }
    });

    if (!document) {
      return res.status(404).json({ error: 'Document not found' });
    }

    if (document.status !== 'READY') {
      return res.status(400).json({
        error: 'Document not ready',
        status: document.status
      });
    }

    // Ensure default user exists
    await prisma.user.upsert({
      where: { id: DEFAULT_USER_ID },
      create: { id: DEFAULT_USER_ID, email: 'default@antigravity.local' },
      update: {}
    });

    // Create session
    const session = await prisma.session.create({
      data: {
        userId: DEFAULT_USER_ID,
        documentId,
        difficulty: difficulty || document.difficulty,
        totalCards: document.totalCards,
        status: 'ACTIVE'
      }
    });

    res.status(201).json({
      id: session.id,
      documentId: session.documentId,
      totalCards: session.totalCards,
      difficulty: session.difficulty,
      status: session.status,
      startTime: session.startTime
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/session/:id/end
 * End a learning session with summary
 */
router.post('/:id/end', async (req, res, next) => {
  try {
    const { cardsCompleted, quizCorrect, quizTotal } = req.body;

    const session = await prisma.session.update({
      where: { id: req.params.id },
      data: {
        status: 'COMPLETED',
        cardsCompleted: cardsCompleted || 0,
        quizCorrect: quizCorrect || 0,
        quizTotal: quizTotal || 0,
        endTime: new Date()
      }
    });

    // Calculate session duration
    const durationMs = session.endTime - session.startTime;
    const durationMin = Math.round(durationMs / 60000);

    res.json({
      id: session.id,
      status: 'COMPLETED',
      cardsCompleted: session.cardsCompleted,
      totalCards: session.totalCards,
      quizAccuracy: session.quizTotal > 0
        ? Math.round((session.quizCorrect / session.quizTotal) * 100)
        : 0,
      durationMinutes: durationMin,
      startTime: session.startTime,
      endTime: session.endTime
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/session/:id/progress
 * Update session progress (cards completed, quiz scores)
 */
router.post('/:id/progress', async (req, res, next) => {
  try {
    const { cardsCompleted, quizCorrect, quizTotal } = req.body;

    const session = await prisma.session.update({
      where: { id: req.params.id },
      data: {
        cardsCompleted: cardsCompleted || undefined,
        quizCorrect: quizCorrect || undefined,
        quizTotal: quizTotal || undefined
      }
    });

    res.json({
      id: session.id,
      cardsCompleted: session.cardsCompleted,
      totalCards: session.totalCards,
      quizCorrect: session.quizCorrect,
      quizTotal: session.quizTotal
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
