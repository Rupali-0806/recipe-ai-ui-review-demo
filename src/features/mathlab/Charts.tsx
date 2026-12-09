// Draws a MathLab problem's chart (bar, pictograph, pie, …) as plain SVG
// from the data printed in the question bank. Charts are read-only
// pictures; every value a student needs is also reachable through them.
import { ML } from "./palette";
import type { Chart } from "./types";

const INK = ML.ink;
const MUTED = "rgba(31,36,64,0.55)";
const GRID = "rgba(104,153,232,0.18)";
const SERIES = ML.series;

function niceTicks(max: number): number[] {
  const steps = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500];
  const step = steps.find((s) => max / s <= 6) ?? Math.ceil(max / 6);
  const top = Math.max(step, Math.ceil(max / step) * step);
  const ticks: number[] = [];
  for (let v = 0; v <= top + 1e-9; v += step) ticks.push(+v.toFixed(6));
  return ticks;
}

const fmt = (n: number) => (Number.isInteger(n) ? String(n) : String(+n.toFixed(2)));

/** Shared frame for the axis-based charts: y ticks, gridlines, axis titles. */
function Axes({ w, h, pad, ticks, yLabel, xLabel }: {
  w: number; h: number; pad: { l: number; r: number; t: number; b: number }; ticks: number[]; yLabel?: string; xLabel?: string;
}) {
  const top = ticks[ticks.length - 1];
  const y = (v: number) => pad.t + (h - pad.t - pad.b) * (1 - v / top);
  return (
    <g>
      {ticks.map((t) => (
        <g key={t}>
          <line x1={pad.l} x2={w - pad.r} y1={y(t)} y2={y(t)} stroke={GRID} />
          <text x={pad.l - 6} y={y(t) + 4} textAnchor="end" fontSize={11} fill={MUTED}>{fmt(t)}</text>
        </g>
      ))}
      <line x1={pad.l} x2={pad.l} y1={pad.t} y2={h - pad.b} stroke={MUTED} />
      <line x1={pad.l} x2={w - pad.r} y1={h - pad.b} y2={h - pad.b} stroke={MUTED} />
      {yLabel && (
        <text transform={`translate(12 ${(pad.t + h - pad.b) / 2}) rotate(-90)`} textAnchor="middle" fontSize={11} fill={MUTED}>{yLabel}</text>
      )}
      {xLabel && <text x={(pad.l + w - pad.r) / 2} y={h - 4} textAnchor="middle" fontSize={11} fill={MUTED}>{xLabel}</text>}
    </g>
  );
}

function Bars({ categories, series, xLabel, yLabel }: {
  categories: string[]; series: { name: string; values: number[] }[]; xLabel?: string; yLabel?: string;
}) {
  const w = 380, h = 230, pad = { l: 44, r: 12, t: 14, b: 48 };
  const ticks = niceTicks(Math.max(1, ...series.flatMap((s) => s.values)));
  const top = ticks[ticks.length - 1];
  const band = (w - pad.l - pad.r) / categories.length;
  const bw = Math.min(34, (band * 0.7) / series.length);
  const y = (v: number) => pad.t + (h - pad.t - pad.b) * (1 - v / top);
  return (
    <div>
      <svg viewBox={`0 0 ${w} ${h}`} className="ml-chart w-full h-auto" role="img"
        aria-label={`Bar graph: ${categories.map((c, i) => `${c} ${series.map((s) => s.values[i]).join(" and ")}`).join("; ")}`}>
        <Axes w={w} h={h} pad={pad} ticks={ticks} yLabel={yLabel} xLabel={xLabel} />
        {categories.map((c, i) => {
          const x0 = pad.l + band * i + (band - bw * series.length) / 2;
          return (
            <g key={c}>
              {series.map((s, k) => (
                <rect key={s.name} x={x0 + bw * k} y={y(s.values[i])} width={bw - 2} height={h - pad.b - y(s.values[i])}
                  rx={3} fill={SERIES[k % SERIES.length]} />
              ))}
              <text x={pad.l + band * (i + 0.5)} y={h - pad.b + 16} textAnchor="middle" fontSize={11} fill={INK}>{c}</text>
            </g>
          );
        })}
      </svg>
      {series.length > 1 && <Legend items={series.map((s, k) => ({ label: s.name, color: SERIES[k % SERIES.length] }))} />}
    </div>
  );
}

function Legend({ items }: { items: { label: string; color: string }[] }) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1 text-xs" style={{ color: INK }}>
      {items.map((it) => (
        <span key={it.label} className="inline-flex items-center gap-1.5">
          <span className="inline-block w-3 h-3 rounded-sm" style={{ background: it.color }} />{it.label}
        </span>
      ))}
    </div>
  );
}

