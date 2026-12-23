// REZ Homes preview: the first password typed for a demo account becomes that account's password.
// Only the four demo emails can be claimed, and only once. No email is sent.
// Deployed to Supabase project rez-homes with verify_jwt off.
import { createClient } from "npm:@supabase/supabase-js@2";

const ALLOWED = ["admin@demo.rezhomes", "tenant@demo.rezhomes", "landlord@demo.rezhomes", "agent@demo.rezhomes"];
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const out = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return out(405, { error: "POST only" });
  let body: { email?: string; password?: string } = {};
  try { body = await req.json(); } catch { return out(400, { error: "Send email and password" }); }
  const email = String(body.email || "").trim().toLowerCase();
  const password = String(body.password || "");
  if (!ALLOWED.includes(email)) return out(403, { error: "Only the four demo accounts can be set up here" });
  if (password.length < 8) return out(400, { error: "Use at least 8 characters" });
  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
  const { error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) {
    const taken = /already|registered|exists/i.test(error.message);
    return out(taken ? 409 : 500, { error: taken ? "taken" : error.message });
  }
  return out(200, { created: true });
});
