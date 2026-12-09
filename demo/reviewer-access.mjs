import { createHash, createHmac, timingSafeEqual } from "node:crypto";

const loginPath = "/review-access";
const cookieMaxAge = 12 * 60 * 60;
const digest = (value) => createHash("sha256").update(value).digest();

function sendPage(res, status, retry = false) {
  res.writeHead(status, {
    "Content-Type": "text/html; charset=utf-8",
    "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
  });
  res.end(`<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Reviewer access · Recipe AI</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 1rem; background: #f4f2ff; color: #222443; font: 1rem/1.5 system-ui, sans-serif; }
  main { width: min(100%, 25rem); padding: 2rem; background: #fff; border: 1px solid #ded9f3; border-radius: 1.25rem; }
  h1 { margin: 0 0 1.25rem; line-height: 1.2; font-size: 1.6rem; }
  label { display: block; margin-bottom: .35rem; font-weight: 600; }
  input, button { width: 100%; padding: .72rem; border-radius: .55rem; font: inherit; }
  input { border: 1px solid #74799b; }
  button { margin-top: 1rem; border: 0; background: #4d48aa; color: white; cursor: pointer; font-weight: 650; }
  [role="alert"] { color: #9d1731; }
</style>
<main>
  <h1>Recipe AI reviewer access</h1>
  ${retry ? '<p role="alert">That password didn’t match. Try again.</p>' : ''}
  <form method="post" action="${loginPath}">
    <label for="password">Reviewer password</label>
    <input id="password" name="password" type="password" autocomplete="current-password" required>
    <button type="submit">Open demo</button>
  </form>
</main>
</html>`);
}

export function createReviewerAccess({ passwordHash, secure = false }) {
  if (!/^[\da-f]{64}$/i.test(passwordHash)) throw new Error("Set DEMO_REVIEW_PASSWORD_HASH to a SHA-256 hex digest.");
  const expected = Buffer.from(passwordHash, "hex");
  const cookieName = secure ? "__Host-recipe_review" : "recipe_review";
  const cookieToken = (expires) => createHmac("sha256", expected)
    .update(`recipe-ai-reviewer:${expires}`).digest("base64url");

  return async function reviewerAccess(req, res, next) {
    const { pathname } = new URL(req.url, "http://localhost");
    res.setHeader("Cache-Control", "private, no-store");
    if (pathname === loginPath && req.method === "GET") return sendPage(res, 200);
    if (pathname === loginPath && req.method === "POST") {
      if (req.headers["content-type"]?.split(";")[0] !== "application/x-www-form-urlencoded") {
        return res.writeHead(415).end();
      }
      let body = "";
      for await (const chunk of req.iterator({ destroyOnReturn: false })) {
        body += chunk;
        if (body.length > 4096) return res.writeHead(413).end();
      }
      const password = new URLSearchParams(body).get("password") ?? "";
      if (!timingSafeEqual(digest(password), expected)) return sendPage(res, 401, true);

      const expires = Math.floor(Date.now() / 1000) + cookieMaxAge;
      const value = `${expires}.${cookieToken(expires)}`;
      res.writeHead(303, {
        Location: "/",
        "Set-Cookie": `${cookieName}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${cookieMaxAge}${secure ? "; Secure" : ""}`,
      });
      return res.end();
    }

    const cookie = (req.headers.cookie ?? "").split(";").map((part) => part.trim())
      .find((part) => part.startsWith(`${cookieName}=`));
    const match = /^(\d{10})\.([\w-]{43})$/.exec(cookie?.slice(cookieName.length + 1) ?? "");
    if (match && Number(match[1]) > Date.now() / 1000 &&
        timingSafeEqual(Buffer.from(match[2]), Buffer.from(cookieToken(match[1])))) {
      return next();
    }

    if (pathname === "/api" || pathname.startsWith("/api/")) {
      res.writeHead(401, { "Content-Type": "application/json; charset=utf-8" });
      return res.end(JSON.stringify({ detail: "Reviewer access required." }));
    }
    return res.writeHead(303, { Location: loginPath }).end();
  };
}
