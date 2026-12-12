import Account, { usePassport } from '../account/Account';
import { progressStore } from '../account/client';
import { useEffect, useState } from 'react';
import { labels, rounds, readBook, storageKey, stamp, type Book, type Stamp } from './stamps';
import type { Attempt } from './attempts';
import { scenes, earthGravity } from './scenes';
import { explain } from './reading';
import './passport.css';

export default function Passport({ ready, gravity }: { ready: boolean; gravity: number }) {
  const view = usePassport();
  const [book, setBook] = useState<Book>({});
  const [local, stored] = useState(true);
  const [last, pick] = useState('');
  const [sheet, show] = useState(false);
  useEffect(() => {
    const load = () => {
      try {
        setBook(readBook(progressStore.getItem(storageKey)));
      } catch {
        stored(false);
      }
    };
    load();
    function earn(event: Event) {
      const { id, result } = (event as CustomEvent<{ id: Attempt; result: Stamp }>).detail;
      setBook((prev) => stamp(prev, id, result));
      try {
        const prior = readBook(progressStore.getItem(storageKey));
        progressStore.setItem(storageKey, JSON.stringify(stamp(prior, id, result)));
      } catch {
        stored(false);
      }
    }
    window.addEventListener('passport-refresh', load);
    window.addEventListener('jump-stamp', earn);
    window.addEventListener('storage', load);
    return () => {
      window.removeEventListener('passport-refresh', load);
      window.removeEventListener('jump-stamp', earn);
      window.removeEventListener('storage', load);
    };
  }, []);
  function surprise() {
    const pool = scenes.filter((s) => s.id !== last);
    const id = pool[Math.floor(Math.random() * pool.length)].id;
    pick(id);
    location.hash = id;
    const heading = document.getElementById('heading-' + id);
    if (heading) {
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }
    document.getElementById(id)?.scrollIntoView();
  }
  const total = Object.keys(book).length;
  return (
    <section className="passport" id="passport" aria-labelledby="passport-heading">
      <div className="passport-head">
        <h2 id="passport-heading">Universe Passport</h2>
        <span>{total} / 3 collected</span>
      </div>
      <p>
        {total === 3
          ? 'All three stamps earned. Try again at a different gravity.'
          : 'Complete a challenge to earn its stamp.'}{' '}
        {view?.account
          ? 'Personal bests sync to your Passport.'
          : local
            ? 'Your fewest tries stay on this device.'
            : 'Records last for this visit.'}
      </p>
      <div className="stamps">
        {rounds.map((id, i) => {
          const record = book[id];
          return (
            <a href={'#' + id} key={id} data-won={!!record}>
              <span aria-hidden="true">{record ? '✓' : '0' + (i + 1)}</span>
              <div>
                {labels[id]}
                <small>
                  {record
                    ? record.tries +
                      (record.tries === 1 ? ' try' : ' tries') +
                      ' at ' +
                      (record.g / earthGravity).toFixed(2) +
                      '× Earth'
                    : 'Try this challenge →'}
                </small>
              </div>
            </a>
          );
        })}
      </div>
      <div className="tools">
        <button disabled={!ready} onClick={surprise}>
          Surprise me
        </button>
        <button disabled={!ready} aria-expanded={sheet} onClick={() => show(!sheet)}>
          Classroom worksheet
        </button>
        {total > 0 && (
          <button
            onClick={() => {
              try {
                progressStore.removeItem(storageKey);
              } catch {}
              setBook({});
            }}
          >
            Clear stamps
          </button>
        )}
      </div>
      <Account earned={total > 0} />
      {sheet && (
        <section className="worksheet">
          <h3>What changes at {(gravity / earthGravity).toFixed(2)}× Earth?</h3>
          <p>
            Gravity is {gravity.toFixed(2)} m/s². Earth is 9.81 m/s². Predict each result, test the usual
            action, then describe the adjustment that restores the Earth result.
          </p>
          {rounds.map((id, i) => {
            const s = scenes.find((v) => v.id === id)!;
            return (
              <article key={id}>
                <h4>
                  {i + 1}. {s.title}
                </h4>
                <p>
                  {s.usual} Measure {s.metric.toLowerCase()} in {s.unit}.
                </p>
                <p>Prediction ___________________　 Result ___________________</p>
                <p>Adjustment ______________________________________________</p>
                <details>
                  <summary>Teacher notes</summary>
                  {explain(s, gravity)} {s.trial(gravity, true).setup}.
                </details>
              </article>
            );
          })}
          <button
            onClick={() => {
              document.body.classList.add('worksheet-mode');
              try {
                window.print();
              } finally {
                document.body.classList.remove('worksheet-mode');
              }
            }}
          >
            Print student copy
          </button>
        </section>
      )}
    </section>
  );
}
