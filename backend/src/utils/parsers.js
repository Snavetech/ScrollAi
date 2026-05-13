const pdfParse = require('pdf-parse');

/**
 * Parse PDF buffer into plain text
 */
async function parsePDF(buffer) {
  try {
    const data = await pdfParse(buffer);
    return data.text.trim();
  } catch (err) {
    throw new Error(`PDF parsing failed: ${err.message}`);
  }
}

/**
 * Parse plain text (passthrough with cleanup)
 */
function parseText(text) {
  return text
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .trim();
}

/**
 * Chunk text into smaller pieces for AI processing
 * Tries to split at paragraph boundaries
 */
function chunkText(text, maxChars = 8000) {
  if (text.length <= maxChars) {
    return [text];
  }

  const chunks = [];
  const paragraphs = text.split(/\n\n+/);
  let currentChunk = '';

  for (const para of paragraphs) {
    if (currentChunk.length + para.length + 2 > maxChars) {
      if (currentChunk.length > 0) {
        chunks.push(currentChunk.trim());
        currentChunk = '';
      }
      // If a single paragraph exceeds max, split by sentences
      if (para.length > maxChars) {
        const sentences = para.match(/[^.!?]+[.!?]+/g) || [para];
        for (const sentence of sentences) {
          if (currentChunk.length + sentence.length + 1 > maxChars) {
            if (currentChunk.length > 0) {
              chunks.push(currentChunk.trim());
              currentChunk = '';
            }
          }
          currentChunk += sentence + ' ';
        }
      } else {
        currentChunk = para + '\n\n';
      }
    } else {
      currentChunk += para + '\n\n';
    }
  }

  if (currentChunk.trim().length > 0) {
    chunks.push(currentChunk.trim());
  }

  return chunks;
}

module.exports = { parsePDF, parseText, chunkText };
