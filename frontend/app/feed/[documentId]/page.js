'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import ConceptCard from '../../../components/ConceptCard';
import SplitRevealCard from '../../../components/SplitRevealCard';
import QuizCard from '../../../components/QuizCard';
import ProgressBar from '../../../components/ProgressBar';
import SessionSummary from '../../../components/SessionSummary';
import styles from './page.module.css';

export default function FeedPage() {
  const params = useParams();
  const router = useRouter();
  const documentId = params.documentId;

  const [cards, setCards] = useState([]);
  const [totalCards, setTotalCards] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sessionId, setSessionId] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [quizCorrect, setQuizCorrect] = useState(0);
  const [quizTotal, setQuizTotal] = useState(0);
  const [sessionComplete, setSessionComplete] = useState(false);
  const [sessionStats, setSessionStats] = useState(null);
  const [docTitle, setDocTitle] = useState('');

  const feedRef = useRef(null);
  const startTimeRef = useRef(Date.now());

  // Load feed and start session
  useEffect(() => {
    if (!documentId) return;

    const init = async () => {
      try {
        setLoading(true);
        const { getFeed, startSession, getDocumentStatus } = await import('../../../lib/api');

        // Get doc info
        const docStatus = await getDocumentStatus(documentId);
        setDocTitle(docStatus.title || 'Learning Session');

        if (docStatus.status !== 'READY') {
          setError('Document is still processing. Please wait...');
          setLoading(false);
          return;
        }

        // Load feed
        const feedData = await getFeed(documentId);
        setCards(feedData.cards || []);
        setTotalCards(feedData.totalCards || 0);

        // Start session
        try {
          const session = await startSession(documentId);
          setSessionId(session.id);
        } catch (e) {
          console.warn('Could not start session:', e);
        }

        startTimeRef.current = Date.now();
      } catch (err) {
        setError(err.message || 'Failed to load learning feed');
      } finally {
        setLoading(false);
      }
    };

    init();
  }, [documentId]);

  // Track scroll position to update current card index
  useEffect(() => {
    const feed = feedRef.current;
    if (!feed) return;

    const handleScroll = () => {
      const scrollTop = feed.scrollTop;
      const viewportHeight = feed.clientHeight;
      // Calculate current card based on scroll position (since each card is 100dvh)
      const newIndex = Math.round(scrollTop / viewportHeight);
      
      // Limit to number of cards (last child is end section)
      if (newIndex >= 0 && newIndex < cards.length) {
        setCurrentIndex(newIndex + 1);
      } else if (newIndex >= cards.length) {
        setCurrentIndex(cards.length);
      }
    };

    feed.addEventListener('scroll', handleScroll, { passive: true });
    return () => feed.removeEventListener('scroll', handleScroll);
  }, [cards]);

  const handleQuizAnswer = useCallback((result) => {
    setQuizTotal(prev => prev + 1);
    if (result.correct) {
      setQuizCorrect(prev => prev + 1);
    }
  }, []);

  const handleCompleteSession = async () => {
    const durationMs = Date.now() - startTimeRef.current;
    const durationMinutes = Math.round(durationMs / 60000);

    const stats = {
      cardsCompleted: currentIndex,
      totalCards: cards.length,
      quizCorrect,
      quizTotal,
      durationMinutes: Math.max(1, durationMinutes),
    };

    // End session on backend
    if (sessionId) {
      try {
        const { endSession } = await import('../../../lib/api');
        const result = await endSession(sessionId, stats);
        stats.durationMinutes = result.durationMinutes || stats.durationMinutes;
      } catch (e) {
        console.warn('Could not end session:', e);
      }
    }

    setSessionStats(stats);
    setSessionComplete(true);
  };

  // Render card by type
  const renderCard = (card, index) => {
    switch (card.type) {
      case 'LEARN':
        return <ConceptCard key={card.id} card={card} index={index} />;
      case 'SPLIT_REVEAL':
        return <SplitRevealCard key={card.id} card={card} index={index} />;
      case 'QUIZ':
        return <QuizCard key={card.id} card={card} onAnswer={handleQuizAnswer} />;
      default:
        return <ConceptCard key={card.id} card={card} index={index} />;
    }
  };

  // Session complete view
  if (sessionComplete) {
    return (
      <div className="page-container">
        <SessionSummary
          stats={sessionStats}
          onNewSession={() => {
            setSessionComplete(false);
            setCurrentIndex(0);
            setQuizCorrect(0);
            setQuizTotal(0);
            startTimeRef.current = Date.now();
            feedRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onHome={() => router.push('/')}
        />
      </div>
    );
  }

  // Loading
  if (loading) {
    return (
      <div className={styles.loadingContainer}>
        <div className="spinner spinner--lg" />
        <p className={styles.loadingText}>Loading your learning feed...</p>
      </div>
    );
  }

  // Error
  if (error) {
    return (
      <div className={styles.errorContainer}>
        <span className={styles.errorIcon}>⚠️</span>
        <p className={styles.errorText}>{error}</p>
        <button className="btn btn--primary" onClick={() => router.push('/')}>
          ← Back to Home
        </button>
      </div>
    );
  }

  return (
    <div className={styles.feedPage}>
      {/* Progress bar */}
      <ProgressBar
        current={currentIndex}
        total={cards.length}
        quizCorrect={quizCorrect}
        quizTotal={quizTotal}
      />

      {/* Header */}
      <div className={styles.header}>
        <button className={styles.backBtn} onClick={() => router.push('/')}>
          ←
        </button>
        <h1 className={styles.docTitle}>{docTitle}</h1>
      </div>

      {/* Card Feed */}
      <div className={styles.feed} ref={feedRef}>
        {cards.map((card, i) => (
          <div key={card.id} className={styles.cardWrapper}>
            {renderCard(card, i)}
          </div>
        ))}

        {/* Session Complete Button */}
        <div className={styles.endSection}>
          <div className={styles.endDecoration}>
            <span className={styles.endLine} />
            <span className={styles.endDot} />
            <span className={styles.endLine} />
          </div>
          <h2 className={styles.endTitle}>You've reached the end! 🎉</h2>
          <p className={styles.endSubtext}>
            You covered {cards.length} cards in this session
          </p>
          <button className="btn btn--primary btn--lg" onClick={handleCompleteSession}>
            ✨ Complete Session
          </button>
        </div>
      </div>
    </div>
  );
}
