import { createHash, timingSafeEqual } from "node:crypto";
import { next } from "@vercel/functions";

export const config = { matcher: "/((?!robots.txt).*)", runtime: "nodejs" };

// [MM_REF: the key's ref code from maplestory.market's Account page]
const MM_REF = "";
const COOKIE = "maple_auth";
const THIRTY_DAYS = 30 * 24 * 3600;
const token = password => createHash("sha256").update(`maple-flips:${password}`).digest("hex");

function same(a, b) {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

// Pixel leaf (the site's own, not Nexon's) and a 1.2 KB Pixelify Sans subset with only the letters of "Maple Flips".
const LEAF = `<svg viewBox="0 0 9 9" width="40" height="40" shape-rendering="crispEdges" aria-hidden="true"><path fill="#ff7a45" d="M4 0h1v1H4zM3 1h3v1H3zM1 2h1v1H1zM3 2h3v1H3zM7 2h1v1H7zM0 3h3v1H0zM4 3h1v1H4zM6 3h3v1H6zM1 4h7v1H1zM2 5h5v1H2zM3 6h3v1H3zM4 7h1v2H4z"/></svg>`;
const PIXEL_FONT = "d09GMgABAAAAAATAABQAAAAACgwAAARUAAEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGhYbIBwqP0hWQVJPP01WQVIzBmA/U1RBVFgAdC9EEQgKg0SCYDCCbAE2AiQDKAsWAAQgBYRMByAMBxs6CFGUTc4BKL464KksL24o0HrVgKZGVY7Fa1sdrP5rJKCtNs8/MQ7wb8t4HPyTtvR9rY50OtjMGs9BbhkqwCpcetISQkUVwvSuA8Q2x6j9fnvfkyQXRKNpMotf77mEirQGySOJkBhKIDrPMzd6f2NNiyWKyVAFS7IIwoV6uV+L5gt1M3G5U7GN/WdonGyRubgmbAvC4ORa/Q+QDtsDbkacSd/m5agUbWptVcQiJIamG7HSKJ1Sdg8xq6L6EhLx29cL7V1CE2+U9Pmjh8hDt5lYTcxC+/I5XAAEeADAIEQSIcBRoYQMO3dPEcMC/P8PAAhwdNARsMIXr7wtBRnbjwIIgAgYzCzpvABQDnREEAyyBjFA4HNheQECgMEFBhlrjUkiAJKI6MuxFgAI8AgonpGi24RCppe2a2BulkvY3MOjp+Z9qeQF9tPkJ8ALKsy6v3+A4GCqAAHofnmAVoI3d1cQCQEVAvM+nEUAkpRqmBUEjKTtTO4WgIz+IOzATDVay4PBAAEQCaoYZ/S+YlIQSys79vRRPInGHP+B+5w+7l1y0jGHHbTPnkKleR+jFI3J00S3s/tihARMwoD+5A4Ar+wJ/7/+vwKAAyAC0sBa2AUAFgAQwrSuR7Yib0uttd5Gw8MZ0jh50BmMkRaqjepdxbqYwxkXODk7KS5Ia4reAESyzJoDz2iWsZMJfY7hHNNMi294S082tTDu8ARhbHgy8i5JTs8Cy5D8jVVHeqxMLv/+V9zoRAb9V3/OpC1i3r6uof6tc+xNGwdypBdG2tJKFxHyDvrKpP7z38RX6cSNqnyLYmbixqo8Qz/mBYObPhFxb8zZN9V1J3aKQ1UBId8XQCAEKwdswKKnYaapNM8GQgZhuZDUDOonEzLV6QlFYXWhuBAmEv7Dm/qUJWgFuaymulpWTWXF1X8S068wqm3I+6xP+OK4Ra//P3sJphOKWS4FwRKC26Wa1KPcn6i6kEupoThsr4b2X+03V0DGK+l9qdpUvDqMQp/DXPcVibRv1aBB8M6YnbiXVUGFgg2VeG3BT0JgELuRSYgzkyymAiPkoszTkN6PRCmkHZzAqdoWFgBCzKl99a8ChjB8VyBAsOji/7ul399kDT4AvCwbswFetoWiByNm59Z9EMcAIPg+bPasDaN3DkK1lTO3PGWMpfI/JpzBEKcPBzlGjtfrt4tvrCi9hBa7ZYAAz14V2RRwERAgyt0CQ5YqEDDAO7B0STmIUZ5hwjidMk1E4LXWKxy7DEvdCQLyOboYlqQuOKg0PgOPxbFUzJs1b07FKQ5VcYjnoSQ8hq/iRJ/CtIgbVAIYh0vstM5m4aiM3NhZ+iSLxrRgxgwWn59kG5g2pJLNoAr4KYtnRpc+td6xPd3kGMWySfoMc6bN1vFF+w5g/rbFJTThKlPOyCcfZB88R08MM5ZK0apPRjF6gb6Cfg+RHeHZZCdEuXqDSjLqOYNUiv7ftSu8mn/P3gAAAA==";
const ICON = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 9 9' shape-rendering='crispEdges'%3E%3Crect width='9' height='9' fill='%2315101d'/%3E%3Cpath fill='%23ff7a45' d='M4 0h1v1H4zM3 1h3v1H3zM1 2h1v1H1zM3 2h3v1H3zM7 2h1v1H7zM0 3h3v1H0zM4 3h1v1H4zM6 3h3v1H6zM1 4h7v1H1zM2 5h5v1H2zM3 6h3v1H3zM4 7h1v2H4z'/%3E%3C/svg%3E";
const marketUrl = () => "https://maplestory.market/" + (MM_REF ? `?ref=${encodeURIComponent(MM_REF)}` : "");

function loginPage(wrong) {
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow"><meta name="color-scheme" content="dark"><meta name="theme-color" content="#15101d"><title>Maple Flips</title><link rel="icon" href="${ICON}">
<style>
@font-face{font-family:"Pixelify Sans";src:url(data:font/woff2;base64,${PIXEL_FONT}) format("woff2");font-weight:400 700;font-display:swap}
:root{--night:#15101d;--plate:#201829;--plate-2:#2b2136;--edge:#3a2d47;--edge-2:#5a4670;--text:#f6efe6;--muted:#b3a6bd;--maple:#ff7a45;--sky:#66d4e8;--down:#ff8fa8;
--step:polygon(4px 0,calc(100% - 4px) 0,calc(100% - 4px) 2px,calc(100% - 2px) 2px,calc(100% - 2px) 4px,100% 4px,100% calc(100% - 4px),calc(100% - 2px) calc(100% - 4px),calc(100% - 2px) calc(100% - 2px),calc(100% - 4px) calc(100% - 2px),calc(100% - 4px) 100%,4px 100%,4px calc(100% - 2px),2px calc(100% - 2px),2px calc(100% - 4px),0 calc(100% - 4px),0 4px,2px 4px,2px 2px,4px 2px)}
*{box-sizing:border-box}
body{margin:0;min-block-size:100vh;display:grid;place-items:center;gap:24px;padding:24px 16px;background:linear-gradient(180deg,rgb(255 122 69 / .08),transparent 420px),var(--night);color:var(--text);font:15px/1.5 ui-rounded,"SF Pro Rounded",system-ui,-apple-system,"Segoe UI",sans-serif;-webkit-font-smoothing:antialiased}
main{inline-size:min(380px,100%)}
.card{background:var(--edge);clip-path:var(--step);padding:2px}
form{background:var(--plate);clip-path:var(--step);padding:28px 26px 24px;display:flex;flex-direction:column;gap:14px}
.brand{display:flex;align-items:center;gap:12px;margin-block-end:4px}
h1{margin:0;font:500 32px/1 "Pixelify Sans",ui-monospace,monospace;letter-spacing:.01em}
label{font-size:13.5px;font-weight:600;color:var(--muted)}
.field{display:flex;flex-direction:column;gap:6px}
input[type=password]{font:inherit;color:inherit;inline-size:100%;min-block-size:44px;padding:0 14px;background:var(--night);border:2px solid var(--edge-2);clip-path:var(--step);outline:none}
input[type=password]:hover{border-color:#8a74a0}
input[type=password]:focus-visible{border-color:var(--sky)}
.remember{display:flex;align-items:center;gap:10px;min-block-size:32px;color:var(--text);font-weight:500;font-size:14px;cursor:pointer}
.remember input{inline-size:18px;block-size:18px;margin:0;accent-color:var(--maple);cursor:pointer}
.remember input:focus-visible{outline:2px solid var(--sky);outline-offset:3px}
button{font:inherit;font-weight:700;font-size:15px;min-block-size:46px;border:0;color:var(--night);background:var(--maple);clip-path:var(--step);cursor:pointer}
button:hover{filter:brightness(1.08)}button:active{filter:brightness(.92);transform:scale(.98)}
button:focus-visible{outline:2px solid var(--sky);outline-offset:3px;clip-path:none}
.wrong{margin:0;display:flex;gap:10px;align-items:baseline;color:var(--down);font-weight:600;font-size:14px}
.wrong b{flex:none;display:inline-grid;place-items:center;inline-size:18px;block-size:18px;font-size:12px;color:var(--night);background:var(--down);clip-path:var(--step);translate:0 3px}
footer{inline-size:min(520px,100%);text-align:center;color:var(--muted);font-size:12.5px;display:flex;flex-direction:column;gap:6px}
footer p{margin:0;text-wrap:pretty}
a{color:var(--sky);font-weight:600;text-underline-offset:3px}
@media (prefers-reduced-motion:reduce){button:active{transform:none}}
</style></head>
<body><main><div class="card"><form method="post" action="/login">
<div class="brand">${LEAF}<h1>Maple Flips</h1></div>
${wrong ? '<p class="wrong" role="alert"><b aria-hidden="true">!</b>That password isn\'t right.</p>' : ""}
<div class="field"><label for="password">Password</label><input id="password" type="password" name="password" autocomplete="current-password" autofocus required></div>
<label class="remember"><input type="checkbox" name="remember" value="1">Keep me signed in for 30 days</label>
<button type="submit">Open</button>
</form></div></main>
<footer><p><a href="${marketUrl()}" rel="noopener">Prices from maplestory.market</a></p><p>Maple Flips is an unofficial fan tool, not affiliated with or endorsed by Nexon. MapleStory, item names and item art are trademarks and copyright of NEXON. Item icons via maplestory.io.</p></footer>
</body></html>`;
  return new Response(html, { status: 401, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
}

// Runs before the CDN cache, so a cached page still needs the login.
export default async function middleware(request) {
  const password = process.env.SITE_PASSWORD;
  if (!password) return loginPage(false);
  const url = new URL(request.url);
  if (url.pathname === "/login" && request.method === "POST") {
    const form = new URLSearchParams(await request.text());
    const supplied = form.get("password") || "";
    if (!same(token(supplied), token(password))) return loginPage(true);
    // "Keep me signed in" checked: 30-day cookie. Unchecked: a session cookie that ends when the browser closes.
    const maxAge = form.get("remember") ? `; Max-Age=${THIRTY_DAYS}` : "";
    return new Response(null, {
      status: 303,
      headers: {
        Location: "/",
        "Cache-Control": "no-store",
        "Set-Cookie": `${COOKIE}=${token(password)}; Path=/${maxAge}; HttpOnly; Secure; SameSite=Lax`,
      },
    });
  }
  const cookie = (request.headers.get("cookie") || "").split(/;\s*/).find(c => c.startsWith(`${COOKIE}=`));
  if (cookie && same(cookie.slice(COOKIE.length + 1), token(password))) return next();
  return loginPage(false);
}
