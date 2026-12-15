import { useEffect, useState, useRef } from 'react';
import { paint } from './paint';
import { scenes, earth, round, result, fromDays, cinema, type Scene } from './model';
import { observeReading } from '../content/engagement';
import './sound.css';
const path = '/articles/speed-of-sound/';
const limit = (c: number) => Math.max(171.5, Math.min(514.5, Math.round(c * 2) / 2));
const still = [0.45, 0.43, 0.37, 0.48, 0.42, 0.32, 0.41, 0.76, 0.35, 0.35];
function SyncCue({ offset }: { offset: number }) {
  const late = offset > 0;
  const matched = Math.abs(offset) <= 1;
  return (
    <p id="sync-cue">
      <span role="status">
        <strong>
          {Math.abs(offset) < 1e-7
            ? 'Right on cue!'
            : 'Jo hears the clap ' + round(Math.abs(offset)) + ' ms ' + (late ? 'late.' : 'early.')}
        </strong>{' '}
        {matched
          ? 'Within 1 ms.'
          : late ? 'Try a higher speed.' : 'Try a lower speed.'}
      </span>{' '}
      {matched && <a href="#alley">Follow the echo →</a>}
    </p>
  );
}

function Pair({
  s,
  c,
  playing,
  zoom = 0,
  frame = 0,
  fromStart = false,
  open,
}: {
  s: Scene;
  c: number;
  playing: boolean;
  zoom?: number;
  frame?: number;
  fromStart?: boolean;
  open?: () => void;
}) {
  const pair = useRef<HTMLDivElement>(null);
  const time = useRef(fromStart ? 0 : still[scenes.indexOf(s)]);
  const previous = useRef(frame);
  useEffect(() => {
    const el = pair.current!;
    const canvases = Array.from(el.querySelectorAll('canvas'));
    let raf = 0,
      last = 0,
      visible = false;
    if (previous.current !== frame) {
      time.current = (time.current + Math.sign(frame - previous.current) / 120 + 1) % 1;
      previous.current = frame;
    }
    function render() {
      canvases.forEach((canvas, i) => {
        if (!canvas.closest('figure')!.hidden) paint(canvas, s, c, !!i, time.current);
      });
    }
    function tick(now: number) {
      if (last) time.current = (time.current + Math.min(80, now - last) / 6000) % 1;
      last = now;
      render();
      raf = requestAnimationFrame(tick);
    }
    function update() {
      cancelAnimationFrame(raf);
      last = 0;
      if (visible && !document.hidden) {
        render();
        if (playing) raf = requestAnimationFrame(tick);
      }
    }
    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    io.observe(el);
    document.addEventListener('visibilitychange', update);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', update);
    };
  }, [s, c, playing, frame, zoom]);
  return (
    <div className="paired" ref={pair}>
      {[false, true].map((a, i) => {
        const data = result(s, c, a);
        const art = (
          <span className="art">
            <img
              src={'/sound/' + s.id + '.jpg'}
              alt=""
              loading={s.id === 'cinema' ? 'eager' : 'lazy'}
              style={{ left: a ? '-100%' : 0 }}
            />
            <canvas
              width={open ? 864 : 1440}
              height={open ? 490 : 816}
              aria-label={s.title + ' · ' + data.action + ' · ' + data.value}
            />
          </span>
        );
        return (
          <figure key={i} data-experiment-view="" hidden={!!zoom && zoom !== i + 1}>
            <figcaption>
              <b>{a ? 'Adjusted' : 'Usual'}</b> <span>{data.action}</span>
            </figcaption>
            {open ? (
              <button
                className="expand-animation"
                aria-label={'View full screen: ' + s.title + (a ? ' adjusted' : ' usual')}
                onClick={open}
              >
                {art}
                <span aria-hidden="true">⛶</span>
              </button>
            ) : (
              art
            )}
            <div className="reading">
              <strong>{data.value}</strong> <span>{data.ratio}</span>
            </div>
          </figure>
        );
      })}
    </div>
  );
}
function Dial({
  c,
  set,
  ready,
  large = false,
}: {
  c: number;
  set: (v: number) => void;
  ready: boolean;
  large?: boolean;
}) {
  return (
    <label>
      Sound{' '}
      <b>
        {c} m/s · {round(c / 343, 3)}× Earth
      </b>
      <input
        type="range"
        aria-label="Speed of sound in metres per second"
        aria-valuetext={c + ' metres per second'}
        disabled={!ready}
        aria-describedby={large ? undefined : 'sync-cue'}
        data-master-parameter={large ? undefined : ''}
        min="171.5"
        max="514.5"
        step=".5"
        value={c}
        onChange={(e) => set(+e.target.value)}
      />
    </label>
  );
}
function Viewer({
  s,
  c,
  set,
  close,
  play,
}: {
  s: Scene;
  c: number;
  set: (n: number) => void;
  close: () => void;
  play: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [zoom, z] = useState(0),
    [running, run] = useState(play),
    [frame, f] = useState(1),
    [key, restart] = useState(0);
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  function step(d: number) {
    run(false);
    f((v) => v + d);
  }
  return (
    <dialog ref={dialog} aria-label={s.title} onCancel={close}>
      <div className="viewer">
        <header>
          <strong>
            {s.metric} · {round(s.seconds * 1000, 1)} ms loop
          </strong>
          <button
            onClick={() => {
              dialog.current?.close();
              close();
            }}
          >
            Close
          </button>
        </header>
        <Pair key={key} s={s} c={c} playing={running} zoom={zoom} frame={frame} fromStart={key > 0} />
        <footer>
          <Dial c={c} set={set} ready large />
          <div className="switches">
            {['Compare', 'Usual', 'Adjusted'].map((v, i) => (
              <button key={v} aria-pressed={zoom === i} onClick={() => z(i)}>
                {v}
              </button>
            ))}
            <button aria-label="Previous frame" onClick={() => step(-1)}>
              ‹
            </button>
            <button onClick={() => run(!running)}>{running ? 'Pause' : 'Play'}</button>
            <button aria-label="Next frame" onClick={() => step(1)}>
              ›
            </button>
            <button
              onClick={() => {
                restart((k) => k + 1);
                f(0);
                run(true);
              }}
            >
              Replay
            </button>
          </div>
        </footer>
      </div>
    </dialog>
  );
}
function Tools({
  s,
  c,
  set,
  open,
  ready,
}: {
  s: Scene;
  c: number;
  set: (v: number) => void;
  open: () => void;
  ready: boolean;
}) {
  const [msg, tell] = useState(''),
    [saved, keep] = useState<number>();
  const key = 'jump:speed-of-sound:' + s.id;
  useEffect(() => tell(''), [c]);
  useEffect(() => {
    try {
      const n = Number(localStorage.getItem(key));
      if (n === limit(n)) keep(n);
    } catch {}
  }, []);
  async function copy() {
    const notes = document.querySelector('#' + s.id + ' details[open]') ? '&notes=1' : '';
    const url = location.origin + path + '?c=' + c + notes + '#' + s.id;
    try {
      await navigator.clipboard.writeText(url);
      tell('Link copied');
    } catch {
      tell(url);
    }
  }
  return (
    <div className="tools">
      <button disabled={!ready} onClick={open}>
        Full screen
      </button>
      <button disabled={!ready} onClick={copy}>
        Copy link
      </button>
      <button
        disabled={!ready}
        onClick={() => {
          try {
            if (c === saved) {
              localStorage.removeItem(key);
              keep(undefined);
            } else {
              localStorage.setItem(key, String(c));
              keep(c);
            }
          } catch {
            tell('Device storage unavailable');
          }
        }}
      >
        {saved === c ? 'Unsave' : 'Save here'}
      </button>
      {saved && saved !== c && <button onClick={() => set(saved)}>Restore {saved} m/s</button>}
      <span role="status">{msg}</span>
    </div>
  );
}
function Games({ c, ready, set }: { c: number; ready: boolean; set: (n: number) => void }) {
  const [guess, pick] = useState(''),
    [lead, adjust] = useState(200),
    [error, score] = useState<number>(),
    [day, date] = useState(0),
    [done, win] = useState(false),
    [attempt, check] = useState('');
  useEffect(() => {
    score(undefined);
    check('');
  }, [c]);
  useEffect(() => {
    const tick = () => date(Math.floor(Date.now() / 86400000));
    tick();
    const id = setInterval(tick, 30000);
    return () => clearInterval(id);
  }, []);
  const key = 'jump:speed-of-sound:daily';
  useEffect(() => {
    check('');
    try {
      win(day > 0 && localStorage.getItem(key) === String(day));
    } catch {}
  }, [day]);
  const target = fromDays(day);
  return (
    <section className="games">
      <div className="challenge">
        <h2>Call it before the band does</h2>
        <p>At half sound speed, what happens to a fixed pipe’s fundamental?</p>
        {['Up', 'Down', 'Unchanged'].map((v) => (
          <button key={v} disabled={!ready} onClick={() => pick(v)}>
            {v}
          </button>
        ))}
        {guess && (
          <p role="status">
            {guess === 'Down' ? 'Right!' : 'Listen on paper.'} Twice the travel time means half the frequency.{' '}
            <a href="#organ" onClick={() => set(171.5)}>
              See the pipe
            </a>
          </p>
        )}
      </div>
      <div className="practice" id="practice">
        <h2>Run the projection booth</h2>
        <p>
          Sync the clap at 68.6 m within 1 ms. The picture cuts at 400 ms. How early should you send sound at{' '}
          {c} m/s?
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            score(cinema(c, lead));
          }}
        >
          <label>
            Audio lead (ms){' '}
            <input
              type="number"
              min="0"
              max="400"
              required
              value={lead}
              onChange={(e) => {
                adjust(+e.target.value);
                score(undefined);
              }}
            />
          </label>{' '}
          <button disabled={!ready} className="go">
            Run cue
          </button>
        </form>
        {error !== undefined && (
          <p role="status">
            {Math.abs(error) <= 1 ? 'In sync! ' : error > 0 ? 'Send it earlier. ' : 'Send it later. '}
            {round(Math.abs(error))} ms {Math.abs(error) < 0.005 ? 'offset' : error > 0 ? 'late' : 'early'}.
          </p>
        )}
      </div>
      <div id="daily">
        <h2>Daily sound check</h2>
        {day > 0 && (
          <>
            <p>
              {new Date(day * 86400000).toISOString().slice(0, 10)} UTC · Use the main dial. Make sound cross{' '}
              {target.distance} m in {target.delay} ms, within 1 ms.
            </p>
            <div className="tools">
              <button
                onClick={() => {
                  const dt = (target.distance * 1000) / c - target.delay;
                  check(
                    round(Math.abs(dt)) + ' ms ' + (Math.abs(dt) < 0.005 ? 'off' : dt > 0 ? 'late' : 'early'),
                  );
                  if (Math.abs(dt) <= 1) {
                    win(true);
                    try {
                      localStorage.setItem(key, String(day));
                    } catch {}
                  }
                }}
              >
                Check time
              </button>
              {done && (
                <button
                  onClick={() => {
                    win(false);
                    check('');
                    try {
                      localStorage.removeItem(key);
                    } catch {}
                  }}
                >
                  Clear result
                </button>
              )}
            </div>
            <p role="status">
              {attempt} {done ? 'Solved today on this device. Tomorrow brings a new route.' : ''}
            </p>
          </>
        )}
      </div>
      <div className="sheet">
        <h2>Field trip on paper</h2>
        <p>
          At {c} m/s, calculate the alley echo time for a 34.3 m wall. Draw the outbound and return paths.
          Then find the open pipe length for 343 Hz.
        </p>
        <p>Use t = 2d/c and L = c/(2f). Compare with 343 m/s. Which quantity grows as c rises?</p>
        <button disabled={!ready} onClick={() => window.print()}>
          Print activity
        </button>
      </div>
    </section>
  );
}
export default function Sound() {
  const [c, set] = useState(171.5),
    [ready, enable] = useState(false),
    [playing, play] = useState(false),
    [selected, view] = useState<Scene>();
  useEffect(() => {
    const url = new URL(location.href),
      q = Number(url.searchParams.get('c'));
    if (q && Number.isFinite(q)) set(limit(q));
    if (url.searchParams.get('notes') === '1' && scenes.some((s) => url.hash === '#' + s.id))
      document.querySelector(url.hash + ' details')?.setAttribute('open', '');
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => play(!motion.matches);
    update();
    motion.addEventListener('change', update);
    enable(true);
    const stop = observeReading('speed-of-sound');
    return () => {
      stop?.();
      motion.removeEventListener('change', update);
    };
  }, []);
  return (
    <div className="sound" data-article="speed-of-sound">
      <div className="dial">
        <Dial c={c} set={set} ready={ready} />
        <button disabled={!ready} data-reset-parameter="" onClick={() => set(earth)}>
          Reset · 343
        </button>
        <button disabled={!ready} onClick={() => play(!playing)}>
          {playing ? 'Pause' : 'Play'}
        </button>
      </div>
      {scenes.map((s, i) => (
        <div key={s.id}>
          <section className="story-scene" id={s.id}>
            <div className="heading">
              <h2>
                <small>{String(i + 1).padStart(2, '0')}</small> {s.title}
              </h2>
              {s.id === 'cinema' ? <SyncCue offset={s.run(c).y} /> : <p>{s.joke}</p>}
            </div>
            <Pair s={s} c={c} playing={playing && !selected} open={() => view(s)} />
            <p className="measure">
              {s.metric} · Earth at 343 m/s gives {result(s, earth, false).value} · {round(s.seconds * 1000)}{' '}
              ms shown in 6 s
            </p>
            <Tools s={s} c={c} set={set} ready={ready} open={() => view(s)} />
            <div id={'answer-' + s.id} className="answer">
              <h3>{s.question}</h3>
              <p>{s.text}</p>
              {s.id==='parade' && <a href="/calculators/metronome/">Tap out your own marching tempo →</a>}
              {s.id==='flags' && <a href={'/calculators/wavelength/#a=343&b='+c}>Try another frequency at {c} m/s →</a>}
              {s.id==='cinema' && <a href="/calculators/speed-of-sound/#a=20&b=68.6">Calculate the delay for a real outdoor screening →</a>}
            </div>
            <details>
              <summary>How the adjustment works</summary>
              <p>{s.notes}</p>
              <a href={s.source}>
                OpenStax · University Physics Vol. 1 §
                {s.source.split('/').pop()!.split('-').slice(0, 2).join('.')}
              </a>
              {s.id === 'boat' && (
                <>
                  {' '}
                  · <a href={scenes[3].source}>Doppler derivation</a>
                </>
              )}
            </details>
          </section>
          {!i && (
            <div className="scene-directory">
              <h2>Ten stops at the sound festival</h2>
              <nav className="scene-nav" aria-label="Experiment directory">
                {scenes.map((v, j) => (
                  <a key={v.id} href={'#' + v.id}>
                    {j + 1}. {v.title}
                  </a>
                ))}
              </nav>
              <p>
                Only wave speed changes in our fictional patch of still air. Earth here means 343 m/s at about
                20 °C. The dial runs from half to one and a half times that speed. No change to light, clocks
                or electronics. We ignore wind, losses and dispersion. Gold arcs track pulses. Under the movie
                screen the gold dot marks arrival, the white tick marks the cut and the green hand tracks
                time. Curves show pressure or its envelope. People, sizes and reactions are illustrative. Each
                pair shares a clock.
              </p>
              <p>
                <a href="#practice">Try the projection booth</a> · <a href="#daily">Daily puzzle</a> ·{' '}
                <a href="#sources">Sources</a> · <a href="#calculators">Calculators</a>
              </p>
            </div>
          )}
          {i === 2 && <Games c={c} set={set} ready={ready} />}
        </div>
      ))}
      {selected && <Viewer s={selected} c={c} set={set} play={playing} close={() => view(undefined)} />}
    </div>
  );
}
