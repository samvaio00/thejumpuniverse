import AnimationViewer from './AnimationViewer';
import { useEffect, useRef, useState } from 'react';
import { court, earthGravity, gravityBounds, shot } from '../science/basketball';
import { paintCourt } from './court';

function measurement(offset: number) {
  if (Math.abs(offset) < .005) return 'At rim height';
  return `${Math.abs(offset).toFixed(2)} m ${offset > 0 ? 'above' : 'below'} the rim`;
}

export default function GravityLab() {
  const [gravity, setGravity] = useState(6.50);
  const [paused, setPaused] = useState(false);
  const [replay, setReplay] = useState(0);
  const section = useRef<HTMLElement>(null);
  const usualCanvas = useRef<HTMLCanvasElement>(null);
  const adaptedCanvas = useRef<HTMLCanvasElement>(null);
  const playback = useRef({ gravity, replay, time: 0 });
  const usual = shot(gravity, false);
  const adapted = shot(gravity, true);

  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setPaused(media.matches);
    sync();
    media.addEventListener('change', sync);
    return () => media.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    const left = usualCanvas.current?.getContext('2d');
    const right = adaptedCanvas.current?.getContext('2d');
    if (!left || !right || !section.current) return;
    const duration = .31 + Math.max(usual.rimTime, adapted.rimTime) + .85;
    let previous: number | undefined;
    const changed = playback.current.gravity !== gravity || playback.current.replay !== replay;
    if (changed) playback.current = { gravity, replay, time: paused ? duration : 0 };
    let frame: number | undefined;
    let visible = false;

    function draw(at: number) {
      if (!left || !right) return;
      paintCourt(left, gravity, false, at);
      paintCourt(right, gravity, true, at);
    }

    function update(now: number) {
      frame = undefined;
      if (previous !== undefined) playback.current.time = (playback.current.time + (now - previous) / 1000) % duration;
      previous = now;
      draw(playback.current.time);
      schedule();
    }

    function schedule() {
      if (visible && !document.hidden && !paused) {
        frame ??= requestAnimationFrame(update);
      } else {
        if (frame !== undefined) cancelAnimationFrame(frame);
        frame = undefined;
        previous = undefined;
      }
    }

    draw(paused && playback.current.time === 0 ? duration : playback.current.time);
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      schedule();
    });
    observer.observe(section.current);
    document.addEventListener('visibilitychange', schedule);
    return () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', schedule);
      if (frame !== undefined) cancelAnimationFrame(frame);
    };
  }, [gravity, paused, replay, usual.rimTime, adapted.rimTime]);

  return (
    <>
      <div className="controls" aria-label="Gravity simulation controls" role="group">
        <div className="range">
          <div className="range-label">
            <label htmlFor="gravity">Local gravity</label>
            <output htmlFor="gravity">{gravity.toFixed(2)} m/s² <span className="earth-multiple">· {(gravity / earthGravity).toFixed(2)}× Earth</span></output>
          </div>
          <input id="gravity" type="range" min={gravityBounds.min} max={gravityBounds.max} step=".01"
            value={gravity} onChange={event => setGravity(event.currentTarget.valueAsNumber)}
            aria-valuetext={`${gravity.toFixed(2)} meters per second squared, ${(gravity / earthGravity).toFixed(2)} times Earth gravity`} />
          <div className="range-label ticks"><span>4.90</span><span>Earth 9.81</span><span>14.71 m/s²</span></div>
        </div>
        <div className="actions">
          <button onClick={() => setGravity(earthGravity)}>Reset to Earth</button>
          <button onClick={() => setPaused(value => !value)}>{paused ? 'Play' : 'Pause'}</button>
          <button onClick={() => setReplay(value => value + 1)} disabled={paused}>Replay</button>
        </div>
      </div>
      <section className="demonstration" ref={section} aria-label="The basketball shot">
        <div className="legend"><span>Selected gravity</span><span>Earth reference</span></div>
        <div className="comparison">
          <figure>
            <figcaption><h2>Usual shot</h2><p>Sam keeps the same release speed.</p></figcaption>
            <AnimationViewer title="Basketball comparison" gravity={gravity} onGravity={setGravity} playing={!paused} onPlaying={() => setPaused(value => !value)}>
            <canvas ref={usualCanvas} width="560" height="440" role="img" aria-label={`Usual shot at the hoop plane. ${measurement(usual.rimOffset)}.`} />
            </AnimationViewer>
            <div className="readout"><strong>{measurement(usual.rimOffset)}</strong><span>{usual.speed.toFixed(2)} m/s release · 1.00× Earth</span></div>
          </figure>
          <figure>
            <figcaption><h2>Adapted shot</h2><p>Sam adjusts release speed to aim for the rim.</p></figcaption>
            <AnimationViewer title="Basketball comparison" gravity={gravity} onGravity={setGravity} playing={!paused} onPlaying={() => setPaused(value => !value)}>
            <canvas ref={adaptedCanvas} width="560" height="440" role="img" aria-label={`Adapted shot at the hoop plane. ${measurement(adapted.rimOffset)}.`} />
            </AnimationViewer>
            <div className="readout"><strong>{measurement(adapted.rimOffset)}</strong><span>{adapted.speed.toFixed(2)} m/s release · {(adapted.speed / usual.speed).toFixed(2)}× Earth</span></div>
          </figure>
        </div>
      </section>
      <details>
        <summary>See the physics and assumptions</summary>
        <p>The ball’s center follows <code>x = v cos(θ) t</code> and <code>y = h + v sin(θ) t − ½gt²</code>.
          The illustration draws these coordinates at the same scale in both views. Motion ends at the hoop plane, where the readout measures the ball’s height relative to the rim.</p>
        <p>Release height is {court.releaseHeight.toFixed(2)} m, the modeled horizontal distance is {court.rimDistance.toFixed(2)} m,
          the angle is 50°, and the rim is {court.rimHeight.toFixed(2)} m high. The adapted shot solves for the speed that places the ball’s center at rim height on descent.
          This idealized model treats the ball as a point and omits air drag, spin, rim contact and scoring.</p>
        <p><a href="https://openstax.org/books/university-physics-volume-1/pages/4-3-projectile-motion">OpenStax · Projectile motion</a></p>
      </details>
    </>
  );
}
