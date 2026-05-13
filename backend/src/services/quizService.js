const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

/**
 * Submit a quiz answer and update progress
 */
async function submitAnswer(quizId, selectedAnswer, userId) {
  const quiz = await prisma.quiz.findUnique({
    where: { id: quizId },
    include: { concept: true }
  });

  if (!quiz) {
    throw new Error('Quiz not found');
  }

  const isCorrect = quiz.correctAnswer === selectedAnswer;
  const options = JSON.parse(quiz.options);

  // Update or create progress for this concept
  const progress = await prisma.progress.upsert({
    where: {
      userId_conceptId: {
        userId: userId,
        conceptId: quiz.conceptId
      }
    },
    create: {
      userId: userId,
      conceptId: quiz.conceptId,
      state: isCorrect ? 'STRONG' : 'WEAK',
      masteryScore: isCorrect ? 70 : 30,
      timesReviewed: 1,
      lastSeen: new Date()
    },
    update: {
      state: isCorrect
        ? (progress => {
            // Simple state machine for mastery
            return 'STRONG';
          })()
        : 'WEAK',
      masteryScore: {
        increment: isCorrect ? 15 : -10
      },
      timesReviewed: { increment: 1 },
      lastSeen: new Date()
    }
  });

  // Clamp mastery score between 0-100
  if (progress.masteryScore > 100 || progress.masteryScore < 0) {
    await prisma.progress.update({
      where: { id: progress.id },
      data: {
        masteryScore: Math.max(0, Math.min(100, progress.masteryScore)),
        state: progress.masteryScore >= 80 ? 'MASTERED' : progress.masteryScore >= 60 ? 'STRONG' : 'WEAK'
      }
    });
  }

  return {
    correct: isCorrect,
    correctAnswer: quiz.correctAnswer,
    correctOption: options[quiz.correctAnswer],
    explanation: quiz.explanation,
    masteryScore: Math.max(0, Math.min(100, progress.masteryScore)),
    conceptTitle: quiz.concept.title
  };
}

module.exports = { submitAnswer };
