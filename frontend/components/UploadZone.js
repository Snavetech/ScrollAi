'use client';

import { useState, useRef } from 'react';
import styles from './UploadZone.module.css';

export default function UploadZone({ onUploadComplete }) {
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState('');
  const [error, setError] = useState('');
  const [difficulty, setDifficulty] = useState('medium');
  const [showTextInput, setShowTextInput] = useState(false);
  const [textContent, setTextContent] = useState('');
  const [textTitle, setTextTitle] = useState('');
  const fileInputRef = useRef(null);

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFileUpload(file);
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) handleFileUpload(file);
  };

  const handleFileUpload = async (file) => {
    const validTypes = ['application/pdf', 'text/plain'];
    const validExts = ['.pdf', '.txt'];
    const ext = '.' + file.name.split('.').pop().toLowerCase();

    if (!validTypes.includes(file.type) && !validExts.includes(ext)) {
      setError('Only PDF and TXT files are supported');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setError('File size must be under 10MB');
      return;
    }

    setError('');
    setIsUploading(true);
    setUploadProgress('Uploading document...');

    try {
      const { uploadDocument } = await import('../lib/api');
      const result = await uploadDocument(file, difficulty);
      setUploadProgress('Processing with AI...');
      onUploadComplete(result.id, result.title);
    } catch (err) {
      setError(err.message || 'Upload failed');
      setIsUploading(false);
    }
  };

  const handleTextSubmit = async () => {
    if (!textContent.trim()) {
      setError('Please enter some text content');
      return;
    }

    setError('');
    setIsUploading(true);
    setUploadProgress('Processing text...');

    try {
      const { uploadText } = await import('../lib/api');
      const result = await uploadText(textContent, textTitle || 'Pasted Text', difficulty);
      setUploadProgress('Processing with AI...');
      onUploadComplete(result.id, result.title);
    } catch (err) {
      setError(err.message || 'Upload failed');
      setIsUploading(false);
    }
  };

  if (isUploading) {
    return (
      <div className={styles.uploadingState}>
        <div className={styles.processingIcon}>
          <div className={styles.orbitRing}>
            <div className={styles.orbitDot} />
          </div>
          <span className={styles.brainEmoji}>🧠</span>
        </div>
        <p className={styles.uploadingText}>{uploadProgress}</p>
        <p className={styles.uploadingSubtext}>Our AI is breaking down your content into learnable concepts...</p>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      {/* Difficulty Selector */}
      <div className={styles.difficultySection}>
        <label className={styles.difficultyLabel}>Learning Level</label>
        <div className={styles.difficultyOptions}>
          {['easy', 'medium', 'hard'].map((level) => (
            <button
              key={level}
              className={`${styles.difficultyBtn} ${difficulty === level ? styles.difficultyActive : ''}`}
              onClick={() => setDifficulty(level)}
              data-level={level}
            >
              <span className={styles.difficultyIcon}>
                {level === 'easy' ? '🌱' : level === 'medium' ? '🌿' : '🌳'}
              </span>
              <span className={styles.difficultyName}>
                {level.charAt(0).toUpperCase() + level.slice(1)}
              </span>
            </button>
          ))}
        </div>
      </div>

      {!showTextInput ? (
        <>
          {/* Drop Zone */}
          <div
            className={`${styles.dropZone} ${isDragging ? styles.dropZoneDragging : ''}`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.txt,application/pdf,text/plain"
              onChange={handleFileSelect}
              className={styles.fileInput}
            />
            <div className={styles.dropIcon}>
              <svg width="48" height="48" viewBox="0 0 48 48" fill="none">
                <path d="M24 4L24 32M24 4L16 12M24 4L32 12" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
                <path d="M8 28V38C8 40.2091 9.79086 42 12 42H36C38.2091 42 40 40.2091 40 38V28" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </div>
            <p className={styles.dropTitle}>Drop your document here</p>
            <p className={styles.dropSubtitle}>or click to browse — PDF, TXT (max 10MB)</p>
          </div>

          {/* Divider */}
          <div className={styles.divider}>
            <span className={styles.dividerText}>or paste text directly</span>
          </div>

          <button className={`btn btn--secondary btn--full`} onClick={() => setShowTextInput(true)}>
            ✏️ Paste Text Instead
          </button>
        </>
      ) : (
        <div className={styles.textInputSection}>
          <input
            type="text"
            className={styles.titleInput}
            placeholder="Title (optional)"
            value={textTitle}
            onChange={(e) => setTextTitle(e.target.value)}
          />
          <textarea
            className={styles.textArea}
            placeholder="Paste your learning material here... (articles, notes, chapters, etc.)"
            value={textContent}
            onChange={(e) => setTextContent(e.target.value)}
            rows={10}
          />
          <div className={styles.textActions}>
            <button className="btn btn--ghost" onClick={() => setShowTextInput(false)}>
              ← Back to file upload
            </button>
            <button
              className="btn btn--primary"
              onClick={handleTextSubmit}
              disabled={!textContent.trim()}
            >
              🚀 Process Text
            </button>
          </div>
        </div>
      )}

      {error && (
        <div className={styles.error}>
          <span>⚠️</span> {error}
        </div>
      )}
    </div>
  );
}
