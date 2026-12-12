import { useState, useEffect } from 'react';
import { topics } from '../content/poll';
import { scenes, gravityBounds } from './scenes';
import { explain } from './reading';

const key = 'jump:gravity:vote:1';
type Topic = keyof typeof topics;
export function NextWorld({ ready }: { ready: boolean }) {
  const [vote, set] = useState<Topic>();
  const [busy, wait] = useState(false);
  const [message, say] = useState('');
  useEffect(() => {
    try {
      const choice = localStorage.getItem(key) as Topic;
      if (Object.hasOwn(topics, choice)) set(choice);
    } catch {}
  }, []);
  async function submit(choice: Topic) {
    if (busy || vote) return;
    if (location.origin !== 'https://thejumpuniverse.com') {
      say('Voting opens on the live site.');
      return;
    }
    if(navigator.doNotTrack==='1'||('globalPrivacyControl' in navigator && navigator.globalPrivacyControl)){
      say('Your privacy preference is active. No vote was sent.');
      return;
    }
    wait(true);
    try {
      const response = await fetch('/api/reading/gravity/vote-' + choice, {
        method: 'POST',
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        signal: AbortSignal.timeout(8000),
      });
      if (response.status !== 204) throw Error();
      set(choice);
      say('');
      try {
        localStorage.setItem(key, choice);
      } catch {}
    } catch {
      say('Vote could not be confirmed. You can keep exploring.');
    } finally {
      wait(false);
    }
  }
  return (
    <aside className="passport poll">
      <h2>Which world should we explore?</h2>
      <p>Vote for a future issue. We tally choices without names or email addresses.</p>
      {!vote && (
        <div className="tools">
          {(Object.keys(topics) as Topic[]).map((k) => (
            <button disabled={!ready || busy} key={k} onClick={() => submit(k)}>
              {topics[k]}
            </button>
          ))}
        </div>
      )}
      <p role="status">{vote ? 'Your pick · ' + topics[vote] : busy ? 'Recording your vote…' : message}</p>
    </aside>
  );
}

const predictions = [
  {
    id: 'bike',
    question: 'Jo brakes on the usual mark at half gravity. Where does she stop?',
    answers: ['Before the line', 'On the line', 'Past the line'],
    correct: 2,
  },
  {
    id: 'swing',
    question: 'At half gravity, how long does a round trip take on the same swing?',
    answers: ['Half as long', 'About 1.41× as long', 'Twice as long'],
    correct: 1,
  },
  {
    id: 'scale',
    question: 'At half gravity, what happens to Sam’s mass?',
    answers: ['It stays at 64 kg', 'It falls to 32 kg', 'It doubles'],
    correct: 0,
  },
] as const;
export function Predict({ ready, change }: { ready: boolean; change: (g: number) => void }) {
  const [index, select] = useState(0);
  const [answer, choose] = useState<number>();
  const item = predictions[index];
  const scene = scenes.find((s) => s.id === item.id)!;
  const g = gravityBounds.min;
  return (
    <aside className="challenge">
      <h2>{item.question}</h2>
      <div className="tools">
        {item.answers.map((label, i) => (
          <button disabled={!ready} key={label} aria-pressed={answer === i} onClick={() => choose(i)}>
            {label}
          </button>
        ))}
      </div>
      {answer !== undefined && (
        <>
          <p role="status">
            {answer === item.correct ? 'Exactly. ' : 'Look again. '}
            {item.answers[item.correct]}. {explain(scene, g)}
          </p>
          <div className="tools">
            <a href={'#' + item.id} onClick={() => change(g)}>
              Test at 4.90 m/s²
            </a>
            <button
              onClick={() => {
                select((index + 1) % predictions.length);
                choose(undefined);
              }}
            >
              Next prediction
            </button>
          </div>
        </>
      )}
    </aside>
  );
}
