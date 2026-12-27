// Permanently deletes the signed-in person's account. Their profile, goals,
// dietary preferences and consents go with it (ON DELETE CASCADE).
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";

const Body = z.object({ confirm: z.literal("DELETE") });

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json(405, { error: "Method not allowed" });

  const token = /^Bearer (.+)$/.exec(req.headers.get("Authorization") ?? "")?.[1];
  if (!token) return json(401, { error: "Sign in to delete your account." });

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return json(400, { error: "Confirmation missing.", fields: parsed.error.flatten().fieldErrors });

  const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // The caller is whoever the token belongs to; no user id is accepted from the request.
  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) return json(401, { error: "Your session has expired. Sign in again." });

  const { error: deleteError } = await admin.auth.admin.deleteUser(data.user.id);
  if (deleteError) {
    console.error("delete-account failed", deleteError.message);
    return json(500, { error: "The account could not be deleted. Try again." });
  }
  return json(200, { deleted: true });
});
