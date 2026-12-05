// The shared invitation is verified server-side. Nothing secret is shipped to GitHub.
const origin = "https://rabbitholemalice.github.io";
const responseHeaders = {
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Headers": "apikey, content-type, authorization",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
  "Cache-Control": "no-store",
  "Vary": "Origin"
};
const reply = (status: number, message: string) => new Response(JSON.stringify({ message }), { status, headers: responseHeaders });
const encoder = new TextEncoder();
function validUsername(value: string) { return /^[a-z0-9][a-z0-9_-]{2,31}$/.test(value); }
async function hash(value: string) {
  return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(value))), b => b.toString(16).padStart(2, "0")).join("");
}
function equal(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0; for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: responseHeaders });
  if (req.method !== "POST") return reply(405, "Method not allowed.");
  if (req.headers.get("origin") && req.headers.get("origin") !== origin) return reply(403, "Registration is unavailable at this address.");
  let body;
  try { const raw = await req.text(); if (raw.length > 4096) return reply(400, "Invalid registration."); body = JSON.parse(raw); } catch { return reply(400, "Invalid registration."); }
  if (!body || typeof body.username !== "string" || typeof body.password !== "string" || typeof body.code !== "string") return reply(400, "Invalid registration.");
  const username = body.username.trim().toLowerCase();
  const password = body.password;
  const code = body.code.trim().toUpperCase();
  if (!validUsername(username) || password.length < 12 || encoder.encode(password).length > 72 || !/^NANCHON-[A-F0-9]{32}$/.test(code)) return reply(400, "Check your username, password and invitation code.");
  const base = Deno.env.get("SUPABASE_URL");
  const secret = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}").default || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!base || !secret) return reply(503, "Registration is temporarily unavailable.");
  const headers: Record<string, string> = { apikey: secret, "Content-Type": "application/json" };
  if (!secret.startsWith("sb_secret_")) headers.Authorization = "Bearer " + secret;
  let userId: string | undefined;
  try {
    const config = await fetch(base + "/rest/v1/ledger_invitation?select=code_hash&singleton=eq.true", { headers });
    if (!config.ok) return reply(503, "Registration is temporarily unavailable.");
    const rows = await config.json();
    if (!rows[0]?.code_hash || !equal(await hash(code), rows[0].code_hash)) return reply(403, "Invalid invitation code.");
    // Internal username alias, deliberately not a deliverable email address.
    const create = await fetch(base + "/auth/v1/admin/users", {
      method: "POST", headers, body: JSON.stringify({ email: username + "@nanchon.invalid", password, email_confirm: true, user_metadata: { username } })
    });
    if (!create.ok) {
      if (create.status === 422 || create.status === 409 || create.status === 400) return reply(409, "Username unavailable or password not accepted. Try another username or password.");
      return reply(503, "Registration is temporarily unavailable.");
    }
    const user = await create.json();
    userId = user.id || user.user?.id;
    if (!userId) return reply(503, "Registration is temporarily unavailable.");
    const membership = await fetch(base + "/rest/v1/ledger_members", {
      method: "POST", headers: { ...headers, Prefer: "return=minimal" }, body: JSON.stringify({ user_id: userId })
    });
    if (!membership.ok) {
      // Only the newly created account is rolled back if membership fails.
      await fetch(base + "/auth/v1/admin/users/" + encodeURIComponent(userId), { method: "DELETE", headers }).catch(() => {});
      return reply(503, "Registration could not finish. Please try again.");
    }
    return reply(201, "Account created. Sign in with your username and password.");
  } catch {
    return reply(503, "Registration is temporarily unavailable.");
  }
});
