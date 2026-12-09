/**
 * POST /api/invite: someone asks for an invite on /founders or /affiliates.
 * Body: { email, role: "founder" | "affiliate", website } (`website` is a
 * honeypot: people never see it, bots fill it in).
 *
 * Each request is forwarded as JSON to INVITE_WEBHOOK_URL (read at run
 * time). The payload carries the fields, plus the same line as `text` and
 * `content`, so a Slack or Discord webhook shows it as it is and a Google
 * Apps Script, Zapier or Make hook reads the fields. Without the variable,
 * the request is written to the server log, so none is lost before the
 * owner picks where they go.
 */

const ROLES = new Set(["founder", "affiliate"]);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// A light brake on scripted floods: a few requests a minute per address.
const LIMIT = 5;
const WINDOW_MS = 60_000;
const recent = new Map<string, number[]>();
function allowed(ip: string) {
  const now = Date.now();
  const hits = (recent.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (hits.length >= LIMIT) return false;
  hits.push(now);
  recent.set(ip, hits);
  if (recent.size > 5000) recent.clear();
  return true;
}

const fail = (error: string, status: number) =>
  Response.json({ ok: false, error }, { status });

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) ?? {};
  } catch {
    return fail("bad-request", 400);
  }
  const { email, role, website } = body;
  // a bot filled in the hidden field: tell it all went well
  if (typeof website === "string" && website)
    return Response.json({ ok: true });
  if (
    typeof email !== "string" ||
    email.length > 254 ||
    !EMAIL.test(email.trim())
  )
    return fail("invalid-email", 400);
  if (typeof role !== "string" || !ROLES.has(role))
    return fail("bad-request", 400);

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";
  if (!allowed(ip)) return fail("slow-down", 429);

  const entry = {
    email: email.trim().toLowerCase(),
    role,
    at: new Date().toISOString(),
  };
  const line = `New ${role} invite request: ${entry.email}`;
  const hook = process.env.INVITE_WEBHOOK_URL;
  if (!hook) {
    console.log(`[invite] ${entry.role} ${entry.email} ${entry.at}`);
    return Response.json({ ok: true });
  }
  try {
    const res = await fetch(hook, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...entry, text: line, content: line }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`status ${res.status}`);
  } catch (e) {
    console.error(
      `[invite] webhook failed (${e instanceof Error ? e.message : e}): ${entry.role} ${entry.email} ${entry.at}`,
    );
    return fail("unavailable", 502);
  }
  return Response.json({ ok: true });
}
