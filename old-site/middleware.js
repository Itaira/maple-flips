import { createHash, timingSafeEqual } from "node:crypto";
import { next } from "@vercel/functions";

export const config = { matcher: "/((?!robots.txt).*)", runtime: "nodejs" };

const COOKIE = "maple_auth";
const THIRTY_DAYS = 30 * 24 * 3600;
const token = password => createHash("sha256").update(`maple-flips:${password}`).digest("hex");

function same(a, b) {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

function loginPage(wrong) {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>Maple Flips</title>
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#070707;color:#f5f5f3;font:15px/1.5 -apple-system,BlinkMacSystemFont,"Helvetica Neue",sans-serif;padding:16px;box-sizing:border-box}form{width:min(340px,100%)}h1{font-weight:400;font-size:40px;letter-spacing:-.03em;margin:0 0 20px}input,button{font:inherit;width:100%;box-sizing:border-box;border:0;border-radius:99px;padding:12px 18px}input{background:#1a1a1a;color:inherit;margin-bottom:8px}button{background:#f5f5f3;color:#0a0a0a;font-weight:500;cursor:pointer}p{color:#ff8a80;margin:0 0 12px}</style></head>
<body><form method="post" action="/login"><h1>Maple Flips</h1>${wrong ? "<p>That password isn't right.</p>" : ""}<input type="password" name="password" placeholder="Password" aria-label="Password" autocomplete="current-password" autofocus required><button>Open</button></form></body></html>`;
  return new Response(html, { status: 401, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}

// Runs before the CDN cache, so a cached page still needs the login.
export default async function middleware(request) {
  const password = process.env.SITE_PASSWORD;
  if (!password) return loginPage(false);
  const url = new URL(request.url);
  if (url.pathname === "/login" && request.method === "POST") {
    const supplied = new URLSearchParams(await request.text()).get("password") || "";
    if (!same(token(supplied), token(password))) return loginPage(true);
    return new Response(null, {
      status: 303,
      headers: {
        Location: "/",
        "Cache-Control": "no-store",
        "Set-Cookie": `${COOKIE}=${token(password)}; Path=/; Max-Age=${THIRTY_DAYS}; HttpOnly; Secure; SameSite=Lax`,
      },
    });
  }
  const cookie = (request.headers.get("cookie") || "").split(/;\s*/).find(c => c.startsWith(`${COOKIE}=`));
  if (cookie && same(cookie.slice(COOKIE.length + 1), token(password))) return next();
  return loginPage(false);
}
