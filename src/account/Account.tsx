import { useState, useEffect } from 'react';
import { progressStore, snapshot, watch, requestLink, verify, leave, syncNow, ApiError } from './client';
import { stats, historyKey } from './progress';
import { labels } from '../gravity/stamps';
import './account.css';

export function usePassport() {
  const [view, update] = useState<ReturnType<typeof snapshot>>();
  useEffect(() => {
    const read = () => update(snapshot());
    read();
    window.addEventListener('passport-refresh', read);
    return () => window.removeEventListener('passport-refresh', read);
  }, []);
  return view;
}

export default function Account({ earned }: { earned: boolean }) {
  const view = usePassport();
  const [mode, show] = useState<'start' | 'email' | 'code' | 'delete'>('start');
  const [email, address] = useState('');
  const [code, enter] = useState('');
  const [transfer, include] = useState(true);
  const [busy, wait] = useState(false);
  const [message, say] = useState('');
  useEffect(() => {
    function readLink() {
      const match = location.hash.match(/^#passport-login=([a-f0-9]{20})$/);
      if (!match) return;
      history.replaceState(null, '', location.pathname + location.search + '#passport');
      enter(match[1]);
      show('code');
      requestAnimationFrame(() =>
        document.getElementById('passport-account')?.scrollIntoView({ block: 'center' }),
      );
    }
    readLink();
    window.addEventListener('hashchange', readLink);
    const stop = watch();
    return () => {
      stop();
      window.removeEventListener('hashchange', readLink);
    };
  }, []);
  useEffect(() => {
    if (view?.account) {
      enter('');
      address('');
      show('start');
      say('');
    }
  }, [view?.account]);
  async function act(task: 'request' | 'verify' | 'logout' | 'delete') {
    if (busy) return;
    wait(true);
    say('');
    try {
      if (task === 'request') {
        await requestLink(email);
        enter('');
        show('code');
      } else if (task === 'verify') {
        await verify(code.trim().toLowerCase(), transfer);
        enter('');
        show('start');
      } else {
        await leave(task === 'delete');
        show('start');
        say(task === 'delete' ? 'Passport deleted.' : 'Signed out.');
      }
    } catch (error) {
      const status = error instanceof ApiError ? error.status : 0;
      say(
        status === 429
          ? 'Too many requests. Please wait before trying again.'
          : status === 401 || (task === 'verify' && status === 400)
            ? 'This link expired, was used, or belongs to another browser. Try the code in the original tab or request a new link.'
            : status === 400
              ? 'Check your email address.'
              : 'Could not complete that request. Please try again.',
      );
    } finally {
      wait(false);
    }
  }
  if (!view) return null;
  if (!view.live)
    return (
      <div className="passport-account">
        <a href="https://thejumpuniverse.com/articles/gravity/#passport">Sign in on the live site</a>
      </div>
    );
  const record = stats(view.progress, Date.now());
  return (
    <div className="passport-account" id="passport-account">
      {view.account ? (
        <>
          <div className="account-line">
            <b>Signed in</b>
            <span role="status">
              {view.failure ? 'Sync paused. Retry before leaving.' : view.saving ? 'Saving…' : 'Synced'}
            </span>
          </div>
          <p>
            {record.total} days solved · {record.current} in a row · Best streak {record.best}
          </p>
          <p>
            Next up →{' '}
            {record.next ? (
              <a href={'#' + record.next}>{labels[record.next]}</a>
            ) : (
              <a href="#daily">Try the daily challenge</a>
            )}
          </p>
          {mode === 'delete' ? (
            <>
              <p>
                Delete your Passport, saved experiments and history on all devices? This cannot be undone.
                Newsletter preferences stay unchanged.
              </p>
              <div className="tools">
                <button onClick={() => show('start')}>Cancel</button>
                <button disabled={busy} onClick={() => act('delete')}>
                  Delete permanently
                </button>
              </div>
            </>
          ) : (
            <div className="tools">
              {record.total > 0 && (
                <button
                  disabled={busy}
                  onClick={() => {
                    if (window.confirm('Clear all daily results and streaks on every device?'))
                      progressStore.removeItem(historyKey);
                  }}
                >
                  Reset streak history
                </button>
              )}
              <button disabled={busy} onClick={() => syncNow()}>
                Sync now
              </button>
              <button disabled={busy} onClick={() => act('logout')}>
                Sign out
              </button>
              <button disabled={busy} onClick={() => show('delete')}>
                Delete Passport
              </button>
            </div>
          )}
        </>
      ) : (
        <>
          {mode === 'start' || mode === 'delete' ? (
            <div className="account-line">
              <div>
                <b>{earned ? 'Keep your discoveries' : 'Take your progress with you'}</b>
                <p>Sync your Passport on any device, or keep playing as a guest.</p>
              </div>
              <button
                className="primary"
                onClick={() => {
                  show('email');
                  say('');
                }}
              >
                Sign in by email
              </button>
            </div>
          ) : (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void act(mode === 'email' ? 'request' : 'verify');
              }}
            >
              {mode === 'email' ? (
                <>
                  <label htmlFor="passport-email">Email for your Passport</label>
                  <p>We’ll send a one-time link. This won’t sign you up for the newsletter.</p>
                  <input
                    id="passport-email"
                    type="email"
                    autoComplete="email"
                    maxLength={254}
                    required
                    value={email}
                    onChange={(e) => address(e.target.value)}
                  />
                </>
              ) : (
                <>
                  <b>Finish signing in</b>
                  <p>
                    Open the link in this browser within 15 minutes, or paste the code from your email below.
                  </p>
                  <label htmlFor="passport-code">One-time code</label>
                  <input
                    id="passport-code"
                    type="text"
                    autoComplete="one-time-code"
                    spellCheck={false}
                    required
                    maxLength={32}
                    value={code}
                    onChange={(e) => enter(e.target.value)}
                  />
                  <label className="merge">
                    <input type="checkbox" checked={transfer} onChange={(e) => include(e.target.checked)} />
                    Move this browser’s guest progress to my Passport
                  </label>
                  <p>
                    Uncheck on shared devices. We keep your best attempts and existing account settings when
                    they overlap.
                  </p>
                </>
              )}
              <div className="tools">
                <button className="primary" disabled={busy}>
                  {busy ? 'Please wait…' : mode === 'email' ? 'Send sign-in link' : 'Confirm sign-in'}
                </button>
                {mode === 'code' && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => {
                      show('email');
                      enter('');
                      say('');
                    }}
                  >
                    New link
                  </button>
                )}
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    show('start');
                    enter('');
                    address('');
                    say('');
                  }}
                >
                  Cancel
                </button>
              </div>
              <p>
                New here? Confirming creates your Passport. <a href="/privacy/">Privacy</a>
              </p>
            </form>
          )}
          {view.failure && (
            <p>
              Account status unavailable. <button onClick={() => syncNow()}>Retry</button>
            </p>
          )}
        </>
      )}
      {message && <p role="status">{message}</p>}
    </div>
  );
}
