// The primary colour's shades as real colour strings, for code that can't use CSS variables (SVG charts, 3D,
// confetti). They come from public/brand.js — the one place the colours are set — which runs before the app.
type Brand = { brand: string; brandLip: string; brandSoft: string; brandInk: string; brandOn: string; brandD: string; brandDLip: string; brandDSoft: string; brandDInk: string; brandDOn: string; brandPair: string; page: string };
const FALLBACK: Brand = { brand: "#6c5cf5", brandLip: "#5448bf", brandSoft: "#eae8fe", brandInk: "#5f51d8", brandOn: "#ffffff", brandD: "#988df8", brandDLip: "#6153dd", brandDSoft: "#2d2861", brandDInk: "#9f95f9", brandDOn: "#1b192d", brandPair: "#e79923", page: "#f6f7fb" };
const FALLBACK_MIDDLE: Brand = { brand: "#e1a31c", brandLip: "#b07f16", brandSoft: "#fbf2df", brandInk: "#876211", brandOn: "#291d05", brandD: "#e6b445", brandDLip: "#cb9319", brandDSoft: "#4d3c25", brandDInk: "#ecc36b", brandDOn: "#29200c", brandPair: "#25c1e4", page: "#fff5d6" };
type W = { BRAND?: Partial<Brand>; BRAND_MIDDLE?: Partial<Brand> };
const w = (typeof window !== "undefined" ? (window as unknown as W) : {}) as W;
const BASE: Brand = { ...FALLBACK, ...(w.BRAND ?? {}) };
const MIDDLE: Brand = { ...FALLBACK_MIDDLE, ...(w.BRAND_MIDDLE ?? {}) };
const current = (): Brand => (typeof document !== "undefined" && document.documentElement.dataset.ui === "middle" ? MIDDLE : BASE);
/** The primary's shades for the look on screen, read at the moment of use (the Middle look has its own palette). */
export const BRAND = Object.fromEntries((Object.keys(FALLBACK) as (keyof Brand)[]).map((k) => [k, undefined])) as unknown as Brand;
(Object.keys(FALLBACK) as (keyof Brand)[]).forEach((k) => Object.defineProperty(BRAND, k, { get: () => current()[k], enumerable: true }));
