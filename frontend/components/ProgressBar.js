'use client';

import styles from './ProgressBar.module.css';

export default function ProgressBar({ current, total, quizCorrect = 0, quizTotal = 0 }) {
  const progress = total > 0 ? (current / total) * 100 : 0;

  return (
    <div className={styles.container}>
      <div className={styles.track}>
        <div className={styles.fill} style={{ width: `${progress}%` }} />
      </div>
      <div className={styles.stats}>
        <span className={styles.cardCount}>
          {current} / {total} cards
        </span>
        {quizTotal > 0 && (
          <span className={styles.quizScore}>
            🎯 {quizCorrect}/{quizTotal}
          </span>
        )}
        <span className={styles.percent}>{Math.round(progress)}%</span>
      </div>
    </div>
  );
}
