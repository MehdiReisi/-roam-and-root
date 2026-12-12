import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return new Response(JSON.stringify({ error: "Method not allowed" }), { status: 405, headers: cors });

  const url = Deno.env.get("SUPABASE_URL")!;
  const anon = Deno.env.get("SUPABASE_ANON_KEY")!;
  const service = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const authHeader = req.headers.get("Authorization") || "";
  const token = authHeader.replace(/^Bearer\\s+/i, "");
  if (!token) return new Response(JSON.stringify({ error: "Authentication required" }), { status: 401, headers: cors });

  const userClient = createClient(url, anon, { global: { headers: { Authorization: `Bearer ${token}` } }, auth: { persistSession: false } });
  const { data: userData, error: userError } = await userClient.auth.getUser(token);
  if (userError || !userData.user) return new Response(JSON.stringify({ error: "Invalid session" }), { status: 401, headers: cors });

  const { data: profile, error: profileError } = await userClient.from("profiles").select("role,status").eq("id", userData.user.id).maybeSingle();
  if (profileError || !profile || profile.role !== "owner" || profile.status !== "active") {
    return new Response(JSON.stringify({ error: "Owner access required" }), { status: 403, headers: cors });
  }

  const admin = createClient(url, service, { auth: { persistSession: false, autoRefreshToken: false } });
  try {
    const body = await req.json();
    if (body.action === "list") {
      const { data, error } = await admin.auth.admin.listUsers({ page: 1, perPage: 200 });
      if (error) throw error;
      const profiles = await admin.from("profiles").select("id,display_name,role,status");
      const map = new Map((profiles.data || []).map((p: any) => [p.id, p]));
      const users = (data.users || []).map((u: any) => {
        const p: any = map.get(u.id) || {};
        return { id: u.id, email: u.email || "", created_at: u.created_at, last_sign_in_at: u.last_sign_in_at, banned_until: u.banned_until, role: p.role || "staff", status: p.status || "active", display_name: p.display_name || "" };
      });
      return new Response(JSON.stringify({ users }), { headers: cors });
    }
    const userId = String(body.user_id || "");
    if (!userId) return new Response(JSON.stringify({ error: "user_id required" }), { status: 400, headers: cors });
    if (userId === userData.user.id) return new Response(JSON.stringify({ error: "You cannot revoke or suspend your own owner account here" }), { status: 400, headers: cors });

    if (body.action === "revoke") {
      const { error } = await admin.auth.admin.signOut(userId, "global");
      if (error) throw error;
      return new Response(JSON.stringify({ success: true, action: "revoke" }), { headers: cors });
    }
    if (body.action === "suspend") {
      const { error } = await admin.auth.admin.updateUserById(userId, { ban_duration: "876000h" });
      if (error) throw error;
      const { error: pe } = await admin.from("profiles").update({ status: "suspended", updated_at: new Date().toISOString() }).eq("id", userId);
      if (pe) throw pe;
      await admin.auth.admin.signOut(userId, "global");
      return new Response(JSON.stringify({ success: true, action: "suspend" }), { headers: cors });
    }
    if (body.action === "activate") {
      const { error } = await admin.auth.admin.updateUserById(userId, { ban_duration: "none" });
      if (error) throw error;
      const { error: pe } = await admin.from("profiles").update({ status: "active", updated_at: new Date().toISOString() }).eq("id", userId);
      if (pe) throw pe;
      return new Response(JSON.stringify({ success: true, action: "activate" }), { headers: cors });
    }
    return new Response(JSON.stringify({ error: "Unsupported action" }), { status: 400, headers: cors });
  } catch (error) {
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : "Request failed" }), { status: 400, headers: cors });
  }
});
