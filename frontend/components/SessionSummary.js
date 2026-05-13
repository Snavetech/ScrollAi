'use client';

import styles from './SessionSummary.module.css';

export default function SessionSummary({ stats, onNewSession, onHome }) {
  const { cardsCompleted = 0, totalCards = 0, quizCorrect = 0, quizTotal = 0, durationMinutes = 0 } = stats || {};

  const completionRate = totalCards > 0 ? Math.round((cardsCompleted / totalCards) * 100) : 0;
  const quizAccuracy = quizTotal > 0 ? Math.round((quizCorrect / quizTotal) * 100) : 0;

  const getGrade = () => {
    if (quizAccuracy >= 90) return { emoji: '🏆', label: 'Outstanding!', color: 'var(--warning)' };
    if (quizAccuracy >= 70) return { emoji: '🌟', label: 'Great Work!', color: 'var(--success)' };
    if (quizAccuracy >= 50) return { emoji: '💪', label: 'Good Effort!', color: 'var(--primary-light)' };
    return { emoji: '🌱', label: 'Keep Growing!', color: 'var(--secondary)' };
  };

  const grade = getGrade();

  return (
    <div className={styles.container}>
      {/* Celebration */}
      <div className={styles.celebration}>
        <div className={styles.particles}>
          {[...Array(12)].map((_, i) => (
            <span key={i} className={styles.particle} style={{
              '--angle': `${i * 30}deg`,
              '--delay': `${i * 0.1}s`,
              '--color': i % 3 === 0 ? 'var(--primary)' : i % 3 === 1 ? 'var(--secondary)' : 'var(--warning)'
            }} />
          ))}
        </div>
        <span className={styles.gradeEmoji}>{grade.emoji}</span>
      </div>

      <h1 className={styles.title}>Session Complete</h1>
      <p className={styles.subtitle} style={{ color: grade.color }}>{grade.label}</p>

      {/* Stats Grid */}
      <div className={styles.statsGrid}>
        <div className={styles.statCard}>
          <span className={styles.statValue}>{cardsCompleted}</span>
          <span className={styles.statLabel}>Cards Studied</span>
        </div>
        <div className={styles.statCard}>
          <span className={styles.statValue}>{quizAccuracy}%</span>
          <span className={styles.statLabel}>Quiz Accuracy</span>
        </div>
        <div className={styles.statCard}>
          <span className={styles.statValue}>{quizCorrect}/{quizTotal}</span>
          <span className={styles.statLabel}>Correct Answers</span>
        </div>
        <div className={styles.statCard}>
          <span className={styles.statValue}>{durationMinutes}m</span>
          <span className={styles.statLabel}>Time Spent</span>
        </div>
      </div>

      {/* Completion bar */}
      <div className={styles.completionSection}>
        <div className={styles.completionHeader}>
          <span className={styles.completionLabel}>Completion</span>
          <span className={styles.completionPercent}>{completionRate}%</span>
        </div>
        <div className={styles.completionTrack}>
          <div className={styles.completionFill} style={{ width: `${completionRate}%` }} />
        </div>
      </div>

      {/* Actions */}
      <div className={styles.actions}>
        {onNewSession && (
          <button className="btn btn--primary btn--lg btn--full" onClick={onNewSession}>
            🚀 Start New Session
          </button>
        )}
        <button className="btn btn--secondary btn--full" onClick={onHome}>
          🏠 Back to Home
        </button>
      </div>
    </div>
  );
}
