// Draws a MathLab problem's chart (bar, pictograph, pie, …) as plain SVG
// from the data printed in the question bank. Charts are read-only
// pictures; every value a student needs is also reachable through them.
//
// The look matches the lesson player's refined charts (tools/ct-lessons/refine.css): a firm axis, light grid,
// numbers in tabular figures, solid series colours with rounded bars and values on top, points with a white ring,
// and a legend of colour chips. Tables are cards with a tinted header and zebra rows.
import { ML_FIXED } from "./palette";
import type { Chart } from "./types";

const INK = ML_FIXED.ink;
const MUTED = ML_FIXED.muted;
const GRID = ML_FIXED.grid;
const AXIS = ML_FIXED.axis;
const SERIES = ML_FIXED.series;
const FONT = '"Lexend", "Plus Jakarta Sans", system-ui, sans-serif';
const NUM = { fontFamily: FONT, fontVariantNumeric: "tabular-nums" } as const;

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
          {t > 0 && <line x1={pad.l} x2={w - pad.r} y1={y(t)} y2={y(t)} stroke={GRID} />}
          <text x={pad.l - 8} y={y(t) + 4.5} textAnchor="end" fontSize={12.5} fontWeight={500} fill={MUTED} style={NUM}>{fmt(t)}</text>
        </g>
      ))}
      <path d={`M${pad.l} ${pad.t - 4}V${h - pad.b}H${w - pad.r + 4}`} fill="none" stroke={AXIS} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
      {yLabel && (
        <text transform={`translate(13 ${(pad.t + h - pad.b) / 2}) rotate(-90)`} textAnchor="middle" fontSize={12.5} fontWeight={700} fill={AXIS} style={NUM}>{yLabel}</text>
      )}
      {xLabel && <text x={(pad.l + w - pad.r) / 2} y={h - 6} textAnchor="middle" fontSize={12.5} fontWeight={700} fill={AXIS} style={NUM}>{xLabel}</text>}
    </g>
  );
}

