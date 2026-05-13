const express = require('express');
const { PrismaClient } = require('@prisma/client');

const router = express.Router();
const prisma = new PrismaClient();
const DEFAULT_USER_ID = 'default-user';

/**
 * GET /api/progress/overview
 * Get aggregate progress stats for the user
 */
router.get('/overview', async (req, res, next) => {
  try {
    const [totalProgress, sessions, quizStats] = await Promise.all([
      // Get all concept progress
      prisma.progress.findMany({
        where: { userId: DEFAULT_USER_ID }
      }),
      // Get session stats
      prisma.session.findMany({
        where: { userId: DEFAULT_USER_ID },
        orderBy: { startTime: 'desc' },
        take: 10
      }),
      // Get quiz performance
      prisma.progress.aggregate({
        where: { userId: DEFAULT_USER_ID },
        _avg: { masteryScore: true },
        _count: true
      })
    ]);

    const mastered = totalProgress.filter(p => p.state === 'MASTERED').length;
    const strong = totalProgress.filter(p => p.state === 'STRONG').length;
    const weak = totalProgress.filter(p => p.state === 'WEAK').length;
    const totalSessions = sessions.length;
    const totalCardsCompleted = sessions.reduce((sum, s) => sum + s.cardsCompleted, 0);

    res.json({
      conceptsStudied: totalProgress.length,
      mastered,
      strong,
      weak,
      averageMastery: Math.round(quizStats._avg.masteryScore || 0),
      totalSessions,
      totalCardsCompleted,
      recentSessions: sessions.slice(0, 5).map(s => ({
        id: s.id,
        documentId: s.documentId,
        cardsCompleted: s.cardsCompleted,
        quizAccuracy: s.quizTotal > 0 ? Math.round((s.quizCorrect / s.quizTotal) * 100) : 0,
        startTime: s.startTime,
        status: s.status
      }))
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/progress/:conceptId
 * Get progress for a specific concept
 */
router.get('/:conceptId', async (req, res, next) => {
  try {
    const progress = await prisma.progress.findUnique({
      where: {
        userId_conceptId: {
          userId: DEFAULT_USER_ID,
          conceptId: req.params.conceptId
        }
      }
    });

    if (!progress) {
      return res.json({
        state: 'UNSEEN',
        masteryScore: 0,
        timesReviewed: 0
      });
    }

    res.json(progress);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
