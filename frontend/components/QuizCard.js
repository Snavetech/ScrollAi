'use client';

import { useState } from 'react';
import styles from './QuizCard.module.css';

export default function QuizCard({ card, onAnswer }) {
  const [selected, setSelected] = useState(null);
  const [result, setResult] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { content, topicTitle } = card;
  const { question, options, quizId } = content;

  const handleSelect = async (optionIndex) => {
    if (result || isSubmitting) return;

    setSelected(optionIndex);
    setIsSubmitting(true);

    try {
      const { submitQuizAnswer } = await import('../lib/api');
      const answer = await submitQuizAnswer(quizId, optionIndex);
      setResult(answer);
      if (onAnswer) onAnswer(answer);
    } catch (err) {
      console.error('Quiz submission failed:', err);
      // Show local result as fallback
      setResult({ correct: false, explanation: 'Could not verify answer. Please try again.' });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={styles.card}>
      {/* Header */}
      <div className={styles.header}>
        <span className={styles.topicTag}>{topicTitle}</span>
        <span className={styles.cardType}>❓ Quiz</span>
      </div>

      {/* Question */}
      <h3 className={styles.question}>{question}</h3>

      {/* Options */}
      <div className={styles.options}>
        {options?.map((option, i) => {
          let optionClass = styles.option;
          if (selected === i) optionClass += ` ${styles.optionSelected}`;
          if (result) {
            if (i === result.correctAnswer) {
              optionClass += ` ${styles.optionCorrect}`;
            } else if (selected === i && !result.correct) {
              optionClass += ` ${styles.optionWrong}`;
            }
          }

          return (
            <button
              key={i}
              className={optionClass}
              onClick={() => handleSelect(i)}
              disabled={result !== null}
            >
              <span className={styles.optionLetter}>
                {String.fromCharCode(65 + i)}
              </span>
              <span className={styles.optionText}>{option}</span>
              {result && i === result.correctAnswer && (
                <span className={styles.checkmark}>✓</span>
              )}
              {result && selected === i && !result.correct && (
                <span className={styles.xmark}>✗</span>
              )}
            </button>
          );
        })}
      </div>

      {/* Result */}
      {result && (
        <div className={`${styles.result} ${result.correct ? styles.resultCorrect : styles.resultWrong}`}>
          <div className={styles.resultHeader}>
            <span className={styles.resultEmoji}>{result.correct ? '🎉' : '📚'}</span>
            <span className={styles.resultLabel}>
              {result.correct ? 'Correct!' : 'Not quite'}
            </span>
          </div>
          {result.explanation && (
            <p className={styles.explanation}>{result.explanation}</p>
          )}
        </div>
      )}
    </div>
  );
}
