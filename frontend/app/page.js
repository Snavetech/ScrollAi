'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import UploadZone from '../components/UploadZone';
import styles from './page.module.css';

export default function HomePage() {
  const router = useRouter();
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);
  const [processingTitle, setProcessingTitle] = useState('');

  useEffect(() => {
    loadDocuments();
  }, []);

  // Poll for processing status
  useEffect(() => {
    if (!processingId) return;

    const interval = setInterval(async () => {
      try {
        const { getDocumentStatus } = await import('../lib/api');
        const status = await getDocumentStatus(processingId);

        if (status.status === 'READY') {
          clearInterval(interval);
          router.push(`/feed/${processingId}`);
        } else if (status.status === 'FAILED') {
          clearInterval(interval);
          setProcessingId(null);
          alert('Processing failed: ' + (status.errorMessage || 'Unknown error'));
          loadDocuments();
        }
      } catch (err) {
        console.error('Status poll error:', err);
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [processingId, router]);

  const loadDocuments = async () => {
    try {
      const { listDocuments } = await import('../lib/api');
      const data = await listDocuments();
      setDocuments(data.documents || []);
    } catch (err) {
      console.error('Failed to load documents:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleUploadComplete = (docId, title) => {
    setProcessingId(docId);
    setProcessingTitle(title);
  };

  const readyDocs = documents.filter(d => d.status === 'READY');

  return (
    <div className={styles.page}>
      {/* Background effects */}
      <div className={styles.bgGlow} />
      <div className={styles.bgGrid} />

      <div className="page-container">
        {/* Hero */}
        <header className={styles.hero}>
          <div className={styles.logoMark}>
            <span className={styles.logoIcon}>🌌</span>
            <div className={styles.logoRings}>
              <span className={styles.ring1} />
              <span className={styles.ring2} />
            </div>
          </div>
          <h1 className={styles.title}>
            <span className={styles.titleGradient}>Antigravity</span>
          </h1>
          <p className={styles.tagline}>
            Transform any document into an adaptive, scroll-native learning experience — powered by AI.
          </p>
        </header>

        {/* Upload Section */}
        {processingId ? (
          <div className={styles.processingState}>
            <div className={styles.processingSpinner}>
              <div className="spinner spinner--lg" />
            </div>
            <h2 className={styles.processingTitle}>Processing "{processingTitle}"</h2>
            <p className={styles.processingSubtext}>
              Extracting concepts, generating cards, creating quizzes...
            </p>
            <div className={styles.processingDots}>
              <span className={styles.pDot} />
              <span className={styles.pDot} />
              <span className={styles.pDot} />
            </div>
          </div>
        ) : (
          <section className={styles.uploadSection}>
            <UploadZone onUploadComplete={handleUploadComplete} />
          </section>
        )}

        {/* Recent Documents */}
        {readyDocs.length > 0 && !processingId && (
          <section className={styles.recentSection}>
            <h2 className={styles.sectionTitle}>
              <span>📚</span> Recent Documents
            </h2>
            <div className={styles.docList}>
              {readyDocs.map((doc, i) => (
                <button
                  key={doc.id}
                  className={styles.docCard}
                  onClick={() => router.push(`/feed/${doc.id}`)}
                  style={{ animationDelay: `${i * 100}ms` }}
                >
                  <div className={styles.docIcon}>
                    {doc.sourceType === 'pdf' ? '📄' : '📝'}
                  </div>
                  <div className={styles.docInfo}>
                    <span className={styles.docTitle}>{doc.title}</span>
                    <span className={styles.docMeta}>
                      {doc.totalCards} cards · {doc.difficulty}
                    </span>
                  </div>
                  <span className={styles.docArrow}>→</span>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Footer */}
        <footer className={styles.footer}>
          <p>Every scroll brings you closer to mastery ✨</p>
        </footer>
      </div>
    </div>
  );
}
