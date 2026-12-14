import { useEffect, useState, useRef } from 'react';
import { examples, clocks, neat, interval, signed } from './time';

function Face({ angle, label, x }: { angle: number; label: string; x: number }) {
  return (
    <g transform={'translate(' + x + ' 117)'}>
      <circle r="67" fill="#071e25" stroke="#a4c6b8" strokeWidth="2" />
      <circle r="60" fill="url(#porcelain)" />
      {Array.from({ length: 60 }, (_, j) => (
        <path
          key={j}
          d={j % 5 ? 'M0 -55v3' : 'M0 -55v9'}
          stroke="#133d3c"
          strokeWidth={j % 5 ? 1 : 3}
          transform={'rotate(' + 6 * j + ')'}
        />
      ))}
      <path
        d="M-2 11L0 -45L3 11Z"
        fill={x < 300 ? '#12665f' : '#b43f17'}
        transform={'rotate(' + angle + ')'}
      />
      <circle r="5" fill="#153a3b" stroke="#eaa74e" strokeWidth="2" />
      <text y="94" fill="#fff4d5" fontSize="20" textAnchor="middle">
        {label}
      </text>
    </g>
  );
}
function Sky({ i, x, part, rate }: { i: number; x: number; part: number; rate: number }) {
  const motion = i < 2,
    orbit = i >= 4;
  const h = examples[i].max;
  const ship = i === 0;
  const rad = 60 + 39 * Math.sqrt(x / 40000);
  // A single illustrative orbit. Timing of each sweep is given separately from the clock interval.
  const theta = 2 * Math.PI * part;
  const top = 191 - 151 * Math.sqrt(x / h);
  return (
    <svg
      viewBox="0 0 660 264"
      role="img"
      aria-label={'Two clock hands compare elapsed time for the reference and ' + examples[i].actor}
    >
      <defs>
        {[
          ['sky', '#0b2536', '#215568', motion ? '#ed9664' : '#78ab9d'],
          ['porcelain', '#fffbe6', '#fff4cb', '#cfb991'],
          ['shell', '#fff9e2', '#e4c9a6', '#7b6461'],
          ['globe', '#72dbce', '#237982', '#12324d'],
        ].map(([id, ...colors]) => (
          <linearGradient key={id} id={id} x2={id === 'globe' ? '.6' : '0'} y2="1">
            {colors.map((color, j) => (
              <stop key={j} offset={j / 2} stopColor={color} />
            ))}
          </linearGradient>
        ))}
        <clipPath id="planet">
          <circle cx="330" cy="119" r="51" />
        </clipPath>
      </defs>
      <rect width="660" height="264" rx="12" fill="url(#sky)" />
      {Array.from({ length: 73 }, (_, j) => (
        <circle
          key={j}
          cx={(j * 229) % 660}
          cy={(j * j) % 170}
          r={j % 6 === 0 ? 1.6 : 0.7}
          fill="#ffebbf"
          opacity=".7"
        />
      ))}
      {orbit ? (
        <g>
          <circle cx="330" cy="119" r={rad} fill="none" stroke="#e1c275" strokeDasharray="4 5" />
          <circle cx="330" cy="119" r="52" fill="url(#globe)" stroke="#bbf2e3" strokeWidth="3" />
          <g clipPath="url(#planet)" fill="#adcc90">
            <path d="M276 86L304 70L337 83L324 96L310 99L305 115L319 121L336 134L320 160L314 141L300 129Z M343 74L389 86L379 123L369 117L360 139L344 144L337 125L350 110L338 98L358 90Z" />
            <path d="M356 63Q378 157 280 157L349 187L399 149L387 80Z" fill="#0e293876" />
            <path
              d="M286 98q29 16 72 6m-62 24q25 8 55 2m-64-45q19 13 30 9"
              fill="none"
              stroke="#fff9e1aa"
              strokeWidth="3"
            />
          </g>
          <g
            transform={
              'translate(' +
              (330 + rad * Math.sin(theta)) +
              ' ' +
              (119 - rad * Math.cos(theta)) +
              ') rotate(' +
              part * 360 +
              ')'
            }
          >
            <rect x="-32" y="-7" width="64" height="14" rx="2" fill="#284375" stroke="#ffd67e" />
            {[-25, -19, -13, 13, 19, 25].map((v) => (
              <path key={v} d={'M' + v + ' -6v12'} stroke="#86a8d5" />
            ))}
            <rect x="-9" y="-11" width="18" height="22" fill="url(#shell)" rx="3" />
            <path d="M-7 12Q0 20 7 12Z" fill="#ffc460" />
          </g>
        </g>
      ) : (
        <>
          <circle cx="385" cy="115" r="36" fill="#ffcf7f" />
          <path
            d="M0 220L153 172L192 184L276 110L340 173L421 132L492 192L550 156L660 191V264H0"
            fill="#456368"
          />
          <path d="M231 149L276 110L311 145L280 130L269 136L265 128Z" fill="#ebe1bb" />
          <path d="M0 219L174 205L281 160L420 197L660 175V264H0" fill="#204647" />
          <path d="M0 221Q230 192 346 225T660 202V264H0" fill="#102f32" />
          {motion ? (
            <g>
              <path
                d={ship ? 'M199 92H461' : 'M182 177H478'}
                stroke="#ffe0aa"
                strokeDasharray={ship ? '4 5' : 'none'}
                strokeWidth={ship ? 1 : 5}
              />
              <g
                transform={
                  'translate(' +
                  (330 + (132 * (part - 0.5) * x) / (ship ? 100 : 600)) +
                  ' ' +
                  (ship ? 92 : 158) +
                  ') scale(' +
                  (ship ? rate : 1) +
                  ' 1)'
                }
              >
                {ship ? (
                  <>
                    <path d="M-54 -9L-93 0L-54 10Z" fill="#ffab48" />
                    <path d="M-58 -12L-73 -33L-18 -13V13L-73 33L-58 12Z" fill="#e56438" />
                    <path d="M-59 -13Q18 -29 70 0Q18 29 -59 13Z" fill="url(#shell)" />
                    <path d="M41 -12L70 0L41 12Z" fill="#db5628" />
                    <circle cx="13" r="11" fill="#165165" stroke="#eb9740" strokeWidth="3" />
                    <path d="M6 -4L14 -8" stroke="#fff" strokeWidth="2" />
                  </>
                ) : (
                  <>
                    <path d="M-70 -22H22Q59 -22 76 12H-70Z" fill="url(#shell)" />
                    <path d="M-70 5H71L76 12H-70Z" fill="#db5b32" />
                    {[-57, -34, -11, 12, 35].map((q) => (
                      <rect key={q} x={q} y="-15" width="15" height="12" fill="#143645" rx="3" />
                    ))}
                    <circle cx="-46" cy="14" r="6" fill="#0b2429" />
                    <circle cx="44" cy="14" r="6" fill="#0b2429" />
                  </>
                )}
              </g>
            </g>
          ) : (
            <g>
              {i === 2 ? (
                <>
                  <rect x="287" y={top} width="86" height={226 - top} fill="#ca754a" />
                  <rect x="346" y={top} width="27" height={226 - top} fill="#86413d" />
                  {Array.from({ length: Math.floor((208 - top) / 16) }, (_, j) => (
                    <path
                      key={j}
                      d={'M297 ' + (top + 14 + j * 16) + 'h44'}
                      stroke="#ffe29c"
                      strokeWidth="7"
                      strokeDasharray="8 5"
                    />
                  ))}
                </>
              ) : (
                <>
                  <path d={'M200 228L330 ' + top + 'L458 228Z'} fill="#39726a" />
                  <path d={'M330 ' + top + 'L458 228H307L343 ' + (top + 46) + 'Z'} fill="#194c49" />
                  <path
                    d={'M330 ' + top + 'l30 ' + (228 - top) * 0.236 + 'l-23 -8 -12 8 -7 -9 -18 7Z'}
                    fill="#fff2cc"
                  />
                </>
              )}
              <path d={'M310 ' + top + 'h40l-20 -18Z'} fill="#f07540" />
              <path
                d={'M330 ' + (top - 17) + 'v-18l22 ' + (6 + 3 * Math.sin(theta)) + ' -22 6'}
                fill="#ffd162"
                stroke="#ffc75b"
              />
              <path d="M245 225H413" stroke="#f7da91" strokeWidth="2" strokeDasharray="5 3" />
            </g>
          )}
        </>
      )}
      <Face x={102} angle={360 * part} label={motion ? 'Platform' : 'Ground'} />
      <Face x={558} angle={360 * part * rate} label={examples[i].actor} />
    </svg>
  );
}
export default function Observatory() {
  const [i, choose] = useState(0),
    [value, set] = useState('80'),
    [day, days] = useState('365'),
    [part, move] = useState(0.5),
    [playing, play] = useState(false),
    [msg, say] = useState('');
  const ref = useRef<HTMLDivElement>(null);
  const ex = examples[i],
    x = +value,
    d = +day;
  const valid = value.trim() !== '' && x >= ex.min && x <= ex.max && d >= 0.001 && d <= 36500;
  const data = valid ? clocks(i, x, d) : null;
  function load(id: number, v = String(examples[id].value), t = String(examples[id].days)) {
    choose(id);
    set(v);
    days(t);
    move(0.5);
    say('');
  }
  useEffect(() => {
    function restore() {
      const q = new URLSearchParams(location.hash.slice(1));
      const a = q.get('case'),
        b = q.get('value'),
        t = q.get('days');
      if (
        a &&
        b &&
        t &&
        [a, b, t].every((v) => /^\d+(\.\d+)?$/.test(v) && v.length < 22) &&
        Number.isInteger(+a) &&
        examples[+a]
      ) {
        try {
          clocks(+a, +b, +t);
          load(+a, b, t);
        } catch {}
      }
    }
    restore();
    window.addEventListener('hashchange', restore);
    const mq = matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => play(!mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => {
      window.removeEventListener('hashchange', restore);
      mq.removeEventListener('change', update);
    };
  }, []);
  useEffect(() => {
    if (!playing || !valid) return;
    let id = 0,
      last = 0,
      shown = false;
    const frame = (t: number) => {
      if (t - last >= 40) {
        const diff = last ? Math.min(100, t - last) : 0;
        last = t;
        move((v) => (v + diff / 12000) % 1);
      }
      id = requestAnimationFrame(frame);
    };
    function refresh() {
      cancelAnimationFrame(id);
      last = 0;
      if (shown && !document.hidden) id = requestAnimationFrame(frame);
    }
    const io = new IntersectionObserver(([entry]) => {
      shown = entry.isIntersecting;
      refresh();
    });
    io.observe(ref.current!);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      io.disconnect();
      cancelAnimationFrame(id);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [playing, valid]);
  async function share() {
    const url = location.origin + location.pathname + '#case=' + i + '&value=' + x + '&days=' + d;
    try {
      await navigator.clipboard.writeText(url);
      say('Link copied.');
    } catch {
      say(url);
    }
  }
  return (
    <div className="lab" ref={ref}>
      <div className="choices">
        {examples.map((e, j) => (
          <button key={e.name} aria-pressed={j === i} onClick={() => load(j)}>
            {e.name}
          </button>
        ))}
      </div>
      <div className="compare">
        <section>
          {data && (
            <>
              <Sky i={i} x={x} part={part} rate={data.rate} />
              <div className="transport">
                <button onClick={() => play(!playing)}>{playing ? 'Pause' : 'Play'}</button>
                <input
                  aria-label="Trace elapsed time"
                  type="range"
                  min="0"
                  max="1000"
                  value={Math.round(part * 1000)}
                  onChange={(e) => {
                    play(false);
                    move(+e.target.value / 1000);
                  }}
                />
                <button
                  onClick={() => {
                    move(0);
                    play(true);
                  }}
                >
                  Replay
                </button>
              </div>
              <div className="drift" aria-hidden="true">
                <span>Behind</span>
                <div>
                  <b style={{ left: 50 + Math.sign(data.delta) * part * 50 + '%' }} />
                </div>
                <span>Ahead</span>
              </div>
              <p className="fine">
                Gap scale · centre to edge = {interval(data.delta)}. One turn represents{' '}
                {interval(data.seconds)}. At this point the {ex.actor.toLowerCase()} clock is{' '}
                {data.delta * part === 0
                  ? 'in sync'
                  : interval(part * data.delta) + (data.delta > 0 ? ' ahead' : ' behind')}
                .{' '}
                {i === 0
                  ? 'The ship’s length changes to scale along its direction of travel.'
                  : 'The scene is illustrative. Tiny clock differences are visible in the numbers.'}
              </p>
            </>
          )}
        </section>
        <div className="controls">
          <p className="tag">
            {i < 2 ? 'Special relativity' : i < 4 ? 'General relativity' : 'Gravity and motion together'}
          </p>
          <label>
            {ex.label} ({ex.unit})
            <input
              type="number"
              min={ex.min}
              max={ex.max}
              step="any"
              value={value}
              onChange={(e) => {
                set(e.target.value);
                say('');
              }}
            />
          </label>
          <input
            aria-label={'Adjust ' + ex.label}
            type="range"
            min={ex.min}
            max={ex.max}
            step={ex.step}
            value={Math.min(ex.max, Math.max(ex.min, x || ex.min))}
            onChange={(e) => {
              set(e.target.value);
              say('');
            }}
          />
          <label>
            Reference time (days)
            <input
              type="number"
              step="any"
              min=".001"
              max="36500"
              value={day}
              onChange={(e) => {
                days(e.target.value);
                say('');
              }}
            />
          </label>
          {!valid && (
            <p role="alert">
              Enter {ex.min} to {ex.max} {ex.unit} and 0.001 to 36,500 days.
            </p>
          )}
        </div>
      </div>
      {data && (
        <section className="takeaway" aria-live="polite">
          <h2>
            After {interval(data.seconds)} ·{' '}
            {data.delta === 0 ? 'In sync' : interval(data.delta) + (data.delta > 0 ? ' ahead' : ' behind')}
          </h2>
          <p>
            {i === 0
              ? 'While the platform clock counts ' +
                interval(data.seconds) +
                ', the traveller experiences ' +
                interval(data.rate * data.seconds) +
                '. A 100 m ship measures ' +
                neat(100 * data.rate) +
                ' m along its path in the platform frame. On board it still measures 100 m.'
              : data.delta === 0
                ? 'Both clocks record the same elapsed time in this model.'
                : i === 1
                  ? 'The passenger and the person on the platform each feel time passing normally. Only a very precise clock could spot this difference.'
                  : i < 4
                    ? 'Put one clock downstairs and one higher up. The higher clock gains time because it sits higher in Earth’s gravitational field.'
                    : 'At ' +
                      neat(data.velocity / 1000) +
                      ' km/s, motion costs time and altitude buys it back. One orbit takes about ' +
                      interval(data.period) +
                      ' on the ground.'}
          </p>
          <div className="bill">
            <span>
              Motion <b>{signed(data.motion)}</b>
            </span>
            <span>
              Gravity <b>{signed(data.gravity)}</b>
            </span>
            <span>
              Net change <b>{signed(data.delta)}</b>
            </span>
          </div>
          <button onClick={share}>Copy result link</button>{' '}
          <button onClick={() => load(i)}>Reset example</button> <span role="status">{msg}</span>
        </section>
      )}
    </div>
  );
}
