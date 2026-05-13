'use client';

import { useState } from 'react';
import styles from './SplitRevealCard.module.css';

export default function SplitRevealCard({ card, index }) {
  const [stage, setStage] = useState(0); // 0=question, 1=hint, 2=answer
  const { content, topicTitle } = card;

  const stages = [
    { label: 'Question', emoji: '🤔', text: content.question },
    { label: 'Hint', emoji: '💡', text: content.hint },
    { label: 'Answer', emoji: '✅', text: content.answer },
  ];

  const advance = () => {
    if (stage < 2) setStage(stage + 1);
  };

  const reset = () => setStage(0);

  return (
    <div
      className={`${styles.card} ${styles[`stage${stage}`]}`}
      style={{ animationDelay: `${index * 50}ms` }}
    >
      {/* Header */}
      <div className={styles.header}>
        <span className={styles.topicTag}>{topicTitle}</span>
        <span className={styles.cardType}>🔮 Split Reveal</span>
      </div>

      {/* Stage indicator */}
      <div className={styles.stageIndicator}>
        {stages.map((s, i) => (
          <div key={i} className={`${styles.stageDot} ${i <= stage ? styles.stageDotActive : ''}`}>
            <span className={styles.stageEmoji}>{i <= stage ? s.emoji : '○'}</span>
          </div>
        ))}
        <div className={styles.stageLine}>
          <div className={styles.stageProgress} style={{ width: `${(stage / 2) * 100}%` }} />
        </div>
      </div>

      {/* Content */}
      <div className={styles.content} key={stage}>
        <span className={styles.stageLabel}>{stages[stage].label}</span>
        <p className={styles.stageText}>{stages[stage].text}</p>
      </div>

      {/* Actions */}
      <div className={styles.actions}>
        {stage < 2 ? (
          <button className={`btn btn--primary btn--full`} onClick={advance}>
            {stage === 0 ? '💡 Show Hint' : '✅ Reveal Answer'}
          </button>
        ) : (
          <button className={`btn btn--secondary btn--full`} onClick={reset}>
            🔄 Try Again
          </button>
        )}
      </div>
    </div>
  );
}