function Bars({ categories, series, xLabel, yLabel }: {
  categories: string[]; series: { name: string; values: number[] }[]; xLabel?: string; yLabel?: string;
}) {
  const w = 400, h = 250, pad = { l: 50, r: 14, t: 22, b: xLabel ? 54 : 36 };
  const ticks = niceTicks(Math.max(1, ...series.flatMap((s) => s.values)));
  const top = ticks[ticks.length - 1];
  const band = (w - pad.l - pad.r) / categories.length;
  const bw = Math.min(40, (band * 0.72) / series.length);
  const y = (v: number) => pad.t + (h - pad.t - pad.b) * (1 - v / top);
  return (
    <div>
      {series.length > 1 && <Legend items={series.map((s, k) => ({ label: s.name, color: SERIES[k % SERIES.length] }))} />}
      <svg viewBox={`0 0 ${w} ${h}`} className="ml-chart w-full h-auto" role="img"
        aria-label={`Bar graph: ${categories.map((c, i) => `${c} ${series.map((s) => s.values[i]).join(" and ")}`).join("; ")}`}>
        <Axes w={w} h={h} pad={pad} ticks={ticks} yLabel={yLabel} xLabel={xLabel} />
        {categories.map((c, i) => {
          const x0 = pad.l + band * i + (band - bw * series.length) / 2;
          return (
            <g key={c}>
              {series.map((s, k) => {
                const v = s.values[i], yy = y(v);
                return (
                  <g key={s.name || k}>
                    <rect x={x0 + bw * k + 1.5} y={yy} width={bw - 3} height={Math.max(0, h - pad.b - yy)} rx={5} fill={SERIES[k % SERIES.length]} />
                    {v > 0 && <text x={x0 + bw * k + bw / 2} y={yy - 6} textAnchor="middle" fontSize={12} fontWeight={700} fill={INK} style={NUM}>{fmt(v)}</text>}
                  </g>
                );
              })}
              <text x={pad.l + band * (i + 0.5)} y={h - pad.b + 18} textAnchor="middle" fontSize={12.5} fontWeight={600} fill={INK} style={NUM}>{c}</text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

function Legend({ items }: { items: { label: string; color: string }[] }) {
  return (
    <div className="mb-1.5 flex flex-wrap gap-2 text-xs font-semibold" style={{ color: INK }}>
      {items.map((it) => (
        <span key={it.label} className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1" style={{ background: "#f6f4ff", boxShadow: "inset 0 0 0 1px #e9e5f7" }}>
          <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: it.color }} />{it.label}
        </span>
      ))}
    </div>
  );
}

function Pictograph({ categories, symbols, keyText }: { categories: string[]; symbols: number[]; keyText: string }) {
  const r = 10, gap = 26, w = 400, rowH = 34, lab = 92;
  const h = categories.length * rowH + 8;
  return (
    <div>
      <svg viewBox={`0 0 ${w} ${h}`} className="ml-chart w-full h-auto" role="img"
        aria-label={`Pictograph (${keyText}): ${categories.map((c, i) => `${c} ${symbols[i]} symbols`).join("; ")}`}>
        {categories.map((c, i) => {
          const cy = 20 + i * rowH;
          const full = Math.floor(symbols[i]);
          const half = symbols[i] - full >= 0.5;
          return (
            <g key={c}>
              {i % 2 === 1 && <rect x={0} y={cy - rowH / 2} width={w} height={rowH} fill="#fbfaff" />}
              <text x={4} y={cy + 4.5} fontSize={13} fontWeight={600} fill={INK} style={NUM}>{c}</text>
              {Array.from({ length: full }, (_, k) => <circle key={k} cx={lab + k * gap} cy={cy} r={r} fill={SERIES[0]} stroke="#fff" strokeWidth={2} />)}
              {half && <path d={`M ${lab + full * gap} ${cy - r} A ${r} ${r} 0 0 0 ${lab + full * gap} ${cy + r} Z`} fill={SERIES[0]} />}
            </g>
          );
        })}
      </svg>
      <p className="mt-1.5 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold" style={{ color: INK, background: "#f6f4ff" }}>
        <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: SERIES[0] }} />Key: {keyText}
      </p>
    </div>
  );
}

function Histogram({ edges, values, xLabel, yLabel }: { edges: number[]; values: number[]; xLabel?: string; yLabel?: string }) {
  const w = 400, h = 250, pad = { l: 50, r: 14, t: 22, b: xLabel ? 50 : 32 };
  const ticks = niceTicks(Math.max(1, ...values));
  const top = ticks[ticks.length - 1];
  const bw = (w - pad.l - pad.r) / values.length;
  const y = (v: number) => pad.t + (h - pad.t - pad.b) * (1 - v / top);
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="ml-chart w-full h-auto" role="img"
      aria-label={`Histogram: ${values.map((v, i) => `${edges[i]} to ${edges[i + 1]}: ${v}`).join("; ")}`}>
      <Axes w={w} h={h} pad={pad} ticks={ticks} yLabel={yLabel} xLabel={xLabel} />
      {values.map((v, i) => (
        <g key={i}>
          <rect x={pad.l + bw * i + 1} y={y(v)} width={bw - 2} height={Math.max(0, h - pad.b - y(v))} rx={3} fill={SERIES[0]} />
          {v > 0 && <text x={pad.l + bw * (i + 0.5)} y={y(v) - 6} textAnchor="middle" fontSize={12} fontWeight={700} fill={INK} style={NUM}>{fmt(v)}</text>}
        </g>
      ))}
      {edges.map((e, i) => (
        <text key={i} x={pad.l + bw * i} y={h - pad.b + 17} textAnchor="middle" fontSize={12.5} fontWeight={600} fill={INK} style={NUM}>{fmt(e)}</text>
      ))}
    </svg>
  );
}

function LineGraph({ xs, ys, xLabel, yLabel }: { xs: (string | number)[]; ys: number[]; xLabel?: string; yLabel?: string }) {
  const w = 400, h = 250, pad = { l: 50, r: 18, t: 26, b: xLabel ? 50 : 32 };
  const ticks = niceTicks(Math.max(1, ...ys));
  const top = ticks[ticks.length - 1];
  const step = (w - pad.l - pad.r - 24) / Math.max(1, xs.length - 1);
  const px = (i: number) => pad.l + 12 + step * i;
  const py = (v: number) => pad.t + (h - pad.t - pad.b) * (1 - v / top);
  const pts = ys.map((v, i) => `${px(i)},${py(v)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="ml-chart w-full h-auto" role="img"
      aria-label={`Line graph: ${xs.map((x, i) => `${x}: ${ys[i]}`).join("; ")}`}>
      <Axes w={w} h={h} pad={pad} ticks={ticks} yLabel={yLabel} xLabel={xLabel} />
      {/* a soft wash under the line */}
      <path d={`M${px(0)} ${h - pad.b} L${pts.replace(/ /g, " L")} L${px(ys.length - 1)} ${h - pad.b} Z`} fill={SERIES[0]} fillOpacity={0.08} style={{ filter: "none" }} />
      <polyline points={pts} fill="none" stroke={SERIES[0]} strokeWidth={3} />
      {ys.map((v, i) => (
        <g key={i}>
          <circle cx={px(i)} cy={py(v)} r={5.5} fill={SERIES[0]} stroke="#fff" strokeWidth={2.5} />
          <text x={px(i)} y={py(v) - 11} textAnchor="middle" fontSize={12} fontWeight={700} fill={INK} style={{ ...NUM, paintOrder: "stroke" }} stroke="#fff" strokeWidth={3}>{fmt(v)}</text>
          <text x={px(i)} y={h - pad.b + 17} textAnchor="middle" fontSize={12.5} fontWeight={600} fill={INK} style={NUM}>{xs[i]}</text>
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
    <div className="flex items-center gap-5 flex-wrap">
      <svg viewBox="0 0 160 160" className="ml-chart w-40 h-40 shrink-0" role="img" aria-label={`Pie chart: ${slices.map((s) => s.label).join("; ")}`}>
        {slices.map((s, i) => {
          const a1 = a0 + (s.value / total) * Math.PI * 2;
          const large = a1 - a0 > Math.PI ? 1 : 0;
          const d = slices.length === 1
            ? `M ${c} ${c - R} A ${R} ${R} 0 1 1 ${c - 0.01} ${c - R} Z`
            : `M ${c} ${c} L ${c + R * Math.cos(a0)} ${c + R * Math.sin(a0)} A ${R} ${R} 0 ${large} 1 ${c + R * Math.cos(a1)} ${c + R * Math.sin(a1)} Z`;
          a0 = a1;
          return <path key={i} d={d} fill={SERIES[i % SERIES.length]} stroke="#fff" strokeWidth={2.5} strokeLinejoin="round" />;
        })}
      </svg>
      <div className="flex flex-col gap-1.5">
        {slices.map((s, i) => (
          <span key={s.label} className="inline-flex items-center gap-2 text-sm font-semibold" style={{ color: INK }}>
            <span className="inline-block h-3 w-3 rounded-full" style={{ background: SERIES[i % SERIES.length] }} />{s.label}
          </span>
        ))}
      </div>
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
  const pad = { l: yMax >= 100 ? 40 : 32, b: xLabel ? 42 : 28, t: yLabel ? 28 : 14, r: 12 };
  const w = pad.l + cellX * xMax + pad.r, h = pad.t + cellY * yMax + pad.b;
  const px = (x: number) => pad.l + cellX * x, py = (y: number) => pad.t + cellY * (yMax - y);
  const ys: number[] = [];
  for (let v = 0; v <= yMax + 1e-9; v += yStep) ys.push(v);
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="ml-chart w-full h-auto" style={{ maxWidth: 440 }} role="img"
      aria-label={`Coordinate grid${points.length ? ": " + points.map((p) => `${p.label ?? "point"} at (${p.x}, ${p.y})`).join("; ") : ""}`}>
      {Array.from({ length: xMax + 1 }, (_, i) => (
        <g key={`x${i}`}>
          {i > 0 && <line x1={px(i)} x2={px(i)} y1={py(0)} y2={py(yMax)} stroke={GRID} />}
          <text x={px(i)} y={py(0) + 17} textAnchor="middle" fontSize={12} fontWeight={500} fill={MUTED} style={NUM}>{i}</text>
        </g>
      ))}
      {ys.map((j) => (
        <g key={`y${j}`}>
          {j > 0 && <line x1={px(0)} x2={px(xMax)} y1={py(j)} y2={py(j)} stroke={GRID} />}
          <text x={px(0) - 7} y={py(j) + 4} textAnchor="end" fontSize={12} fontWeight={500} fill={MUTED} style={NUM}>{j}</text>
        </g>
      ))}
      <path d={`M${px(0)} ${py(yMax) - 4}V${py(0)}H${px(xMax) + 4}`} fill="none" stroke={AXIS} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
      {points.map((p, i) => (
        <g key={i}>
          <circle cx={px(p.x)} cy={py(p.y)} r={6} fill={SERIES[0]} stroke="#fff" strokeWidth={2.5} />
          {p.label && <text x={px(p.x) + 9} y={py(p.y) - 8} fontSize={12.5} fill={SERIES[0]} fontWeight={700} stroke="#fff" strokeWidth={3} style={{ ...NUM, paintOrder: "stroke" }}>{p.label}</text>}
        </g>
      ))}
      {xLabel && <text x={(px(0) + px(xMax)) / 2} y={h - 6} textAnchor="middle" fontSize={12.5} fontWeight={700} fill={AXIS} style={NUM}>{xLabel}</text>}
      {yLabel && <text x={pad.l - 8} y={pad.t - 12} fontSize={12.5} fontWeight={700} fill={AXIS} style={NUM}>{yLabel}</text>}
    </svg>
  );
}

function Table({ headers, rows }: { headers: string[]; rows: (string | number)[][] }) {
  return (
    <div className="overflow-x-auto">
      <table className="min-w-[60%] border-separate border-spacing-0 overflow-hidden rounded-2xl bg-white text-sm"
        style={{ color: INK, boxShadow: "0 0 0 1.5px #e4e0f5, 0 12px 26px -22px rgba(31,28,74,0.4)", fontVariantNumeric: "tabular-nums" }}>
        <thead>
          <tr>{headers.map((h, k) => (
            <th key={h} className={`px-4 py-2.5 font-bold ${k === 0 ? "text-left" : "text-center"}`} style={{ background: "#f4f2ff", color: "#4a3fc4", borderBottom: "1.5px solid #e4e0f5" }}>{h}</th>
          ))}</tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} style={{ background: i % 2 ? "#fbfaff" : "#fff" }}>
              {r.map((c, k) => (
                <td key={k} className={`px-4 py-2 ${k === 0 ? "text-left font-semibold" : "text-center"}`}
                  style={{ borderBottom: i < rows.length - 1 ? "1px solid #efecf8" : 0 }}>{c}</td>
              ))}
            </tr>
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
