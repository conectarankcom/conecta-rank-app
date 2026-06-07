import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const MAX_BATCH = 100;

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405, headers: corsHeaders });
  }

  const authHeader = req.headers.get("Authorization");
  if (!authHeader) {
    return new Response("Missing Authorization header", { status: 401, headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
  const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

  const supabaseUser = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY") || "", {
    global: { headers: { Authorization: authHeader } },
  });

  const { data: userData, error: userErr } = await supabaseUser.auth.getUser();
  if (userErr || !userData?.user) {
    return new Response("Unauthorized", { status: 401, headers: corsHeaders });
  }
  const userId = userData.user.id;

  try {
    const { data: duePosts, error: dueErr } = await supabaseAdmin
      .from("posts")
      .select("id, user_id, content, scheduled_at, status")
      .eq("user_id", userId)
      .eq("status", "scheduled")
      .not("scheduled_at", "is", null)
      .lte("scheduled_at", new Date().toISOString())
      .order("scheduled_at", { ascending: true })
      .limit(MAX_BATCH);

    if (dueErr) {
      console.error(`[Publish Scheduled] Erro query: ${dueErr.message}`);
      return new Response(
        JSON.stringify({ error: dueErr.message, published: [] }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!duePosts || duePosts.length === 0) {
      return new Response(
        JSON.stringify({ published: [], count: 0, scannedAt: new Date().toISOString() }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const nowIso = new Date().toISOString();
    const postIds = duePosts.map((p) => p.id);

    const { data: updated, error: updateErr } = await supabaseAdmin
      .from("posts")
      .update({ status: "published", published_at: nowIso })
      .in("id", postIds)
      .eq("status", "scheduled")
      .select("id, content, scheduled_at, published_at, location_id");

    if (updateErr) {
      console.error(`[Publish Scheduled] Erro update: ${updateErr.message}`);
      return new Response(
        JSON.stringify({ error: updateErr.message, published: [] }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const published = updated || [];
    console.log(
      `[Publish Scheduled] ${userId} → ${published.length}/${duePosts.length} posts auto-publicados (solicitados: ${postIds.length})`
    );

    return new Response(
      JSON.stringify({
        published,
        count: published.length,
        scannedAt: nowIso
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err: any) {
    console.error(`[Publish Scheduled] Exceção: ${err.message}`);
    return new Response(
      JSON.stringify({ error: err.message, published: [] }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
