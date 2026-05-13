'use client';

import styles from './DifficultySelector.module.css';

const levels = [
  { key: 'easy', label: 'Easy', emoji: '🌱', color: 'var(--success)' },
  { key: 'medium', label: 'Medium', emoji: '🌿', color: 'var(--primary)' },
  { key: 'hard', label: 'Hard', emoji: '🌳', color: 'var(--error)' },
];

export default function DifficultySelector({ value, onChange }) {
  return (
    <div className={styles.container}>
      {levels.map((level) => (
        <button
          key={level.key}
          className={`${styles.option} ${value === level.key ? styles.active : ''}`}
          onClick={() => onChange(level.key)}
          data-level={level.key}
          title={level.label}
        >
          <span className={styles.emoji}>{level.emoji}</span>
        </button>
      ))}
    </div>
  );
}