function Pictograph({ categories, symbols, keyText }: { categories: string[]; symbols: number[]; keyText: string }) {
  const r = 9, gap = 24, w = 380, rowH = 30, lab = 78;
  const h = categories.length * rowH + 8;
  return (
    <div>
      <svg viewBox={`0 0 ${w} ${h}`} className="ml-chart w-full h-auto" role="img"
        aria-label={`Pictograph (${keyText}): ${categories.map((c, i) => `${c} ${symbols[i]} symbols`).join("; ")}`}>
        {categories.map((c, i) => {
          const cy = 18 + i * rowH;
          const full = Math.floor(symbols[i]);
          const half = symbols[i] - full >= 0.5;
          return (
            <g key={c}>
              <text x={0} y={cy + 4} fontSize={12} fill={INK}>{c}</text>
              {Array.from({ length: full }, (_, k) => <circle key={k} cx={lab + k * gap} cy={cy} r={r} fill={SERIES[0]} />)}
              {half && <path d={`M ${lab + full * gap} ${cy - r} A ${r} ${r} 0 0 0 ${lab + full * gap} ${cy + r} Z`} fill={SERIES[0]} />}
            </g>
          );
        })}
      </svg>
      <p className="text-xs mt-1" style={{ color: MUTED }}>Key: {keyText}</p>
    </div>
  );
}

function Histogram({ edges, values, xLabel, yLabel }: { edges: number[]; values: number[]; xLabel?: string; yLabel?: string }) {
  const w = 380, h = 230, pad = { l: 44, r: 12, t: 14, b: 44 };
  const ticks = niceTicks(Math.max(1, ...values));
  const top = ticks[ticks.length - 1];
  const bw = (w - pad.l - pad.r) / values.length;
  const y = (v: number) => pad.t + (h - pad.t - pad.b) * (1 - v / top);
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="ml-chart w-full h-auto" role="img"
      aria-label={`Histogram: ${values.map((v, i) => `${edges[i]} to ${edges[i + 1]}: ${v}`).join("; ")}`}>
      <Axes w={w} h={h} pad={pad} ticks={ticks} yLabel={yLabel} xLabel={xLabel} />
      {values.map((v, i) => (
        <rect key={i} x={pad.l + bw * i} y={y(v)} width={bw} height={h - pad.b - y(v)} fill={SERIES[0]} fillOpacity={0.8} stroke="#fff" />
      ))}
      {edges.map((e, i) => (
        <text key={i} x={pad.l + bw * i} y={h - pad.b + 15} textAnchor="middle" fontSize={11} fill={INK}>{fmt(e)}</text>
      ))}
    </svg>
  );
}

function LineGraph({ xs, ys, xLabel, yLabel }: { xs: (string | number)[]; ys: number[]; xLabel?: string; yLabel?: string }) {
  const w = 380, h = 230, pad = { l: 44, r: 16, t: 18, b: 44 };
  const ticks = niceTicks(Math.max(1, ...ys));
  const top = ticks[ticks.length - 1];
  const step = (w - pad.l - pad.r - 20) / Math.max(1, xs.length - 1);
  const px = (i: number) => pad.l + 10 + step * i;
  const py = (v: number) => pad.t + (h - pad.t - pad.b) * (1 - v / top);
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="ml-chart w-full h-auto" role="img"
      aria-label={`Line graph: ${xs.map((x, i) => `${x}: ${ys[i]}`).join("; ")}`}>
      <Axes w={w} h={h} pad={pad} ticks={ticks} yLabel={yLabel} xLabel={xLabel} />
      <polyline points={ys.map((v, i) => `${px(i)},${py(v)}`).join(" ")} fill="none" stroke={SERIES[0]} strokeWidth={2.5} />
      {ys.map((v, i) => (
        <g key={i}>
          <circle cx={px(i)} cy={py(v)} r={4.5} fill="#fff" stroke={SERIES[0]} strokeWidth={2.5} />
          <text x={px(i)} y={py(v) - 9} textAnchor="middle" fontSize={11} fontWeight={700} fill={INK}>{fmt(v)}</text>
          <text x={px(i)} y={h - pad.b + 15} textAnchor="middle" fontSize={11} fill={INK}>{xs[i]}</text>
        </g>
      ))}
    </svg>
  );
}

function Pie({ slices }: { slices: { label: string; value: number }[] }) {
  const total = slices.reduce((a, s) => a + s.value, 0) || 1;
  let a0 = -Math.PI / 2;
  const R = 70, c = 80;
  return (
    <div className="flex items-center gap-4 flex-wrap">
      <svg viewBox="0 0 160 160" className="ml-chart w-36 h-36 shrink-0" role="img" aria-label={`Pie chart: ${slices.map((s) => s.label).join("; ")}`}>
        {slices.map((s, i) => {
          const a1 = a0 + (s.value / total) * Math.PI * 2;
          const large = a1 - a0 > Math.PI ? 1 : 0;
          const d = slices.length === 1
            ? `M ${c} ${c - R} A ${R} ${R} 0 1 1 ${c - 0.01} ${c - R} Z`
            : `M ${c} ${c} L ${c + R * Math.cos(a0)} ${c + R * Math.sin(a0)} A ${R} ${R} 0 ${large} 1 ${c + R * Math.cos(a1)} ${c + R * Math.sin(a1)} Z`;
          a0 = a1;
          return <path key={i} d={d} fill={SERIES[i % SERIES.length]} stroke="#fff" strokeWidth={1.5} />;
        })}
      </svg>
      <Legend items={slices.map((s, i) => ({ label: s.label, color: SERIES[i % SERIES.length] }))} />
    </div>
  );
}

