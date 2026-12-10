// The glossy pedestal Rio stands on (home hero, sign-in page): a soft
// lavender disc with a lit rim and a violet side, casting a gentle shadow.
export function Pedestal({ width, top }: { width: number; top: number }) {
  return (
    <svg viewBox="0 0 200 64" width={width} className="absolute left-1/2 -translate-x-1/2" style={{ top }} aria-hidden="true">
      <defs>
        <linearGradient id="ped-top" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset="0.55" stopColor="#efeaff" /><stop offset="1" stopColor="#d9d0ff" /></linearGradient>
        <linearGradient id="ped-side" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#9d8dff" /><stop offset="1" stopColor="#6c5cf5" /></linearGradient>
        <radialGradient id="ped-shadow" cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#2e2482" stopOpacity="0.28" /><stop offset="1" stopColor="#2e2482" stopOpacity="0" /></radialGradient>
      </defs>
      <ellipse cx="100" cy="56" rx="96" ry="8" fill="url(#ped-shadow)" />
      <path d="M12 24 v12 a88 16 0 0 0 176 0 v-12z" fill="url(#ped-side)" />
      <ellipse cx="100" cy="24" rx="88" ry="16" fill="url(#ped-top)" />
      <ellipse cx="100" cy="24" rx="88" ry="16" fill="none" stroke="#ffffff" strokeWidth="2" opacity="0.9" />
      <ellipse cx="86" cy="20" rx="44" ry="5" fill="#ffffff" opacity="0.7" />
    </svg>
  );
}
