import AnimationViewer from '../components/AnimationViewer';
import { shotPreparation, shotReaction } from './basketballAnimation';
import { memo, useEffect, useRef, useState } from 'react';
import { illustrate } from './illustrate';
import { earthGravity, gravityBounds, scenes, type GravityScene } from './scenes';
import './gravity-article.css';

const timeScale: Partial<Record<GravityScene['id'], number>> = {
  coffee: .30, step: .34, jump: .62, tap: 1.7,
};

function format(value: number, unit: string) {
  const rounded = Number(value.toFixed(2));
  const formatted = (Object.is(rounded, -0) ? 0 : rounded).toFixed(2);
  return `${rounded > 0 && unit === 'N·m' ? '+' : ''}${formatted} ${unit}`;
}

const SceneComparison = memo(function SceneComparison(
  { scene, index, gravity, playing, revision, onGravity, onPlaying, compact }: {
    scene: GravityScene; index: number; gravity: number; playing: boolean; revision: number;
    onGravity: (value: number) => void; onPlaying: () => void;
    compact: boolean;
  },
) {
  const section = useRef<HTMLElement>(null);
  const usualCanvas = useRef<HTMLCanvasElement>(null);
  const adaptedCanvas = useRef<HTMLCanvasElement>(null);
  const clock = useRef({ time: 0, gravity, revision });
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
      const targetW = Math.min(960, Math.max(360, Math.round(cssW * dpr)));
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
    const cycle = scene.id === 'shot'
      ? shotPreparation + duration + shotReaction
      : steadyState
        ? 2.8
        : Math.max(2.0, duration / speed + 1.15);
    const state = clock.current;
    if (state.gravity !== gravity || state.revision !== revision) {
      Object.assign(state, { gravity, revision, time: 0 });
    }
    let visible = false;
    let paintedOnce = false;
    let frame: number | undefined;
    let previous: number | undefined;
    let lastDraw = 0;

    function paint(at: number) {
      fitCanvas(leftCanvas!, left!);
      fitCanvas(rightCanvas!, right!);
      const reveal = steadyState ? Math.min(1, at / 0.85) : Math.min(1, at * 1.5);
      illustrate(left!, scene, trials[0], at * speed, reveal);
      illustrate(right!, scene, trials[1], at * speed, reveal);
      paintedOnce = true;
    }

    function tick(now: number) {
      frame = undefined;
      if (previous !== undefined) {
        if (now - lastDraw < 32) {
          sync();
          return;
        }
        const dt = Math.min(0.1, (now - previous) / 1000);
        state.time = continuous ? state.time + dt : (state.time + dt) % cycle;
      }
      previous = now;
      lastDraw = now;
      paint(state.time);
      sync();
    }

    function sync() {
      if (playing && visible && !document.hidden) {
        frame ??= requestAnimationFrame(tick);
      } else {
        if (frame !== undefined) cancelAnimationFrame(frame);
        frame = undefined;
        previous = undefined;
      }
    }

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !paintedOnce) {
        paint(!playing && state.time === 0 ? (continuous ? 0.35 : cycle) : state.time);
      }
      sync();
    }, { rootMargin: '160px 0px' });
    observer.observe(element);

    const resize = new ResizeObserver(() => {
      if (visible) paint(!playing && state.time === 0 ? (continuous ? 0.35 : cycle) : state.time);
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
  }, [scene, gravity, playing, revision, speed]);

  const options = [
    { kind: 'usual', title: 'The usual way', copy: scene.usual, trial: usual, ref: usualCanvas },
    { kind: 'adapted', title: 'The adjustment', copy: scene.adapted, trial: adapted, ref: adaptedCanvas },
  ];
  return (
    <section className="story-scene" id={scene.id} ref={section} aria-labelledby={`heading-${scene.id}`}>
      <div className="scene-heading">
        <div className="chapter-mark" aria-hidden="true">{String(index + 1).padStart(2, '0')}</div>
        <div><h2 id={`heading-${scene.id}`}>{scene.title}</h2><p>{scene.intro}</p></div>
      </div>
      <div className="paired">
        {options.map(({ kind, title, copy, trial, ref }) => (
          <figure key={title} data-experiment-view={kind}>
            <figcaption><h3>{title}</h3><p>{copy}</p></figcaption>
            <AnimationViewer title={`${scene.title} · ${title}`} gravity={gravity} onGravity={onGravity} playing={playing} onPlaying={onPlaying}>
            <div className={`stage stage-${scene.id}`} style={{
              backgroundImage: `linear-gradient(#20383225, #20383232), url(/gravity/${scene.id}.webp)`,
            }}>
              <canvas ref={ref} width={960} height={600} role="img"
                aria-label={`${title}. ${scene.metric}: ${format(trial.measure, scene.unit)}.`} />
            </div>
            </AnimationViewer>
            <div className="result">
              <div className="result-value">
                <strong>{format(trial.measure, scene.unit)}</strong>
                {hasEarthMultiple && <span className="earth-multiple">{(trial.measure / earth.measure).toFixed(2)}× Earth</span>}
              </div>
              <span>{scene.metric}<br />{trial.setup}</span>
            </div>
          </figure>
        ))}
      </div>
      <div className="scene-foot">
        <span>Earth reference · <b>{format(earth.measure, scene.unit)}</b></span>
        {speed !== 1 && <span>{speed < 1 ? 'Shown in slow motion' : 'Shown sped up'}</span>}
      </div>
      {compact ? <p><a href={`/articles/gravity/#${scene.id}`}>Equations, assumptions and sources for this experiment</a></p> : <details>
        <summary>Model and assumptions</summary>
        <p>{scene.science}</p>
        {scene.id === 'shot' && <p>Sam prepares the shot before the ball leaves the hands. The ball then follows the calculated trajectory until it reaches the hoop plane. Sam’s movements and reaction are illustrative.</p>}
        {scene.id === 'jump' && <p>Dots mark equal intervals of flight time.</p>}
        <p><a href={scene.source}>Source · OpenStax University Physics</a></p>
      </details>}
    </section>
  );
});

