import { progressStore } from '../account/client';
import { useEffect, useState } from 'react';
import { daily, today, solvedWeek } from './daily';

const key = 'jump:daily:gravity';
export default function DailyChallenge({
  gravity,
  onGravity,
}: {
  gravity: number;
  onGravity: (g: number) => void;
}) {
  const [day, setDay] = useState<number>();
  const [days, setDays] = useState<number[]>([]);
  const [feedback, setFeedback] = useState('');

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
    if (!day) return;
    function refreshHistory(event?: StorageEvent) {
      if (event && event.key !== null && event.key !== key) return;
      try {
        setDays(solvedWeek(progressStore.getItem(key), day!));
      } catch {
        setDays((previous) => solvedWeek(previous.join(','), day!));
      }
    }
    refreshHistory();
    const reload = () => {
      refreshHistory();
    };
    window.addEventListener('passport-refresh', reload);
    window.addEventListener('storage', refreshHistory);
    if (location.hash === '#daily')
      requestAnimationFrame(() => document.getElementById('daily')?.scrollIntoView());
    return () => {
      window.removeEventListener('storage', refreshHistory);
      window.removeEventListener('passport-refresh', reload);
    };
  }, [day]);
  useEffect(() => setFeedback(''), [gravity]);
  if (!day) return <section id="daily" aria-label="Daily experiment" />;
  const complete = days.includes(day);
  const puzzle = daily(day);
  const result = puzzle.evaluate(gravity);
  function check() {
    if (!result.close) {
      setFeedback(result.direction + '.');
      return;
    }
    setFeedback('You found it at ' + gravity.toFixed(2) + ' m/s²!');
    const updated = solvedWeek([...days, day].join(','), day!);
    setDays(updated);
    try {
      progressStore.setItem(key, updated.join(','));
    } catch {}
  }
  return (
    <section id="daily" aria-labelledby="daily-heading">
      <div className="issue">
        Daily challenge　/　
        {new Date(day * 86400000).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          timeZone: 'UTC',
        })}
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
        {feedback ||
          (complete && (result.close ? 'Solved today!' : 'You solved this earlier. The dial has moved.'))}
      </p>
      {complete && !result.close && (
        <button className="forget" onClick={() => onGravity(puzzle.solution)}>
          Show a matching setting
        </button>
      )}
      <details>
        <summary>Give me a hint</summary>
        {puzzle.hint}{' '}
        {['coffee', 'shot', 'bike'].includes(puzzle.scene.id) &&
          'A negative offset means short of the target or below it.'}
      </details>
      <div className="week">
        <div>
          <span>{days.length} of 7 days solved</span>
          <ol aria-label="Last seven days in UTC">
            {Array.from({ length: 7 }, (_, i) => {
              const date = day - 6 + i;
              const solved = days.includes(date);
              const label = new Date(date * 86400000).toLocaleDateString('en-US', {
                weekday: 'short',
                timeZone: 'UTC',
              });
              return (
                <li key={date} data-solved={solved} aria-current={i === 6 ? 'date' : undefined}>
                  <span>{label}</span>
                  <b aria-label={solved ? 'Solved' : 'Unsolved'}>{solved ? '✓' : '·'}</b>
                </li>
              );
            })}
          </ol>
        </div>
        <div className="tomorrow">
          Tomorrow at 00:00 UTC<strong>{daily(day + 1).title}</strong>
        </div>
      </div>
      {days.length > 0 && (
        <button
          className="forget"
          onClick={() => {
            try {
              if (!window.confirm('Clear daily results and streaks, including synced history if signed in?'))
                return;
              progressStore.removeItem(key);
            } catch {}
            setDays([]);
            setFeedback('');
          }}
        >
          Clear challenge history
        </button>
      )}
    </section>
  );
}
