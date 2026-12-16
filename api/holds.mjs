// GET /api/holds: the "Hold ideas" board the scheduled job saves every 6 hours. Behind the site password
// (middleware.js). Costs no maplestory.market requests.
import { get } from "@vercel/blob";

export async function GET() {
  const result = await get("state/board.json", { access: "private" }).catch(() => null);
  if (!result || result.statusCode !== 200) {
    return Response.json({ error: "No hold ideas yet. They're built every 6 hours." }, { status: 404 });
  }
  return new Response(result.stream, {
    headers: { "Content-Type": "application/json", "Cache-Control": "private, no-store", "CDN-Cache-Control": "max-age=600" },
  });
}
