import Redis from "ioredis";
import geo from "geoip-country";
import { randomUUID, timingSafeEqual } from "node:crypto";

const key = "recipe:logins:v1";
const admins = new Map();
const db = process.env.RECIPE_AUDIT_URL && new Redis(process.env.RECIPE_AUDIT_URL, {
  lazyConnect: true, // Vite imports this module during builds without serving requests.
  maxRetriesPerRequest: 1, commandTimeout: 2000, connectTimeout: 1500,
  retryStrategy: n => Math.min(n * 500, 15000)
});
db?.on?.("error", () => console.warn("Login history storage unavailable"));
setInterval(() => {
  for (const [token, until] of admins) if (until <= Date.now()) admins.delete(token);
}, 60000).unref();

function matches(input, secret) {
  if (!secret || typeof input !== "string") return false;
  const a = Buffer.from(input), b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function adminLogin(password, code) {
  if (!matches(password, process.env.RECIPE_ADMIN_PASSWORD) ||
      !matches(code, process.env.RECIPE_ADMIN_CODE)) return null;
  const token = randomUUID();
  admins.set(token, Date.now() + 900000);
  return token;
}

export async function record(req, account, ok) {
  const ip = req.headers["cf-connecting-ip"] || req.headers["x-forwarded-for"]?.split(",")[0]?.trim() || req.socket.remoteAddress;
  let country = "Unknown";
  try { country = geo.lookup(ip)?.name || country; } catch { /* no usable address */ }
  const ua = req.headers["user-agent"] || "";
  const device = /ipad|tablet/i.test(ua) ? "Tablet" : /android|iphone|mobile/i.test(ua) ? "Mobile" : /windows|macintosh|x11/i.test(ua) ? "Desktop" : "Other";
  const row = { at: new Date().toISOString(), account, result: ok ? "Success" : "Failed", country, device };
  console.log(JSON.stringify({event:"recipe_login", ...row}));
  if (!db) return;
  try {
    const results = await db.multi().lpush(key, JSON.stringify(row)).ltrim(key, 0, 4999).exec();
    if (!results || results.some(([error]) => error)) throw Error();
  } catch { console.warn("Failed to save login history"); }
}

export async function auditRoute(req, route, reply, fail) {
  const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
  if (!(admins.get(token) > Date.now())) return fail(401, "Sign in again to view activity.");
  if (route === "/audit/logout" && req.method === "POST") {
    admins.delete(token);
    return reply({ok:true});
  }
  if (route !== "/audit" || req.method !== "GET") return fail(404, "Unknown route");
  try {
    const rows = await db.lrange(key, 0, 4999);
    return reply(rows.map(s => JSON.parse(s)));
  } catch { return fail(503, "History unavailable. Try refreshing shortly."); }
}
