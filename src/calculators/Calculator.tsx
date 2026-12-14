import { useState, useEffect } from 'react';
import { calc, read, convert, units, fmt, schemes, type Mode } from './math';
function input(v: number) {
  return String(Number(v.toPrecision(8)));
}
function Figure({ data }: { data: ReturnType<typeof calc> }) {
  const { end, curve, caption, axis, level } = data;
  const [point, move] = useState(50);
  const coords = (i: number) => [82 + 3.62 * i, 159 - 116 * curve(i / 100)];
  const wave = caption === 'Relative pressure';
  const value = (i: number) =>
    fmt(level * (wave ? Number((2 * curve(i / 100) - 1).toFixed(10)) : curve(i / 100)));
  return (
    <div className="plot">
      <svg viewBox="0 0 492 215" role="img" aria-label={caption + ' by ' + axis}>
        <text x="74" y="48" textAnchor="end">
          {fmt(level)}
        </text>
        <text x="74" y="163" textAnchor="end">
          {wave ? -1 : 0}
        </text>
        <text x="12" y="23">
          {caption}
        </text>
        {[0, 25, 50, 75, 100].map((i) => (
          <g key={i}>
            <path d={'M' + coords(i)[0] + ' 43v116 M82 ' + (43 + 1.16 * i) + 'h362'} stroke="#ffffff39" />
          </g>
        ))}
        <path
          d={Array.from({ length: 101 }, (_, i) => (i ? 'L' : 'M') + coords(i).join(' ')).join(' ')}
          fill="none"
          stroke="#ffd581"
          strokeWidth="3"
        />
        {[0, 50, 100].map((i) => (
          <text textAnchor="middle" key={i} x={coords(i)[0]} y="180">
            {fmt((end * i) / 100)}
          </text>
        ))}
        <text textAnchor="middle" x="246" y="204">
          {axis}
        </text>
        <path d={'M' + coords(point)[0] + ' 43v116'} stroke="#fff" strokeDasharray="3 3" />
        <circle
          cx={coords(point)[0]}
          cy={coords(point)[1]}
          r="6"
          stroke="#fff"
          strokeWidth="2"
          fill="#bc4a27"
        />
      </svg>
      <label>
        Trace the curve{' '}
        <input
          type="range"
          min={0}
          max={100}
          value={point}
          onChange={(e) => move(+e.target.value)}
          aria-valuetext={fmt((end * point) / 100) + ' ' + axis + ' gives ' + value(point) + ' ' + caption}
        />
      </label>
      <p>
        {axis} <b>{fmt((end * point) / 100)}</b> → {caption} <b>{value(point)}</b>
      </p>
    </div>
  );
}
export default function Calculator({ slug }: { slug: Exclude<Mode, 'frequency'> }) {
  const [mode, change] = useState<Mode>(slug),
    [us, setUs] = useState(false),
    [ready, start] = useState(false);
  const [vals, edit] = useState(() => schemes[slug].presets[0].slice(1).map(String)),
    [message, tell] = useState(''),
    [saved, pin] = useState('');
  const { fields, presets } = schemes[mode],
    pair = read(mode, vals, us),
    data = pair && calc(mode, pair[0], pair[1]);
  function replace(next: Mode, imperial: boolean, v: number[]) {
    change(next);
    setUs(imperial);
    edit(v.map((x, i) => input(convert(x, schemes[next].fields[i][1], imperial))));
    tell('');
  }
  useEffect(() => {
    function restore() {
      const q = new URLSearchParams(location.hash.slice(1));
      const m = slug === 'wavelength' && q.get('solve') === 'frequency' ? 'frequency' : slug;
      const v = [q.get('a') || '', q.get('b') || ''],
        imperial = q.get('unit') === 'us';
      if (read(m, v, imperial) && v.every((x) => /^-?\d+(\.\d+)?$/.test(x) && x.length < 32)) {
        change(m);
        setUs(imperial);
        edit(v);
      }
    }
    restore();
    start(true);
    window.addEventListener('hashchange', restore);
    return () => window.removeEventListener('hashchange', restore);
  }, [slug]);
  const inputs = fields
    .map(([label, u], i) => label + ' ' + fmt(Number(vals[i])) + ' ' + units(u, us))
    .join(' · ');
  async function share() {
    const url =
      location.origin +
      location.pathname +
      '#' +
      new URLSearchParams({ solve: mode, a: input(+vals[0]), b: input(+vals[1]), unit: us ? 'us' : 'si' });
    try {
      await navigator.clipboard.writeText(url);
      tell('Result link copied.');
    } catch {
      tell(url);
    }
  }
  return (
    <section className="instrument" aria-label="Interactive calculation">
      <div className="controls">
        {slug === 'wavelength' && (
          <div className="choices">
            {(['wavelength', 'frequency'] as const).map((m) => (
              <button
                key={m}
                disabled={!ready}
                aria-pressed={m === mode}
                onClick={() => {
                  if (m === mode) return;
                  const reverse = pair && [pair[1] / pair[0], pair[1]];
                  if (reverse && read(m, reverse.map(String), false)) replace(m, false, reverse);
                  else {
                    replace(m, false, schemes[m].presets[0].slice(1) as number[]);
                    tell('Using the default example for this range.');
                  }
                }}
              >
                Find {m}
              </button>
            ))}
          </div>
        )}
        {slug !== 'wavelength' && (
          <div className="choices">
            {[false, true].map((v) => (
              <button
                key={String(v)}
                disabled={!ready || !pair}
                aria-pressed={us === v}
                onClick={() => pair && replace(mode, v, pair)}
              >
                {v
                  ? slug === 'free-fall'
                    ? 'Feet'
                    : '°F / feet'
                  : slug === 'free-fall'
                    ? 'Metres'
                    : '°C / metres'}
              </button>
            ))}
          </div>
        )}
        {fields.map(([label, u, min, max], i) => {
          const candidate = vals.map((v, k) =>
            i === k ? v : input(convert(Number(presets[0][k + 1]), fields[k][1], us)),
          );
          const bad = !read(mode, candidate, us);
          return (
            <label key={label}>
              {label} ({units(u, us)})
              <input
                disabled={!ready}
                type="number"
                step="any"
                value={vals[i]}
                aria-invalid={bad}
                onChange={(e) => {
                  edit(vals.map((v, k) => (k === i ? e.target.value : v)));
                  tell('');
                }}
              />
              {bad && (
                <span role="alert">
                  Enter {input(convert(min, u, us))} to {input(convert(max, u, us))}.
                </span>
              )}
            </label>
          );
        })}
        <div className="choices examples">
          {presets.map(([title, a, b]) => (
            <button
              key={title}
              disabled={!ready}
              onClick={() => replace(mode, us, slug === 'free-fall' ? [pair?.[0] ?? a, b] : [a, b])}
            >
              {title}
            </button>
          ))}
        </div>
        <button
          className="link"
          disabled={!ready}
          onClick={() => {
            replace(slug, false, schemes[slug].presets[0].slice(1) as number[]);
            pin('');
          }}
        >
          Reset calculator
        </button>
      </div>
      <div className="result">
        {data ? (
          <>
            <div aria-live="polite">
              <span>{data.main}</span>
              <strong>
                {fmt(data.value)} {data.unit}
              </strong>
              {data.details.map(([key, value]) => (
                <div key={key} className="row">
                  <span>{key}</span>
                  <b>{value}</b>
                </div>
              ))}
            </div>
            <Figure data={data} />
            <p>{data.work}</p>
            <div className="choices">
              <button disabled={!ready} onClick={share}>
                Copy result link
              </button>
              <button
                disabled={!ready}
                onClick={() => pin(inputs + ' → ' + fmt(data.value) + ' ' + data.unit)}
              >
                Pin for comparison
              </button>
              <button disabled={!ready} onClick={() => window.print()}>
                Print
              </button>
            </div>
          </>
        ) : (
          <p>Check the highlighted inputs to see a result.</p>
        )}
        <div role="status">{message}</div>
        {saved && (
          <aside>
            <b>Pinned</b> · {saved}{' '}
            <button className="link" onClick={() => pin('')}>
              Remove
            </button>
          </aside>
        )}
      </div>
    </section>
  );
}
