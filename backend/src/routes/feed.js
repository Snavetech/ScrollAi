const express = require('express');
const { getFeed } = require('../services/cardService');

const router = express.Router();

/**
 * GET /api/feed/:documentId
 * Get the scrollable card feed for a document
 */
router.get('/:documentId', async (req, res, next) => {
  try {
    const { documentId } = req.params;
    const { difficulty, cursor, limit } = req.query;

    const feed = await getFeed(documentId, {
      difficulty,
      cursor,
      limit: limit ? parseInt(limit) : 50
    });

    res.json(feed);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
