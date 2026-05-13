const express = require('express');
const { submitAnswer } = require('../services/quizService');

const router = express.Router();
const DEFAULT_USER_ID = 'default-user';

/**
 * POST /api/quiz/answer
 * Submit a quiz answer
 */
router.post('/answer', async (req, res, next) => {
  try {
    const { quizId, selectedAnswer } = req.body;

    if (!quizId || selectedAnswer === undefined) {
      return res.status(400).json({ error: 'quizId and selectedAnswer are required' });
    }

    const result = await submitAnswer(quizId, selectedAnswer, DEFAULT_USER_ID);
    res.json(result);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