export default function GravityArticle({ leadScene, compact = false }: { leadScene?: GravityScene['id']; compact?: boolean } = {}) {
  const orderedScenes = leadScene ? [...scenes.filter(scene => scene.id === leadScene), ...scenes.filter(scene => scene.id !== leadScene)] : scenes;
  const [gravity, setGravity] = useState(6.50);
  const [playing, setPlaying] = useState(false);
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
      <section className="master" aria-label="Shared gravity controls">
        <div className="master-range">
          <div className="spread"><label htmlFor="article-gravity">Local gravity</label><output htmlFor="article-gravity">{gravity.toFixed(2)} m/s² <span className="earth-multiple">· {(gravity / earthGravity).toFixed(2)}× Earth</span></output></div>
          <input id="article-gravity" data-master-parameter="gravity" type="range" min={gravityBounds.min} max={gravityBounds.max} step=".01" value={gravity}
            aria-valuetext={`${gravity.toFixed(2)} meters per second squared, ${(gravity / earthGravity).toFixed(2)} times Earth gravity`}
            onChange={event => setGravity(event.currentTarget.valueAsNumber)} />
          <div className="spread scale-labels"><span>4.90</span><span>Earth 9.81</span><span>14.71 m/s²</span></div>
        </div>
        <div className="master-actions">
          <button type="button" data-reset-parameter onClick={() => setGravity(earthGravity)}>Reset to Earth</button>
          <button type="button" onClick={() => setPlaying(value => !value)}>{playing ? 'Pause' : 'Play'}</button>
          <button type="button" onClick={() => { setRevision(value => value + 1); setPlaying(true); }}>Replay</button>
        </div>
      </section>
      <section className="scene-directory" aria-label="All ten experiments">
        <h2>Ten everyday experiments. One gravity dial.</h2>
        <p>All ten are below. Compare the usual action with an adjustment at the same gravity.</p>
        <nav className="scene-nav" aria-label="Jump to a demonstration">
          {orderedScenes.map((scene, index) => <a href={`#${scene.id}`} key={scene.id}><span>{String(index + 1).padStart(2, '0')}</span>{scene.title}</a>)}
        </nav>
      </section>
      {orderedScenes.map((scene, index) =>
        <SceneComparison key={scene.id} scene={scene} index={index} gravity={gravity} playing={playing} revision={revision} compact={compact} onGravity={setGravity} onPlaying={() => setPlaying(value => !value)} />,
      )}
    </div>
  );
}
