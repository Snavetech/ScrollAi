const { PrismaClient } = require('@prisma/client');
const { parsePDF, parseText, chunkText } = require('../utils/parsers');
const { extractConcepts, generateQuizQuestions, generateSplitReveal } = require('./aiService');
const fs = require('fs');
const path = require('path');

const prisma = new PrismaClient();

/**
 * Process an uploaded document through the full AI pipeline
 * Parse → Chunk → Extract Concepts → Generate Cards + Quizzes
 */
async function processDocument(documentId) {
  let document;

  try {
    // 1. Get document record
    document = await prisma.document.findUnique({ where: { id: documentId } });
    if (!document) throw new Error(`Document ${documentId} not found`);

    // 2. Update status to PROCESSING
    await prisma.document.update({
      where: { id: documentId },
      data: { status: 'PROCESSING' }
    });

    // 3. Parse the document content
    let rawText = document.rawContent;

    // If rawContent is empty but file exists, parse it
    if (!rawText && document.filename) {
      const filePath = path.join(__dirname, '../../uploads', document.filename);
      if (fs.existsSync(filePath)) {
        const buffer = fs.readFileSync(filePath);
        if (document.sourceType === 'pdf') {
          rawText = await parsePDF(buffer);
        } else {
          rawText = parseText(buffer.toString('utf-8'));
        }

        // Update rawContent in DB
        await prisma.document.update({
          where: { id: documentId },
          data: { rawContent: rawText }
        });
      }
    }

    if (!rawText || rawText.trim().length === 0) {
      throw new Error('Document has no extractable text content');
    }

    // 4. Chunk text for AI processing
    const chunks = chunkText(rawText, 8000);
    console.log(`[DOC] Processing ${chunks.length} chunks for document ${documentId}`);

    // 5. Extract concepts from each chunk via AI
    let allTopics = [];
    for (let i = 0; i < chunks.length; i++) {
      console.log(`[DOC] Processing chunk ${i + 1}/${chunks.length}...`);
      const result = await extractConcepts(chunks[i], document.difficulty);
      if (result.topics) {
        allTopics = allTopics.concat(result.topics);
      }
    }

    if (allTopics.length === 0) {
      throw new Error('AI could not extract any concepts from the document');
    }

    // 6. Store topics, concepts, cards, and quizzes in DB
    let totalCards = 0;
    let globalCardOrder = 0;

    for (let topicIdx = 0; topicIdx < allTopics.length; topicIdx++) {
      const topicData = allTopics[topicIdx];

      // Create topic
      const topic = await prisma.topic.create({
        data: {
          documentId: documentId,
          title: topicData.title,
          description: topicData.description || '',
          order: topicIdx + 1
        }
      });

      // Create concepts and their cards
      const concepts = topicData.concepts || [];
      for (let conceptIdx = 0; conceptIdx < concepts.length; conceptIdx++) {
        const conceptData = concepts[conceptIdx];

        // Create concept
        const concept = await prisma.concept.create({
          data: {
            topicId: topic.id,
            title: conceptData.title,
            content: conceptData.content,
            simplifications: JSON.stringify(conceptData.simplifications || {}),
            difficulty: conceptData.difficulty || 5,
            order: conceptIdx + 1
          }
        });

        // Create learning card
        globalCardOrder++;
        await prisma.card.create({
          data: {
            conceptId: concept.id,
            type: 'LEARN',
            content: JSON.stringify({
              title: conceptData.title,
              body: conceptData.content,
              topicTitle: topicData.title,
              simplifications: conceptData.simplifications || {}
            }),
            level: document.difficulty,
            order: globalCardOrder
          }
        });
        totalCards++;

        // Generate and create split-reveal card for every other concept
        if (conceptIdx % 2 === 1) {
          try {
            const splitReveal = await generateSplitReveal(conceptData.title, conceptData.content);
            globalCardOrder++;
            await prisma.card.create({
              data: {
                conceptId: concept.id,
                type: 'SPLIT_REVEAL',
                content: JSON.stringify(splitReveal),
                level: document.difficulty,
                order: globalCardOrder
              }
            });
            totalCards++;
          } catch (err) {
            console.warn(`[DOC] Split-reveal generation failed for concept ${concept.id}:`, err.message);
          }
        }

        // Generate quiz cards every 5-7 learning cards
        if ((globalCardOrder % 6 === 0) || (conceptIdx === concepts.length - 1 && concepts.length > 2)) {
          try {
            const quizQuestions = await generateQuizQuestions(conceptData.title, conceptData.content, 1);

            for (const q of quizQuestions) {
              // Store in Quiz table
              const quiz = await prisma.quiz.create({
                data: {
                  conceptId: concept.id,
                  question: q.question,
                  options: JSON.stringify(q.options),
                  correctAnswer: q.correctAnswer,
                  explanation: q.explanation || '',
                  difficulty: q.difficulty || 5
                }
              });

              // Create quiz card
              globalCardOrder++;
              await prisma.card.create({
                data: {
                  conceptId: concept.id,
                  type: 'QUIZ',
                  content: JSON.stringify({
                    quizId: quiz.id,
                    question: q.question,
                    options: q.options,
                    difficulty: q.difficulty || 5
                  }),
                  level: document.difficulty,
                  order: globalCardOrder
                }
              });
              totalCards++;
            }
          } catch (err) {
            console.warn(`[DOC] Quiz generation failed for concept ${concept.id}:`, err.message);
          }
        }
      }
    }

    // 7. Update document status to READY
    await prisma.document.update({
      where: { id: documentId },
      data: {
        status: 'READY',
        totalCards: totalCards
      }
    });

    console.log(`[DOC] ✅ Document ${documentId} processed: ${allTopics.length} topics, ${totalCards} cards`);
    return { topics: allTopics.length, cards: totalCards };

  } catch (err) {
    console.error(`[DOC] ❌ Processing failed for ${documentId}:`, err.message);

    // Update status to FAILED
    if (document) {
      await prisma.document.update({
        where: { id: documentId },
        data: {
          status: 'FAILED',
          errorMessage: err.message
        }
      });
    }

    throw err;
  }
}

module.exports = { processDocument };
