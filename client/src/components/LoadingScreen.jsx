import { useEffect, useState } from 'react';

const TIPS = [
  'LexML URNs uniquely identify each legal document. Use them for citation and research.',
  'URN Map: explore who cites whom. Trace citations from legislation to case law and back.',
  'Data is in MongoDB. Jobs map-urns and map-urns-trace fill references and citation links.',
];

export default function LoadingScreen() {
  const [tipIndex, setTipIndex] = useState(0);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const t = setInterval(() => {
      setTipIndex((i) => (i + 1) % TIPS.length);
    }, 4000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const t = setInterval(() => {
      setProgress((p) => (p >= 100 ? 100 : p + 4));
    }, 150);
    return () => clearInterval(t);
  }, []);

  return (
    <div
      className="d-flex flex-column align-items-center justify-content-center min-vh-100"
      style={{
        background: 'var(--lex-bg)',
        color: 'var(--lex-text)',
      }}
      aria-busy="true"
      aria-label="Loading"
    >
      <div
        className="loading-screen-spinner mb-3"
        style={{
          width: 48,
          height: 48,
          border: '4px solid var(--lex-border)',
          borderTopColor: 'var(--lex-cyan)',
          borderRadius: '50%',
        }}
        role="status"
      />
      <p className="mb-2 mb-md-3" style={{ color: 'var(--lex-cyan)', fontWeight: 600 }}>
        Loading BRAZ…
      </p>
      <div
        className="w-100 mb-2"
        style={{ maxWidth: 280, height: 4, background: 'var(--lex-border)', borderRadius: 2, overflow: 'hidden' }}
      >
        <div
          className="h-100"
          style={{
            width: `${progress}%`,
            background: 'var(--lex-cyan)',
            borderRadius: 2,
            transition: 'width 0.1s ease',
          }}
        />
      </div>
      <p className="small text-secondary text-center px-3 mb-0" style={{ maxWidth: 360 }}>
        {TIPS[tipIndex]}
      </p>
    </div>
  );
}
