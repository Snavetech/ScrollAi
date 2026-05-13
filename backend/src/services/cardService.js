const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

/**
 * Get the ordered card feed for a document
 * Includes learning cards, quiz cards, and split-reveal cards
 */
async function getFeed(documentId, { difficulty, cursor, limit = 50 }) {
  const where = {
    concept: {
      topic: {
        documentId: documentId
      }
    }
  };

  // Filter by difficulty level if specified
  if (difficulty) {
    where.level = difficulty;
  }

  // Cursor-based pagination
  const skip = cursor ? 1 : 0;
  const cursorObj = cursor ? { id: cursor } : undefined;

  const cards = await prisma.card.findMany({
    where,
    orderBy: { order: 'asc' },
    take: limit,
    skip,
    cursor: cursorObj,
    include: {
      concept: {
        include: {
          topic: {
            select: {
              id: true,
              title: true,
              order: true
            }
          }
        }
      }
    }
  });

  // Get total card count for this document
  const totalCards = await prisma.card.count({ where });

  // Format cards for the frontend
  const formattedCards = cards.map(card => ({
    id: card.id,
    type: card.type,
    content: JSON.parse(card.content),
    level: card.level,
    order: card.order,
    conceptId: card.conceptId,
    conceptTitle: card.concept.title,
    topicTitle: card.concept.topic.title,
    topicOrder: card.concept.topic.order,
    difficulty: card.concept.difficulty
  }));

  return {
    cards: formattedCards,
    totalCards,
    hasMore: cards.length === limit,
    nextCursor: cards.length > 0 ? cards[cards.length - 1].id : null
  };
}

/**
 * Get a single card by ID
 */
async function getCard(cardId) {
  const card = await prisma.card.findUnique({
    where: { id: cardId },
    include: {
      concept: {
        include: {
          topic: true
        }
      }
    }
  });

  if (!card) return null;

  return {
    id: card.id,
    type: card.type,
    content: JSON.parse(card.content),
    level: card.level,
    order: card.order,
    conceptId: card.conceptId,
    conceptTitle: card.concept.title,
    topicTitle: card.concept.topic.title
  };
}

module.exports = { getFeed, getCard };
