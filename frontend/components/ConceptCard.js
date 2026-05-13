'use client';

import styles from './ConceptCard.module.css';

export default function ConceptCard({ card, index }) {
  const { content, topicTitle, conceptTitle } = card;
  const body = content.body || content.content || '';
  const title = content.title || conceptTitle || '';

  return (
    <div className={styles.card} style={{ animationDelay: `${index * 50}ms` }}>
      {/* Topic breadcrumb */}
      <div className={styles.breadcrumb}>
        <span className={styles.topicTag}>{topicTitle}</span>
        <span className={styles.cardType}>📘 Learn</span>
      </div>

      {/* Card title */}
      <h2 className={styles.title}>{title}</h2>

      {/* Card body */}
      <p className={styles.body}>{body}</p>

      {/* Difficulty indicator */}
      <div className={styles.footer}>
        <div className={styles.difficultyDots}>
          {[...Array(5)].map((_, i) => (
            <span
              key={i}
              className={`${styles.dot} ${i < (card.difficulty || 3) / 2 ? styles.dotActive : ''}`}
            />
          ))}
        </div>
      </div>

      {/* Decorative gradient */}
      <div className={styles.gradient} />
    </div>
  );
}
