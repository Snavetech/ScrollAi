import './globals.css';

export const metadata = {
  title: 'Antigravity — Scroll to Mastery',
  description: 'AI-powered scroll-native learning ecosystem. Transform any document into adaptive, retention-optimized micro-learning experiences.',
  keywords: ['AI learning', 'smart flashcards', 'spaced repetition', 'study tool', 'concept cards'],
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" content="#0F0F14" />
        <link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>🌌</text></svg>" />
      </head>
      <body>
        {children}
      </body>
    </html>
  );
}
