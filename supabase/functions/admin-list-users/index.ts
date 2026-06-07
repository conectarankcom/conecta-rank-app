import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

async function requireAdmin(req: Request) {
  const authHeader = req.headers.get("Authorization");
  if (!authHeader) {
    return { error: "Missing Authorization header", status: 401 };
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
  const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

  const supabaseUser = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY") || "", {
    global: { headers: { Authorization: authHeader } },
  });

  const { data: userData, error: userErr } = await supabaseUser.auth.getUser();
  if (userErr || !userData?.user) {
    return { error: "Unauthorized", status: 401 };
  }
  const userId = userData.user.id;

  const { data: profile, error: profileErr } = await supabaseAdmin
    .from("profiles")
    .select("is_admin")
    .eq("id", userId)
    .single();

  if (profileErr) {
    return { error: `Profile lookup failed: ${profileErr.message}`, status: 500 };
  }
  if (!profile?.is_admin) {
    return { error: "Forbidden: admin only", status: 403 };
  }

  return { supabaseAdmin, actor: { id: userId, email: userData.user.email || "" } };
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405, headers: corsHeaders });
  }

  const auth = await requireAdmin(req);
  if ("error" in auth) {
    return new Response(auth.error, { status: auth.status, headers: corsHeaders });
  }
  const { supabaseAdmin, actor } = auth;

  let body: { page?: number; pageSize?: number; search?: string; filter?: string } = {};
  try {
    body = await req.json();
  } catch {
    // body vazio é aceitável (defaults aplicados abaixo)
  }

  const page = Math.max(1, parseInt(String(body.page || 1), 10));
  const pageSize = Math.min(100, Math.max(1, parseInt(String(body.pageSize || 20), 10)));
  const search = (body.search || "").trim();
  const filter = (body.filter || "all").trim();
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  try {
    let query = supabaseAdmin
      .from("profiles")
      .select(
        "id, email, is_pro, credits, is_admin, is_banned, banned_at, banned_reason, last_login_at, stripe_customer_id, stripe_subscription_status, stripe_current_period_end, created_at, updated_at",
        { count: "exact" }
      )
      .order("created_at", { ascending: false })
      .range(from, to);

    if (search) {
      const escaped = search.replace(/[%_]/g, (m) => `\\${m}`);
      query = query.ilike("email", `%${escaped}%`);
    }

    if (filter === "pro") {
      query = query.eq("is_pro", true);
    } else if (filter === "free") {
      query = query.eq("is_pro", false);
    } else if (filter === "banned") {
      query = query.eq("is_banned", true);
    } else if (filter === "admins") {
      query = query.eq("is_admin", true);
    }

    const { data, error, count } = await query;

    if (error) {
      console.error(`[Admin List Users] Query error: ${error.message}`);
      return new Response(
        JSON.stringify({ error: error.message }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log(`[Admin List Users] ${actor.email} listou página ${page} (${data?.length || 0} utilizadores, total: ${count})`);

    return new Response(
      JSON.stringify({
        users: data || [],
        total: count || 0,
        page,
        pageSize,
        totalPages: Math.ceil((count || 0) / pageSize),
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err: any) {
    console.error(`[Admin List Users] Exception: ${err.message}`);
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
