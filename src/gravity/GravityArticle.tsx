import {progressStore} from '../account/client';
import { NextWorld, Predict } from './NextWorld';
import Passport from './Passport';
import { jumpPreparation, jumpRate } from './longJump';
import Practice from './Practice';
import DailyChallenge from './DailyChallenge';
import { observeReading } from '../content/engagement';
import { readGravity, explain, calculation } from './reading';
import { shotPreparation, shotReaction } from './basketballAnimation';
import { Fragment, memo, useCallback, useEffect, useRef, useState } from 'react';
import { illustrate } from './illustrate';
import { earthGravity, gravityBounds, scenes, type GravityScene } from './scenes';
import './gravity-article.css';

const timeScale: Partial<Record<GravityScene['id'], number>> = {
  coffee: 0.3,
  step: 0.34,
  jump: jumpRate,
  tap: 1.7,
};

function format(value: number, unit: string) {
  const rounded = Number(value.toFixed(2));
  const formatted = (Object.is(rounded, -0) ? 0 : rounded).toFixed(2);
  return `${rounded > 0 && unit === 'N·m' ? '+' : ''}${formatted} ${unit}`;
}

const SceneComparison = memo(function SceneComparison({
  scene,
  ready,
  index,
  gravity,
  playing,
  revision,
  onGravity,
  onPlaying,
}: {
  scene: GravityScene;
  ready: boolean;
  index: number;
  gravity: number;
  playing: boolean;
  revision: number;
  onGravity: (value: number) => void;
  onPlaying: () => void;
}) {
  const [practice, setPractice] = useState(false);
  useEffect(() => {
    if (scene.id !== 'coffee') return;
    const trigger = document.querySelector<HTMLButtonElement>('.play-lead');
    if (!trigger) return;
    const start = () => setPractice(true);
    trigger.hidden = false;
    trigger.addEventListener('click', start);
    return () => trigger.removeEventListener('click', start);
  }, [scene.id]);
  const [expanded, expand] = useState(false);
  const [view, setView] = useState('both');
  const dialog = useRef<HTMLDialogElement>(null);
  const timeline = useRef<HTMLProgressElement>(null);
  const timer = useRef<HTMLSpanElement>(null);
  const seek = useRef<(offset: number) => void>(() => {});
  const opener = useRef<number>(0);
  const [once, setOnce] = useState(false);
  const [slow, setSlow] = useState(false);
  const [copied, setCopied] = useState('');
  const [saved, setSaved] = useState(false);
  const key = 'jump:gravity:' + scene.id;
  useEffect(() => {
    const refreshSaved=()=>{
      try {setSaved(progressStore.getItem(key)===gravity.toFixed(2))}catch{setSaved(false)}
    };
    refreshSaved();
    window.addEventListener('passport-refresh',refreshSaved);
    setCopied('');
    return ()=>window.removeEventListener('passport-refresh',refreshSaved);
  }, [gravity, key]);
  useEffect(() => {
    if (!expanded) return;
    dialog.current?.showModal();
    const old = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = old;
    };
  }, [expanded]);
  const close = () => {
    expand(false);
    setView('both');
    setSlow(false);
    setOnce(false);
    requestAnimationFrame(() =>
      section.current
        ?.querySelectorAll<HTMLButtonElement>('.expand-animation')
        [opener.current]?.focus({ preventScroll: true }),
    );
  };
  const url = () =>
    location.origin +
    '/articles/gravity/?g=' +
    gravity.toFixed(2) +
    (section.current?.querySelector('details')?.open ? '&notes=1' : '') +
    '#' +
    scene.id;
  async function share() {
    try {
      await navigator.clipboard.writeText(url());
      setCopied('Link copied');
    } catch {
      setCopied(url());
    }
  }
  const section = useRef<HTMLElement>(null);
  const usualCanvas = useRef<HTMLCanvasElement>(null);
  const adaptedCanvas = useRef<HTMLCanvasElement>(null);
  const clock = useRef({ time: 0, gravity, revision, manual: false });
  const usual = scene.trial(gravity, false);
  const adapted = scene.trial(gravity, true);
  const earth = scene.trial(earthGravity, false);
  const hasEarthMultiple = Math.abs(earth.measure) >= 0.005;
  const speed = timeScale[scene.id] ?? 1;

  useEffect(() => {
    const leftCanvas = usualCanvas.current;
    const rightCanvas = adaptedCanvas.current;
    const left = leftCanvas?.getContext('2d');
    const right = rightCanvas?.getContext('2d');
    const element = section.current;
    if (!leftCanvas || !rightCanvas || !left || !right || !element) return;

    function fitCanvas(canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) {
      const cssW = canvas.clientWidth || 480;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const targetW = Math.min(expanded ? 1920 : 1280, Math.max(360, Math.round(cssW * dpr)));
      const targetH = Math.round((targetW * 300) / 480);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
      ctx.setTransform(canvas.width / 480, 0, 0, canvas.height / 300, 0, 0);
    }

    const trials = [scene.trial(gravity, false), scene.trial(gravity, true)] as const;
    const duration = Math.max(trials[0].duration, trials[1].duration);
    const continuous = scene.id === 'swing';
    const steadyState = duration === 0;
    const preparation = scene.id === 'jump' ? jumpPreparation : scene.id === 'shot' ? shotPreparation : 0;
    const cycle =
      scene.id === 'shot'
        ? shotPreparation + duration + shotReaction
        : steadyState
          ? 2.8
          : Math.max(2.0, (duration + preparation) / speed + 1.15);
    const state = clock.current;
    if (state.gravity !== gravity || state.revision !== revision) {
      Object.assign(state, { gravity, revision, time: 0, manual: false });
    }
    let visible = false;
    let paintedOnce = false;
    let frame: number | undefined;
    let previous: number | undefined;
    let lastDraw = 0;

    const loop = continuous ? duration : cycle;
    seek.current = (offset) => {
      if (playing) onPlaying();
      if (!state.manual) state.time = continuous ? 0.35 : cycle;
      setOnce(false);
      state.manual = true;
      state.time = offset === 0 ? 0 : Math.max(0, Math.min(loop, state.time + offset));
      paint(state.time);
    };
    let needsResize = true;
    function paint(at: number) {
      if (timeline.current) {
        timeline.current.max = loop;
        timeline.current.value = at % loop || (at ? loop : 0);
      }
      if (timer.current)
        timer.current.textContent = steadyState
          ? 'Illustrative motion'
          : Math.min(
              duration,
              Math.max(0, (continuous ? at % loop : at) * speed - preparation),
            ).toFixed(2) + ' s';

      if (needsResize) {
        fitCanvas(leftCanvas!, left!);
        fitCanvas(rightCanvas!, right!);
        needsResize = false;
      }
      const reveal = steadyState ? Math.min(1, at / 0.85) : Math.min(1, at * 1.5);
      illustrate(left!, scene, trials[0], at * speed, reveal);
      illustrate(right!, scene, trials[1], at * speed, reveal);
      paintedOnce = true;
    }

    function tick(now: number) {
      frame = undefined;
      if (previous !== undefined) {
        if (now - lastDraw < (expanded ? 14 : 28)) {
          sync();
          return;
        }
        const dt = Math.min(0.1, (now - previous) / 1000);
        state.manual = true;
        state.time += dt * (slow ? 0.25 : 1);
        if (once && state.time >= loop) {
          state.time = loop;
          paint(loop);
          setOnce(false);
          return;
        }
        if (!continuous) state.time %= cycle;
      }
      previous = now;
      lastDraw = now;
      paint(state.time);
      sync();
    }

    function sync() {
      if (!practice && (playing || once) && visible && !document.hidden) {
        frame ??= requestAnimationFrame(tick);
      } else {
        if (frame !== undefined) cancelAnimationFrame(frame);
        frame = undefined;
        previous = undefined;
      }
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = expanded || entry.isIntersecting;
        if (visible && !paintedOnce) {
          paint(!playing && !once && !state.manual ? (continuous ? 0.35 : cycle) : state.time);
        }
        sync();
      },
      { rootMargin: '160px 0px' },
    );
    observer.observe(element);

    const resize = new ResizeObserver(() => {
      needsResize = true;
      if (visible) paint(!playing && !once && !state.manual ? (continuous ? 0.35 : cycle) : state.time);
    });
    resize.observe(leftCanvas);
    resize.observe(rightCanvas);

    document.addEventListener('visibilitychange', sync);
    return () => {
      observer.disconnect();
      resize.disconnect();
      document.removeEventListener('visibilitychange', sync);
      if (frame !== undefined) cancelAnimationFrame(frame);
    };
  }, [scene, gravity, playing, revision, speed, expanded, once, slow, onPlaying, practice]);

  useEffect(() => {
    const renderPrint = () => {
      const canvases = [usualCanvas.current, adaptedCanvas.current];
      canvases.forEach((canvas, i) => {
        const c = canvas?.getContext('2d');
        if (c && canvas) {
          c.setTransform(canvas.width / 480, 0, 0, canvas.height / 300, 0, 0);
          const trial = scene.trial(gravity, i === 1);
          illustrate(c, scene, trial, trial.duration + 2, 1);
        }
      });
    };
    window.addEventListener('beforeprint', renderPrint);
    return () => window.removeEventListener('beforeprint', renderPrint);
  }, [scene, gravity]);
  const options = [
    { kind: 'usual', title: 'The usual way', copy: scene.usual, trial: usual, ref: usualCanvas },
    { kind: 'adapted', title: 'The adjustment', copy: scene.adapted, trial: adapted, ref: adaptedCanvas },
  ];
  const comparison = (
    <div className="paired" data-view={view}>
      {options.map(({ kind, title, copy, trial, ref }, idx) => (
        <figure key={title} data-experiment-view={kind}>
          <figcaption>
            <h3>{title}</h3>
            <p>{copy}</p>
          </figcaption>
          <div className="picture">
            <noscript>
              <img
                className="still"
                width="864"
                height="271"
                loading="lazy"
                src={`/gravity/${scene.id}-pair.jpg`}
                alt={title + ' · ' + scene.metric + ' ' + format(trial.measure, scene.unit)}
              />
            </noscript>
            <div
              className={`stage stage-${scene.id}`}
              style={
                {
                  '--photo': `url(/gravity/${scene.id}.webp)`,
                } as React.CSSProperties
              }
            >
              <canvas
                ref={ref}
                width={960}
                height={600}
                role="img"
                aria-label={`${title}. ${scene.metric}: ${format(trial.measure, scene.unit)}.`}
              />
            </div>
            {!expanded && (
              <button disabled={!ready}
                type="button"
                className="expand-animation"
                aria-label={`View full screen: ${scene.title} · ${title}`}
                onClick={() => {
                  opener.current = idx;
                  expand(true);
                }}
              />
            )}
          </div>
          <div className="result">
            <div className="result-value">
              <strong>{format(trial.measure, scene.unit)}</strong>
              {expanded && <span>{scene.metric}</span>}
              {hasEarthMultiple && (
                <span className="earth-multiple">{(trial.measure / earth.measure).toFixed(2)}× Earth</span>
              )}
            </div>
            <span>
              {scene.metric}
              <br />
              {trial.setup}
            </span>
          </div>
        </figure>
      ))}
    </div>
  );
  return (
    <section className="story-scene" id={scene.id} ref={section} aria-labelledby={`heading-${scene.id}`}>
      <div className="scene-heading">
        <div className="chapter-mark" aria-hidden="true">
          {String(index + 1).padStart(2, '0')}
        </div>
        <div>
          <h2 id={`heading-${scene.id}`}>{scene.title}</h2>
          <p>{scene.intro}</p>
        </div>
      </div>
      {expanded ? (
        <dialog ref={dialog} className="theater" aria-label={scene.title} onClose={close}>
          <header>
            <strong>{scene.title}</strong>
            <button disabled={!ready} autoFocus onClick={() => dialog.current?.close()}>
              Close
            </button>
          </header>
          <div className="switches">
            {['both', 'usual', 'adapted'].map((mode, i) => (
              <button disabled={!ready} key={mode} aria-pressed={view === mode} onClick={() => setView(mode)}>
                {['Compare', 'Usual', 'Adjusted'][i]}
              </button>
            ))}
          </div>
          {comparison}
          <div className="transport">
            <label>
              Gravity　{gravity.toFixed(2)} m/s² · {(gravity / earthGravity).toFixed(2)}× Earth
              <input
                type="range"
                min={gravityBounds.min}
                max={gravityBounds.max}
                step=".01"
                value={gravity}
                aria-valuetext={`${gravity} meters per second squared, ${(gravity / earthGravity).toFixed(2)} times Earth`}
                onChange={(e) => onGravity(e.currentTarget.valueAsNumber)}
              />
            </label>
            <div className="playhead">
              <progress aria-label="Playback" ref={timeline} />
              <span ref={timer} />
            </div>
            <div className="switches">
              <button disabled={!ready} onClick={() => onGravity(earthGravity)}>Earth</button>
              <button disabled={!ready}
                onClick={() => {
                  if (once) setOnce(false);
                  else onPlaying();
                }}
              >
                {playing || once ? 'Pause' : 'Play'}
              </button>
              <button disabled={!ready}
                onClick={() => {
                  seek.current(0);
                  setOnce(true);
                }}
              >
                Replay once
              </button>
              <button disabled={!ready} aria-label="Previous frame" onClick={() => seek.current(-1 / 30)}>
                −
              </button>
              <button disabled={!ready} aria-label="Next frame" onClick={() => seek.current(1 / 30)}>
                +
              </button>
              <button disabled={!ready} aria-pressed={slow} onClick={() => setSlow(!slow)}>
                ¼ speed
              </button>
            </div>
          </div>
        </dialog>
      ) : (
        comparison
      )}
      <p className="insight">{explain(scene, gravity)}</p>
      <div className="scene-foot">
        <span>
          Earth reference · <b>{format(earth.measure, scene.unit)}</b>
        </span>
        {speed !== 1 && <span>{speed + '× playback'}</span>}
      </div>
      <div className="tools">
        <button disabled={!ready}
          onClick={() => {
            opener.current = 0;
            expand(true);
          }}
        >
          Full screen
        </button>
        {(scene.id === 'coffee' || scene.id === 'shot' || scene.id === 'jump') && (
          <button disabled={!ready} className="try-it" onClick={() => setPractice(true)}>
            {scene.id === 'coffee' ? 'Catch the coffee' : scene.id === 'jump' ? 'Try the jump' : 'Take the shot'}
          </button>
        )}
        <button disabled={!ready} onClick={share}>Copy link</button>
        <button disabled={!ready}
          aria-pressed={saved}
          onClick={() => {
            try {
              if (saved) progressStore.removeItem(key);
              else progressStore.setItem(key, gravity.toFixed(2));
              setSaved(!saved);
              window.dispatchEvent(new Event('jump-save'));
            } catch {
              setCopied('Storage unavailable. Copy the link instead.');
            }
          }}
        >
          {saved ? 'Saved ✓' : 'Save'}
        </button>
      </div>
      {scene.id === 'scale' && <p><a href="/calculators/relativity/#case=2&value=30&days=1">What does gravity do to a clock upstairs? →</a></p>}
      {scene.id === 'jump' && <p><a href="/calculators/pace/">Plan your next run →</a></p>}
      {scene.id === 'step' && <p><a href={'/calculators/free-fall/#a=0.24&b='+gravity}>Calculate the fall time at this gravity →</a></p>}
      {practice && (scene.id === 'coffee' || scene.id === 'shot' || scene.id === 'jump') && (
        <Practice initial={scene.id} gravity={gravity} onClose={() => setPractice(false)} />
      )}
      {copied && (
        <p role="status" className="copy">
          {copied}
        </p>
      )}
      <details>
        <summary>How the physics works</summary>
        <p>
          <b>Usual action at {gravity.toFixed(2)} m/s²</b>
          <br />
          {calculation(scene, gravity)}
        </p>
        <p>{scene.science}</p>
        {scene.id === 'shot' && (
          <p>
            Sam prepares the shot before the ball leaves the hands. The ball then follows the calculated trajectory
            until it reaches the hoop plane. Sam’s movements and reaction are illustrative.
          </p>
        )}
        {scene.id === 'jump' && <p>Dots mark equal intervals of flight time.</p>}
        <p>
          <a href={scene.source}>Source · OpenStax University Physics</a>
        </p>
        <p>
          <a href={'/articles/gravity/#answer-' + scene.id}>Read the worked example for this scene</a>
        </p>
      </details>
    </section>
  );
});

