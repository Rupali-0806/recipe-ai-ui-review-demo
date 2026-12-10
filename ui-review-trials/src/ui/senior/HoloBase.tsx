// Rio's stand in the senior look: a holographic disc — glowing rings in
// perspective with a slowly turning dashed orbit — instead of the junior
// look's glossy pedestal. Pure SVG, sized to sit under Rio's feet.
export function HoloBase({ width = 200, top = 0 }: { width?: number; top?: number }) {
  const h = width * 0.34;
  return (
    <svg aria-hidden="true" viewBox="0 0 200 68" width={width} height={h} className="pointer-events-none absolute left-1/2 -translate-x-1/2" style={{ top }}>
      <defs>
        <radialGradient id="s-holo-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#8f88ff" stopOpacity="0.55" />
          <stop offset="0.6" stopColor="#5850ec" stopOpacity="0.18" />
          <stop offset="1" stopColor="#5850ec" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="s-holo-ring" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#8ff0dc" stopOpacity="0.2" />
          <stop offset="0.5" stopColor="#b4aeff" stopOpacity="0.95" />
          <stop offset="1" stopColor="#8ff0dc" stopOpacity="0.2" />
        </linearGradient>
      </defs>
      <ellipse cx="100" cy="34" rx="98" ry="32" fill="url(#s-holo-glow)" />
      <ellipse cx="100" cy="34" rx="78" ry="22" fill="none" stroke="url(#s-holo-ring)" strokeWidth="2" />
      <ellipse cx="100" cy="34" rx="58" ry="15" fill="rgb(143 136 255 / 0.12)" stroke="rgb(180 174 255 / 0.55)" strokeWidth="1" />
      <ellipse className="s-orbit" cx="100" cy="34" rx="90" ry="27" fill="none" stroke="rgb(143 240 220 / 0.55)" strokeWidth="1" strokeDasharray="2 7" />
      <circle cx="22" cy="40" r="2" fill="#8ff0dc" /><circle cx="176" cy="26" r="1.6" fill="#b4aeff" />
    </svg>
  );
}
