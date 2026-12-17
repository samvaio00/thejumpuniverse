import { useEffect, useRef, useState } from 'react';
import { checkpoint, paceSplits, tempo, duration, neat } from './time';
const prefix = 'jump:daily-tools:';
function usePreference(key: string, defaults: string[], check: (v: string[]) => boolean) {
  const [v, set] = useState(defaults),
    [message, tell] = useState(''),
    [ready, start] = useState(false);
  useEffect(() => {
    try {
      const fields = JSON.parse(localStorage.getItem(prefix + key) || 'null');
      if (
        Array.isArray(fields) &&
        fields.length === defaults.length &&
        fields.every((x) => typeof x === 'string' && x.length <= 30) &&
        check(fields)
      ) {
        set(fields);
        tell('Your saved settings are loaded.');
      }
    } catch {}
    start(true);
  }, []);
  function update(fields: string[]) {
    set(fields);
    tell('');
  }
  function remember(remove = false) {
    try {
      if (remove) {
        localStorage.removeItem(prefix + key);
        set(defaults);
      } else localStorage.setItem(prefix + key, JSON.stringify(v));
      tell(remove ? 'Saved settings cleared.' : 'Saved on this device.');
    } catch {
      tell('This browser blocks local storage.');
    }
  }
  const buttons = (
    <div className="memory">
      <button disabled={!ready || !check(v)} onClick={() => remember()}>
        Save on device
      </button>{' '}
      <button disabled={!ready} onClick={() => remember(true)}>
        Clear saved settings
      </button>{' '}
      <span role="status">{message}</span>
    </div>
  );
  return { v, update, buttons };
}
function seconds(raw: string) {
  const m = raw.match(/^(?:(\d{1,3}):)?(\d{1,2}):([0-5]\d)$/);
  if (!m || (m[1] && +m[2] >= 60)) return NaN;
  return +(m[1] || 0) * 3600 + +m[2] * 60 + +m[3];
}
function plan([distance, time, unit, mode]: string[]) {
  const n = +distance,
    t = seconds(time),
    total = mode === 'pace' ? t * n : t;
  if (!(
    n >= 0.01 &&
    n <= 200 &&
    t >= 1 &&
    total >= 1 &&
    total <= 604800 &&
    ['km', 'mi'].includes(unit) &&
    ['pace', 'finish'].includes(mode)
  ))
    return null;
  return { n, total, split: total / n, km: n * (unit === 'mi' ? 1.609344 : 1) };
}
function Checkpoint({ distance, target, unit }: { distance: number; target: number; unit: string }) {
  const [mark, setMark] = useState('');
  const [clock, setClock] = useState('');
  const elapsed = seconds(clock);
  const result = checkpoint(distance, target, +mark, elapsed);
  const message = !mark && !clock ? '' :
    !(+mark > 0 && +mark < distance) ? 'Use a distance between the start and finish.' :
    !(elapsed > 0) ? 'Enter elapsed time like 10:30.' :
    elapsed >= target ? 'The goal time has passed. Choose a later finish time.' :
    !result || result.pace < 1 || result.pace > 604800 || result.budget < 1 || result.remaining < 0.001
      ? 'Choose an earlier checkpoint for a usable split.' : '';
  const gap = Math.round(Math.abs(result?.gap ?? 0));
  return (
    <details>
      <summary>What pace do I need from here?</summary>
      <p>Enter your watch reading. The checkpoint stays on this page. Save and copy keep the original plan.</p>
      <div className="controls">
        <label>Distance covered ({unit})
          <input type="number" min="0" max={distance} step="any" value={mark}
            onChange={e => setMark(e.target.value)} />
        </label>
        <label>Elapsed time (h:mm:ss or m:ss)
          <input value={clock} onChange={e => setClock(e.target.value)} />
        </label>
      </div>
      <div role="status" aria-atomic="true">
        {message || (result && <>
          <p>{gap ? duration(gap) + (result.gap > 0 ? ' behind' : ' ahead of') + ' the even split.' : 'On pace to the nearest second.'}</p>
          <svg viewBox="0 0 300 24" width="100%" aria-hidden="true">
            <path d="M8 12H292" stroke="#bcb6a8" strokeWidth="4" />
            <path d={`M8 12H${8 + 284 * (+mark / distance)}`} stroke="#12665f" strokeWidth="5" />
            <path d={`M${8 + 284 * (elapsed / target)} 2v20`} stroke="#98391d" strokeWidth="3" />
            <circle cx={8 + 284 * (+mark / distance)} cy="12" r="6" fill="#12665f" />
          </svg>
          <small>Dot = your position · Line = even pace at this time</small>
          <p><strong>{duration(result.pace)} / {unit}</strong> for the remaining {+result.remaining.toFixed(6)} {unit}.
            {' '}Time left {duration(result.budget)}. Times rounded to the nearest second.</p>
        </>)}
      </div>
      <button type="button" onClick={() => { setMark(''); setClock(''); }}>Clear checkpoint</button>
    </details>
  );
}
export function Pace() {
  const { v, update, buttons } = usePreference('pace', ['5', '25:00', 'km', 'finish'], (x) => !!plan(x));
  const [distance, time, unit, mode] = v,
    data = plan(v);
  const [expanded, show] = useState(false),
    [msg, tell] = useState('');
  const marks = data ? paceSplits(data.n, data.total) : [];
  function set(fields: string[]) {
    update(fields);
    tell('');
    show(false);
  }
  async function copy() {
    const text =
      distance +
      ' ' +
      unit +
      ' in ' +
      duration(data!.total) +
      '\n' +
      marks.map((r) => r.mark + ' ' + unit + ' · ' + duration(r.time)).join('\n');
    try {
      await navigator.clipboard.writeText(text);
      tell('Splits copied.');
    } catch {
      tell('Use Print to keep your plan.');
    }
  }
  return (
    <section className="lab">
      <div className="choices">
        {[
          ['5K', '5'],
          ['10K', '10'],
          ['Half marathon', '21.0975'],
          ['Marathon', '42.195'],
        ].map(([s, k]) => (
          <button
            key={k}
            onClick={() => set([k, data ? duration(data.total / data.km) : '05:00', 'km', 'pace'])}
          >
            {s}
          </button>
        ))}
      </div>
      <div className="compare">
        <div className="controls">
          <div className="choices">
            {['km', 'mi'].map((u) => (
              <button
                key={u}
                aria-pressed={unit === u}
                disabled={
                  !data ||
                  data.km / (u === 'km' ? 1 : 1.609344) > 200 ||
                  data.km / (u === 'km' ? 1 : 1.609344) < 0.01
                }
                onClick={() => {
                  if (unit === u) return;
                  const n = data ? data.km / (u === 'km' ? 1 : 1.609344) : +distance;
                  set([String(+n.toFixed(6)), data ? duration(data.total) : time, u, 'finish']);
                }}
              >
                {u === 'km' ? 'Kilometres' : 'Miles'}
              </button>
            ))}
          </div>
          <label>
            Distance ({unit})
            <input
              type="number"
              min=".01"
              max="200"
              step="any"
              value={distance}
              onChange={(e) => set([e.target.value, time, unit, mode])}
            />
          </label>
          <div className="choices">
            {['finish', 'pace'].map((m) => (
              <button
                key={m}
                aria-pressed={mode === m}
                onClick={() => {
                  if (m !== mode)
                    set([
                      distance,
                      data ? duration(m === 'finish' ? data.total : data.split) : time,
                      unit,
                      m,
                    ]);
                }}
              >
                {m === 'finish' ? 'Set finish time' : 'Set pace'}
              </button>
            ))}
          </div>
          <label>
            {mode === 'pace' ? 'Time per ' + unit : 'Finish time'} (h:mm:ss or m:ss)
            <input value={time} onChange={(e) => set([distance, e.target.value, unit, mode])} />
          </label>
          {buttons}
        </div>
        <div>
          {!data ? (
            <p role="alert">
              Enter 0.01–200 {unit} and a time like 5:30 or 1:45:00. Total time must be between one second and
              seven days.
            </p>
          ) : (
            <>
              <div className="route">
                <p>Even pace · {neat((data.km * 3600) / data.total)} km/h</p>
                <h2>
                  {duration(data.split)} / {unit}
                </h2>
                <p>
                  Finish in <b>{duration(data.total)}</b> ·{' '}
                  {duration((data.total / data.km) * (unit === 'km' ? 1.609344 : 1))} per{' '}
                  {unit === 'km' ? 'mile' : 'km'}
                </p>
                <svg viewBox="0 0 480 78" aria-hidden="true">
                  <path
                    d="M0 78L0 46 51 27 116 52 193 4 276 52 331 25 390 46 421 30 480 44V78Z"
                    fill="#4c8976"
                  />
                  <path d="M0 78L0 67Q70 32 190 63T480 53V78" fill="#8db995" />
                  <path d="M12 68H462" stroke="#ffdc93" strokeWidth="4" />
                  {marks
                    .filter((_, i) => i % Math.ceil(marks.length / 16) === 0)
                    .map((a) => (
                      <circle key={a.mark} cx={12 + (450 * a.mark) / data.n} cy={68} r={5} fill="white" />
                    ))}
                  <path d="M462 68V17h-34l6 9-6 9h34" fill="#ef7336" stroke="#fff7d8" strokeWidth="2" />
                </svg>
              </div>
              <Checkpoint key={unit} unit={unit} distance={data.n} target={data.total} />
              <table>
                <caption>Cumulative split times</caption>
                <thead>
                  <tr>
                    <th>Distance</th>
                    <th>Elapsed</th>
                    <th>Split</th>
                  </tr>
                </thead>
                <tbody>
                  {marks.map(({ time, mark }, j) =>
                    !expanded && j >= 5 && j < marks.length - 1 ? null : (
                      <tr key={j}>
                        <td>
                          {mark} {unit}
                        </td>
                        <td>{duration(time)}</td>
                        <td>{duration(time - (marks[j - 1]?.time ?? 0))}</td>
                      </tr>
                    ),
                  )}
                </tbody>
              </table>
              {marks.length > 6 && (
                <button onClick={() => show(!expanded)}>
                  {expanded ? 'Show fewer' : 'All ' + marks.length + ' splits'}
                </button>
              )}{' '}
              <button onClick={copy}>Copy all splits</button>{' '}
              <button
                onClick={() => {
                  show(true);
                  requestAnimationFrame(() => window.print());
                }}
              >
                Print
              </button>
              <span role="status">{msg}</span>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
export function Metronome() {
  const { v, update, buttons } = usePreference(
    'beat',
    ['120', '4'],
    ([a, b]) => +a >= 30 && +a <= 240 && Number.isInteger(+a) && ['2', '3', '4', '6'].includes(b),
  );
  const [speed, beats] = v,
    bpm = +speed,
    count = +beats;
  const [on, run] = useState(false),
    [muted, mute] = useState(false),
    [index, light] = useState(-1),
    [tip, say] = useState('');
  const ctx = useRef<AudioContext | null>(null),
    taps = useRef<number[]>([]);
  const valid = bpm >= 30 && bpm <= 240 && Number.isInteger(bpm);
  function tap() {
    const now = performance.now();
    if (now - (taps.current.at(-1) ?? 0) > 2200) taps.current = [];
    taps.current = [...taps.current.slice(-7), now];
    const t = tempo(taps.current);
    if (!t) say('Tap again to measure.');
    else if (t < 30 || t > 240) say('Tap between 30 and 240 BPM.');
    else {
      update([String(t), beats]);
      say('Measured ' + t + ' BPM.');
    }
  }
  async function start() {
    if (on) {
      run(false);
      return;
    }
    try {
      if (!muted) {
        ctx.current ??= new AudioContext();
        await ctx.current.resume();
        if (ctx.current.state !== 'running') throw Error();
      }
    } catch {
      mute(true);
      say('Audio unavailable. Visual beat only.');
    }
    run(true);
  }
  useEffect(() => {
    const stop = () => {
      if (document.hidden) run(false);
    };
    document.addEventListener('visibilitychange', stop);
    return () => {
      document.removeEventListener('visibilitychange', stop);
      void ctx.current?.close();
    };
  }, []);
  useEffect(() => {
    light(-1);
    if (!valid || !on) return;
    const audio = ctx.current;
    const clock = () => (!muted && audio ? audio.currentTime : performance.now() / 1000);
    const zero = clock() + 0.05,
      period = 60 / bpm;
    let next = 0;
    const sounds: OscillatorNode[] = [];
    function schedule() {
      const now = clock();
      const current = Math.floor((now - zero) / period);
      if (current >= 0) light(current % count);
      if (next < current) next = current;
      while (zero + next * period < now + 0.1) {
        const at = zero + next * period;
        if (!muted && audio && audio.state === 'running' && at >= now) {
          const tone = audio.createOscillator(),
            gain = audio.createGain();
          tone.frequency.value = next % count === 0 ? 1100 : 720;
          gain.gain.setValueAtTime(0.001, at);
          gain.gain.linearRampToValueAtTime(0.16, at + 0.003);
          gain.gain.exponentialRampToValueAtTime(0.001, at + 0.042);
          tone.connect(gain).connect(audio.destination);
          tone.start(at);
          tone.stop(at + 0.045);
          sounds.push(tone);
          tone.onended = () => {
            tone.disconnect();
            gain.disconnect();
            const k = sounds.indexOf(tone);
            if (k >= 0) sounds.splice(k, 1);
          };
        }
        next++;
      }
    }
    schedule();
    const id = setInterval(schedule, 20);
    return () => {
      clearInterval(id);
      sounds.forEach((s) => s.stop());
    };
  }, [bpm, count, on, muted, valid]);
  function change(raw: string) {
    if (+raw < 30 || +raw > 240 || !Number.isInteger(+raw)) run(false);
    update([raw, beats]);
    say('');
  }
  return (
    <section className="lab">
      <div className="compare">
        <div className="route">
          <p>
            Beat {index < 0 ? '–' : index + 1} of {count}
          </p>
          <h2>{valid ? speed : '—'} BPM</h2>
          <div className="dots" aria-hidden="true">
            {Array.from({ length: count }, (_, j) => (
              <span key={j} className={index === j ? 'hit' : ''}>
                {j + 1}
              </span>
            ))}
          </div>
          <p>{valid ? neat(60000 / bpm) + ' ms per beat · ' + neat(bpm / 60) + ' Hz' : ''}</p>
          <button disabled={!valid} onClick={start}>
            {on ? 'Stop' : 'Start'}
          </button>{' '}
          <button onClick={tap}>Tap tempo</button>
          <p role="status">{tip || 'Tap along to a song. Beat one gets the high click.'}</p>
        </div>
        <div className="controls">
          <label>
            Beats per minute
            <input type="number" min="30" max="240" value={speed} onChange={(e) => change(e.target.value)} />
          </label>
          <input
            type="range"
            min="30"
            max="240"
            aria-label="Adjust tempo"
            value={bpm || 30}
            onChange={(e) => change(e.target.value)}
          />
          {!valid && <p role="alert">Choose a whole number from 30 to 240.</p>}
          <p>Beats per bar</p>
          <div className="choices">
            {[2, 3, 4, 6].map((n) => (
              <button key={n} aria-pressed={n === count} onClick={() => update([speed, String(n)])}>
                {n}
              </button>
            ))}
          </div>
          <label>
            <input
              type="checkbox"
              checked={muted}
              onChange={() => {
                run(false);
                mute(!muted);
              }}
            />{' '}
            Visual beat only
          </label>
          {buttons}
        </div>
      </div>
    </section>
  );
}