function Grid({ xMax, yMax, points, xLabel, yLabel }: {
  xMax: number; yMax: number; points: { x: number; y: number; label?: string }[]; xLabel?: string; yLabel?: string;
}) {
  // Square unit cells for small grids (a map); a scaled y-axis with labelled
  // steps when y runs much higher than x (e.g. cost in Rs up to 200).
  const cellX = Math.min(40, 340 / xMax);
  const yStep = yMax <= 12 ? 1 : [2, 5, 10, 20, 25, 50, 100].find((s) => yMax / s <= 10) ?? Math.ceil(yMax / 10);
  const cellY = yMax <= 12 ? cellX : 220 / yMax;
  const pad = { l: yMax >= 100 ? 34 : 26, b: xLabel ? 36 : 24, t: yLabel ? 22 : 12, r: 10 };
  const w = pad.l + cellX * xMax + pad.r, h = pad.t + cellY * yMax + pad.b;
  const px = (x: number) => pad.l + cellX * x, py = (y: number) => pad.t + cellY * (yMax - y);
  const ys: number[] = [];
  for (let v = 0; v <= yMax + 1e-9; v += yStep) ys.push(v);
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="ml-chart w-full h-auto" style={{ maxWidth: 420 }} role="img"
      aria-label={`Coordinate grid${points.length ? ": " + points.map((p) => `${p.label ?? "point"} at (${p.x}, ${p.y})`).join("; ") : ""}`}>
      {Array.from({ length: xMax + 1 }, (_, i) => (
        <g key={`x${i}`}>
          <line x1={px(i)} x2={px(i)} y1={py(0)} y2={py(yMax)} stroke={i === 0 ? MUTED : GRID} />
          <text x={px(i)} y={py(0) + 15} textAnchor="middle" fontSize={10} fill={MUTED}>{i}</text>
        </g>
      ))}
      {ys.map((j) => (
        <g key={`y${j}`}>
          <line x1={px(0)} x2={px(xMax)} y1={py(j)} y2={py(j)} stroke={j === 0 ? MUTED : GRID} />
          <text x={px(0) - 6} y={py(j) + 3.5} textAnchor="end" fontSize={10} fill={MUTED}>{j}</text>
        </g>
      ))}
      {points.map((p, i) => (
        <g key={i}>
          <circle cx={px(p.x)} cy={py(p.y)} r={4.5} fill={SERIES[0]} />
          {p.label && <text x={px(p.x) + 7} y={py(p.y) - 6} fontSize={11} fill={SERIES[0]} fontWeight={700}>{p.label}</text>}
        </g>
      ))}
      {xLabel && <text x={(px(0) + px(xMax)) / 2} y={h - 4} textAnchor="middle" fontSize={10} fill={MUTED}>{xLabel}</text>}
      {yLabel && <text x={pad.l - 6} y={pad.t - 10} fontSize={10} fill={MUTED}>{yLabel}</text>}
    </svg>
  );
}

function Table({ headers, rows }: { headers: string[]; rows: (string | number)[][] }) {
  return (
    <div className="overflow-x-auto">
      <table className="text-sm border-collapse min-w-[60%]" style={{ color: INK }}>
        <thead>
          <tr>{headers.map((h) => <th key={h} className="text-left font-bold px-3 py-1.5 border-b" style={{ borderColor: GRID }}>{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>{r.map((c, k) => <td key={k} className="px-3 py-1.5 border-b font-mono" style={{ borderColor: GRID }}>{c}</td>)}</tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ChartView({ chart }: { chart: Chart }) {
  switch (chart.kind) {
    case "bar":
      return <Bars categories={chart.categories} series={[{ name: "", values: chart.values }]} xLabel={chart.xLabel} yLabel={chart.yLabel} />;
    case "doubleBar":
      return <Bars categories={chart.categories} series={chart.series} xLabel={chart.xLabel} yLabel={chart.yLabel} />;
    case "pictograph":
      return <Pictograph categories={chart.categories} symbols={chart.symbols} keyText={chart.key} />;
    case "histogram":
      return <Histogram edges={chart.edges} values={chart.values} xLabel={chart.xLabel} yLabel={chart.yLabel} />;
    case "line":
      return <LineGraph xs={chart.xs} ys={chart.ys} xLabel={chart.xLabel} yLabel={chart.yLabel} />;
    case "pie":
      return <Pie slices={chart.slices} />;
    case "grid":
      return <Grid xMax={chart.xMax} yMax={chart.yMax} points={chart.points} xLabel={chart.xLabel} yLabel={chart.yLabel} />;
    case "table":
      return <Table headers={chart.headers} rows={chart.rows} />;
  }
}