export default function GravityArticle({ leadScene = 'coffee' }: { leadScene?: GravityScene['id'] } = {}) {
  const orderedScenes = leadScene
    ? [...scenes.filter((scene) => scene.id === leadScene), ...scenes.filter((scene) => scene.id !== leadScene)]
    : scenes;
  const [ready, setReady] = useState(false);
  const [gravity, setGravity] = useState(6.5);
  useEffect(() => observeReading('gravity'), []);
  const [playing, setPlaying] = useState(false);
  const toggle = useCallback(() => setPlaying((value) => !value), []);
  const [shared, setShared] = useState('');
  const [favorites, refresh] = useState<string[]>([]);
  const [prediction, guess] = useState('');
  useEffect(() => {
    const restore = () => {
      clearTimeout(historyTimer.current);
      const query = new URLSearchParams(location.search);
      if (query.has('g')) setGravity(readGravity(query.get('g')));
      const scene = orderedScenes.find((s) => '#' + s.id === location.hash);
      if (scene) {
        const el = document.getElementById(scene.id);
        if (query.get('notes') === '1') el?.querySelector('details')?.setAttribute('open', '');
        requestAnimationFrame(() => el?.scrollIntoView());
      }
    };
    const update = () => {
      try {
        refresh(orderedScenes.map((s) => progressStore.getItem('jump:gravity:' + s.id) || ''));
      } catch {}
    };
    restore();
    update();
    setReady(true);
    const retain = (event: MouseEvent) => {
      const a = (event.target as Element).closest('a');
      if (a?.getAttribute('href')?.startsWith('#') && historyTimer.current) {
        clearTimeout(historyTimer.current);
        const here = new URL(location.href);
        here.searchParams.set('g', document.querySelector<HTMLInputElement>('[data-master-parameter]')!.value);
        history.replaceState(null, '', here);
      }
      if (
        !a ||
        a.getAttribute('href')?.startsWith('#') ||
        a.closest('.quick-answers') ||
        a.origin !== location.origin ||
        !['/', '/articles/gravity/'].includes(a.pathname) ||
        a.hasAttribute('download')
      )
        return;
      const url = new URL(a.href);
      if (!url.searchParams.has('g') || a.closest('.site-head,.article-archive')) {
        url.searchParams.set(
          'g',
          document.querySelector<HTMLInputElement>('[data-master-parameter]')?.value || '6.5',
        );
        a.href = url.href;
      }
    };
    document.addEventListener('click', retain);
    addEventListener('passport-refresh',update);
    addEventListener('jump-save', update);
    addEventListener('popstate', restore);
    return () => {
      clearTimeout(historyTimer.current);
      document.removeEventListener('click', retain);
      removeEventListener('passport-refresh',update);
      removeEventListener('jump-save', update);
      removeEventListener('popstate', restore);
    };
  }, []);
  const historyTimer = useRef(0);
  const change = useCallback((g: number) => {
    setShared('');
    setGravity(g);

    // Coalesce drag events to stay below mobile browser history write limits.
    if (historyTimer.current) clearTimeout(historyTimer.current);
    const store = () => {
      const current = new URL(location.href);
      current.searchParams.set('g', g.toFixed(2));
      history.replaceState(null, '', current);
    };
    if (g === gravityBounds.min || g === gravityBounds.max || g === earthGravity) store();
    else historyTimer.current = window.setTimeout(store, 150);
  }, []);
  async function shareWorld() {
    const url = location.origin + '/articles/gravity/?g=' + gravity.toFixed(2) + '#world';
    try {
      if (navigator.share) await navigator.share({ title: 'My gravity experiment', url });
      else {
        await navigator.clipboard.writeText(url);
        setShared('Link copied');
      }
    } catch (e) {
      if (!(e instanceof DOMException && e.name === 'AbortError')) setShared(url);
    }
  }
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    const preference = matchMedia('(prefers-reduced-motion: reduce)');
    const follow = () => setPlaying(!preference.matches);
    follow();
    preference.addEventListener('change', follow);
    return () => preference.removeEventListener('change', follow);
  }, []);

  return (
    <div className="gravity-experience" data-article="gravity">
      <noscript>
        <p>These readings show 6.50 m/s². Enable JavaScript to change gravity or play the scenes.</p>
        <style>
          {
            '.gravity-experience :is(.master,.picture .stage,.expand-animation,.tools,.challenge,.invite,.passport){display:none}'
          }
        </style>
      </noscript>
      <section className="master" aria-label="Shared gravity controls">
        <div className="master-range">
          <div className="spread">
            <label htmlFor="article-gravity">Local gravity</label>
            <output htmlFor="article-gravity">
              {gravity.toFixed(2)} m/s²{' '}
              <span className="earth-multiple">· {(gravity / earthGravity).toFixed(2)}× Earth</span>
            </output>
          </div>
          <input
            disabled={!ready}
            id="article-gravity"
            data-master-parameter="gravity"
            type="range"
            min={gravityBounds.min}
            max={gravityBounds.max}
            step=".01"
            value={gravity}
            aria-valuetext={`${gravity.toFixed(2)} meters per second squared, ${(gravity / earthGravity).toFixed(2)} times Earth gravity`}
            onChange={(event) => change(event.currentTarget.valueAsNumber)}
          />
          <div className="spread scale-labels">
            <span>4.90</span>
            <span>Earth 9.81</span>
            <span>14.71 m/s²</span>
          </div>
        </div>
        <div className="master-actions">
          <button disabled={!ready} onClick={() => change(gravityBounds.min)}>½×</button>
          <button disabled={!ready} type="button" data-reset-parameter onClick={() => change(earthGravity)}>
            Earth
          </button>
          <button disabled={!ready} onClick={() => change(gravityBounds.max)}>1½×</button>
          <button disabled={!ready} type="button" onClick={toggle}>
            {playing ? 'Pause' : 'Play'}
          </button>
          <button disabled={!ready}
            type="button"
            onClick={() => {
              setRevision((value) => value + 1);
              setPlaying(true);
            }}
          >
            Replay
          </button>
        </div>
      </section>
      {orderedScenes.map((scene, index) => (
        <Fragment key={scene.id}>
          <SceneComparison
            scene={scene}
            ready={ready}
            index={index}
            gravity={gravity}
            playing={playing}
            revision={revision}
            onGravity={change}
            onPlaying={toggle}
          />
          {index === 0 && (
            <>
              <section className="scene-directory" aria-label="All ten experiments">
                <h2>All ten experiments</h2>

                <nav className="scene-nav" aria-label="Jump to a demonstration">
                  {orderedScenes.map((scene, index) => (
                    <a href={`#${scene.id}`} key={scene.id}>
                      <span>{String(index + 1).padStart(2, '0')}</span>
                      <img loading="lazy" alt="" width="172" height="54" src={`/gravity/${scene.id}-pair.jpg`} />
                      {scene.title}
                    </a>
                  ))}
                </nav>
              </section>
              <Passport ready={ready} gravity={gravity} />
              <DailyChallenge gravity={gravity} onGravity={change} />
              <aside className="challenge">
                <h2>Before Sam jumps…</h2>
                <p>At half gravity, with the same takeoff, how far will he go?</p>
                <div className="tools">
                  {['Half as far', 'Just as far', 'Twice as far'].map((a) => (
                    <button disabled={!ready}
                      key={a}
                      aria-pressed={prediction === a}
                      onClick={() => {
                        guess(a);
                        change(gravityBounds.min);
                      }}
                    >
                      {a}
                    </button>
                  ))}
                </div>
                {prediction && (
                  <p role="status">
                    {prediction === 'Twice as far' ? 'Exactly.' : 'It’s about twice as far.'} His horizontal speed
                    stays the same, but he’s airborne twice as long.{' '}
                    <a href="#jump" onClick={() => change(gravityBounds.min)}>
                      Watch the jump
                    </a>
                  </p>
                )}
              </aside>
              <a className="invite" href="#newsletter">
                Get next week’s experiment by email →
              </a>
            </>
          )}
          {index === 1 && <Predict ready={ready} change={change}/> }
          {index === 8 && (
            <aside className="challenge">
              <h2>Can you balance the door?</h2>
              <p>Move the dial until the closing torque is as close to zero as possible.</p>
              <strong aria-live="polite">
                {Math.abs(1.2 * gravity * 0.09 - 0.85) < 0.00055
                  ? 'Balanced to the nearest step!'
                  : 1.2 * gravity * 0.09 > 0.85
                    ? 'Try less gravity ↓'
                    : 'Try more gravity ↑'}
              </strong>
            </aside>
          )}
        </Fragment>
      ))}
      <NextWorld ready={ready} />
      <section id="world" className="recap">
        <h2>Your world at {(gravity / earthGravity).toFixed(2)}× Earth</h2>
        {orderedScenes
          .filter((s) => ['coffee', 'shot', 'jump'].includes(s.id))
          .map((s) => (
            <p key={s.id}>
              <a href={'#' + s.id}>{s.title}</a>　{explain(s, gravity)}
            </p>
          ))}
        <div className="tools">
          <button disabled={!ready} onClick={shareWorld}>Share my world</button>
          <button disabled={!ready} onClick={() => window.print()}>Print experiment sheet</button>
        </div>
        {shared && (
          <p role="status" className="copy">
            {shared}
          </p>
        )}
        {favorites.some(Boolean) && (
          <>
            <h3>Saved experiments</h3>
            {favorites.map(
              (g, i) =>
                g && (
                  <p key={i}>
                    <a href={`?g=${g}#${orderedScenes[i].id}`} onClick={() => change(readGravity(g))}>
                      {orderedScenes[i].title} · {g} m/s²
                    </a>
                  </p>
                ),
            )}
          </>
        )}
      </section>
    </div>
  );
}
