import { downloadCard } from './stamps';
import { board, hipHeight, scale, jumpPreparation, jumpRate } from './longJump';
import { useRef, useEffect, useState } from 'react';
import { apparatus, attempt, type Attempt } from './attempts';
import { earthGravity, scenes } from './scenes';
import { illustrate } from './illustrate';
import { shotPreparation } from './basketballAnimation';
import './practice.css';

export default function Practice({
  initial,
  gravity,
  onClose,
}: {
  initial: Attempt;
  gravity: number;
  onClose: () => void;
}) {
  const [id, choose] = useState(initial);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    const old = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = old;
    };
  }, []);
  return (
    <dialog ref={dialog} className="practice" aria-labelledby="practice-name" onClose={onClose}>
      <header>
        <span>Your turn　/　{(gravity / earthGravity).toFixed(2)}× Earth</span>
        <button autoFocus onClick={() => dialog.current?.close()}>
          Close
        </button>
      </header>
      <Round
        key={id}
        id={id}
        gravity={gravity}
        next={() => choose(id === 'coffee' ? 'shot' : id === 'shot' ? 'jump' : 'coffee')}
      />
    </dialog>
  );
}

function Round({ id, gravity, next }: { id: Attempt; gravity: number; next: () => void }) {
  const scene = scenes.find((s) => s.id === id)!;
  const setup = apparatus(id, gravity);
  const [value, setValue] = useState(setup.start);
  const [phase, setPhase] = useState<'ready' | 'moving' | 'finished'>('ready');
  const [tries, setTries] = useState(0);
  const [last, setLast] = useState<number>();
  const canvas = useRef<HTMLCanvasElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [id]);
  const jump = id === 'jump';
  const coffee = id === 'coffee';
  const result = attempt(id, gravity, value);
  const won = phase === 'finished' && result.success;
  useEffect(()=>{
    if(won) window.dispatchEvent(new CustomEvent('jump-stamp',{detail:{id,result:{g:gravity,value,tries}}}));
  },[won,id,gravity,value,tries]);
  const busy = phase === 'moving';
  const change = (n: number) => {
    if (busy) return;
    if (phase === 'finished') setLast(value);
    setPhase('ready');
    setValue(Number(Math.min(setup.max, Math.max(setup.min, n)).toFixed(setup.precision)));
  };
  useEffect(() => {
    const el = canvas.current!;
    const ctx = el.getContext('2d')!;
    const trial = attempt(id, gravity, value).trial;
    const stop = coffee
      ? trial.duration + 0.28
      : jump
        ? jumpPreparation + trial.duration + 0.6
        : shotPreparation + trial.duration + 0.46;
    const rate = coffee ? 0.3 : jump ? jumpRate : 1;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let frame: number | undefined;
    let time = phase === 'finished' ? stop : 0;
    let previous = 0;
    function paint() {
      ctx.setTransform(el.width / 480, 0, 0, el.height / 300, 0, 0);
      illustrate(ctx, scene, trial, time, Math.min(1, time));
      if (phase === 'ready' && last !== undefined) {
        ctx.save();
        ctx.lineWidth = 1.8;
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = '#ffdb8e';
        ctx.beginPath();
        if (coffee) {
          const center = 240 + (139 + 8.4 * last - 240) * 1.04;
          ctx.roundRect(center - 21, 219, 42, 48, 6);
        } else {
          const old = attempt(id, gravity, last).trial;
          for (let i = 0; i <= 48; i++) {
            const { x, y } = old.sample((old.duration * i) / 48);
            if (jump) ctx.lineTo(board + x * scale, hipHeight - y * scale);
            else ctx.lineTo(90 + x * 51, 268 - y * 51);
          }
        }
        ctx.stroke();
        ctx.restore();
      }
    }
    function tick(now: number) {
      if (document.hidden) {
        previous = 0;
        return;
      }
      if (previous) time += Math.min(0.1, (now - previous) / 1000) * rate;
      previous = now;
      if (time >= stop || motion.matches) {
        setPhase('finished');
        return;
      }
      paint();
      frame = requestAnimationFrame(tick);
    }
    function sync() {
      cancelAnimationFrame(frame!);
      previous = 0;
      if (!document.hidden && phase === 'moving') frame = requestAnimationFrame(tick);
    }
    paint();
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => {
      cancelAnimationFrame(frame!);
      document.removeEventListener('visibilitychange', sync);
    };
  }, [id, gravity, value, phase, scene, last]);
  function place(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!coffee || busy) return;
    const box = e.currentTarget.getBoundingClientRect();
    const x = (((e.clientX - box.left) / box.width) * 480 - 240) / 1.04 + 240;
    change((x - 139) / 8.4);
  }
  return (
    <div className="workbench">
      <div
        className={'stage stage-' + id}
        style={{ '--photo': `url(/gravity/${id}.webp)` } as React.CSSProperties}
      >
        <canvas
          ref={canvas}
          width={1200}
          height={750}
          role="img"
          aria-label={
            coffee
              ? 'Jo’s coffee cup and dispenser'
              : jump
                ? 'Sam jumping toward the Earth mark'
                : 'Sam facing the basket'
          }
          onPointerDown={(e) => {
            if (coffee) {
              e.currentTarget.setPointerCapture(e.pointerId);
              place(e);
            }
          }}
          onPointerMove={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId)) place(e);
          }}
        />
      </div>
      <section>
        <h2 ref={heading} tabIndex={-1} id="practice-name">
          {coffee ? 'Catch the coffee' : jump ? 'Land on the mark' : 'Take the shot'}
        </h2>
        <p>
          {coffee
            ? 'Drag the cup or adjust its position. Aim within 2.2 cm of center.'
            : jump
              ? 'Set Sam’s takeoff speed at 35°. Land within 3 cm of his Earth mark, 1.53 m away.'
              : 'Choose Sam’s speed at 50°. Cross the hoop plane within 5 cm of rim height on the way down.'}
        </p>
        <p className="conditions">
          {gravity.toFixed(2)} m/s²　·　
          {coffee ? '0.30× playback' : jump ? '0.62× playback' : '4 m from the basket'}
        </p>
        <label htmlFor="practice-value">
          {setup.label}
          <b>
            {value.toFixed(setup.precision)} {setup.unit}
          </b>
        </label>
        <div className="tune">
          <button disabled={busy} onClick={() => change(value - setup.step)} aria-label="Decrease setting">
            −
          </button>
          <input
            id="practice-value"
            type="range"
            disabled={busy}
            min={setup.min}
            max={setup.max}
            step={setup.step}
            value={value}
            aria-valuetext={value.toFixed(setup.precision) + ' ' + setup.unit}
            onChange={(e) => change(e.currentTarget.valueAsNumber)}
          />
          <button disabled={busy} onClick={() => change(value + setup.step)} aria-label="Increase setting">
            +
          </button>
        </div>
        <div className="attempts">
          <button
            className="go"
            aria-disabled={busy}
            onClick={() => {
              if (!busy) {
                setTries((t) => t + 1);
                setPhase('moving');
              }
            }}
          >
            {coffee ? 'Pour' : jump ? 'Jump' : 'Shoot'}
          </button>
          <button onClick={next}>
            {coffee ? 'Try basketball' : jump ? 'Try coffee' : 'Try long jump'} →
          </button>
        </div>
        <p role="status">
          {phase === 'finished'
            ? `Try ${tries} · ${result.message}`
            : busy
              ? 'Watch the arc…'
              : tries
                ? last === undefined
                  ? 'Ready for another try.'
                  : `Last try at ${last.toFixed(setup.precision)} ${setup.unit} · ${attempt(id, gravity, last).message}`
                : 'You can try as often as you like.'}
        </p>
        {won && <button className="card-download" onClick={()=>downloadCard(canvas.current!,id,{g:gravity,value,tries})}>Stamp earned · Download card</button>}
      </section>
    </div>
  );
}
