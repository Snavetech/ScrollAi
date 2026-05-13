const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001/api';

/**
 * Base fetch wrapper with error handling
 */
async function apiFetch(endpoint, options = {}) {
  const url = `${API_BASE}${endpoint}`;

  const config = {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  };

  // Remove Content-Type for FormData (let browser set it)
  if (options.body instanceof FormData) {
    delete config.headers['Content-Type'];
  }

  const res = await fetch(url, config);

  if (!res.ok) {
    const error = await res.json().catch(() => ({ message: 'Request failed' }));
    throw new Error(error.message || error.error || `API error: ${res.status}`);
  }

  return res.json();
}

/**
 * Upload a document file
 */
export async function uploadDocument(file, difficulty = 'medium') {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('difficulty', difficulty);

  return apiFetch('/documents/upload', {
    method: 'POST',
    body: formData,
  });
}

/**
 * Upload plain text directly
 */
export async function uploadText(text, title = 'Pasted Text', difficulty = 'medium') {
  return apiFetch('/documents/upload-text', {
    method: 'POST',
    body: JSON.stringify({ text, title, difficulty }),
  });
}

/**
 * Check document processing status
 */
export async function getDocumentStatus(documentId) {
  return apiFetch(`/documents/${documentId}/status`);
}

/**
 * List all documents
 */
export async function listDocuments() {
  return apiFetch('/documents');
}

/**
 * Get the card feed for a document
 */
export async function getFeed(documentId, { difficulty, cursor, limit } = {}) {
  const params = new URLSearchParams();
  if (difficulty) params.set('difficulty', difficulty);
  if (cursor) params.set('cursor', cursor);
  if (limit) params.set('limit', limit.toString());

  const query = params.toString();
  return apiFetch(`/feed/${documentId}${query ? `?${query}` : ''}`);
}

/**
 * Submit a quiz answer
 */
export async function submitQuizAnswer(quizId, selectedAnswer) {
  return apiFetch('/quiz/answer', {
    method: 'POST',
    body: JSON.stringify({ quizId, selectedAnswer }),
  });
}

/**
 * Get progress overview
 */
export async function getProgress() {
  return apiFetch('/progress/overview');
}

/**
 * Start a new learning session
 */
export async function startSession(documentId, difficulty) {
  return apiFetch('/session/start', {
    method: 'POST',
    body: JSON.stringify({ documentId, difficulty }),
  });
}

/**
 * End a learning session
 */
export async function endSession(sessionId, stats) {
  return apiFetch(`/session/${sessionId}/end`, {
    method: 'POST',
    body: JSON.stringify(stats),
  });
}

/**
 * Update session progress
 */
export async function updateSessionProgress(sessionId, stats) {
  return apiFetch(`/session/${sessionId}/progress`, {
    method: 'POST',
    body: JSON.stringify(stats),
  });
}
