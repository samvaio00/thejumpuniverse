import { useEffect, useState } from 'react';
import { daily, today } from './daily';

const key = 'jump:daily:gravity';
export default function DailyChallenge({ gravity }: { gravity: number }) {
  const [day, setDay] = useState<number>();
  const [complete, setComplete] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [stored, setStored] = useState(false);
  useEffect(() => {
    const refresh = () => setDay(today());
    refresh();
    const tick = setInterval(refresh, 60000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(tick);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);
  useEffect(() => {
    setFeedback('');
    setComplete(false);
    setStored(false);
    if (!day) return;
    try {
      if (localStorage.getItem(key) === String(day)) {
        setComplete(true);
        setStored(true);
      }
    } catch {}
    if (location.hash === '#daily')
      requestAnimationFrame(() => document.getElementById('daily')?.scrollIntoView());
  }, [day]);
  useEffect(() => setFeedback(''), [gravity]);
  if (!day) return <section id="daily" aria-label="Daily experiment" />;
  const puzzle = daily(day);
  const result = puzzle.evaluate(gravity);
  function check() {
    if (!result.close) {
      setFeedback(result.direction + '.');
      return;
    }
    setFeedback('You found it at ' + gravity.toFixed(2) + ' m/s²!');
    setComplete(true);
    try {
      localStorage.setItem(key, String(day));
      setStored(true);
    } catch {}
  }
  return (
    <section id="daily" aria-labelledby="daily-heading">
      <div className="issue">
        Daily challenge　/　
        {new Date(day * 86400000).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })}
      </div>
      <h2 id="daily-heading">{puzzle.title}</h2>
      <p>
        Use the gravity dial above to match the target with the usual action. Get within ±
        {puzzle.tolerance.toFixed(2)} {puzzle.scene.unit}.
      </p>
      <div className="target">
        <div>
          Target<strong>{puzzle.target}</strong>
        </div>
        <div>
          Your result<strong>{result.value}</strong>
        </div>
      </div>
      <meter min="0" max="1" value={result.progress} aria-label="Closeness to target" />
      <div className="tools">
        <button onClick={check}>Check my answer</button>
        <a href={'#' + puzzle.scene.id}>Watch the scene</a>
      </div>
      <p role="status">
        {feedback} {complete && 'Solved today. A new question arrives at midnight UTC.'}
      </p>
      <details>
        <summary>Give me a hint</summary>
        {puzzle.hint}{' '}
        {['coffee', 'shot', 'bike'].includes(puzzle.scene.id) &&
          'A negative offset means short of the target or below it.'}
      </details>
      {stored && (
        <button
          className="forget"
          onClick={() => {
            try {
              localStorage.removeItem(key);
            } catch {}
            setComplete(false);
            setStored(false);
            setFeedback('');
          }}
        >
          Clear today’s result
        </button>
      )}
    </section>
  );
}
