import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const PRO_PRICE_MONTHLY = 29;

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

  try {
    const [
      { count: totalUsers },
      { count: totalPro },
      { count: totalBanned },
      { count: totalAdmins },
      { data: subData, error: subErr },
      { data: recentSignups, error: signErr },
      { count: auditCount },
    ] = await Promise.all([
      supabaseAdmin.from("profiles").select("id", { count: "exact", head: true }),
      supabaseAdmin.from("profiles").select("id", { count: "exact", head: true }).eq("is_pro", true),
      supabaseAdmin.from("profiles").select("id", { count: "exact", head: true }).eq("is_banned", true),
      supabaseAdmin.from("profiles").select("id", { count: "exact", head: true }).eq("is_admin", true),
      supabaseAdmin
        .from("profiles")
        .select("stripe_subscription_status, stripe_current_period_end")
        .not("stripe_customer_id", "is", null),
      supabaseAdmin
        .from("profiles")
        .select("id, created_at")
        .order("created_at", { ascending: false })
        .limit(5),
      supabaseAdmin.from("audit_log").select("id", { count: "exact", head: true }),
    ]);

    if (subErr) {
      console.warn(`[Admin Get Stats] Aviso sub query: ${subErr.message}`);
    }
    if (signErr) {
      console.warn(`[Admin Get Stats] Aviso signups query: ${signErr.message}`);
    }

    let activeSubs = 0;
    let pastDueSubs = 0;
    let canceledSubs = 0;
    let mrr = 0;
    if (subData) {
      const nowSec = Math.floor(Date.now() / 1000);
      for (const row of subData) {
        const status = row.stripe_subscription_status;
        const periodEnd = row.stripe_current_period_end;
        if (status === "active" || status === "trialing") {
          activeSubs += 1;
          if (typeof periodEnd === "number" && periodEnd > nowSec) {
            mrr += PRO_PRICE_MONTHLY;
          }
        } else if (status === "past_due" || status === "unpaid") {
          pastDueSubs += 1;
        } else if (status === "canceled") {
          canceledSubs += 1;
        }
      }
    }

    const totalProNum = totalPro || 0;
    const totalUsersNum = totalUsers || 0;
    const freeUsers = Math.max(0, totalUsersNum - totalProNum);
    const conversionRate = totalUsersNum > 0 ? (totalProNum / totalUsersNum) * 100 : 0;

    const stats = {
      totalUsers: totalUsersNum,
      totalPro: totalProNum,
      freeUsers,
      totalBanned: totalBanned || 0,
      totalAdmins: totalAdmins || 0,
      activeSubs,
      pastDueSubs,
      canceledSubs,
      mrrEur: Math.round(mrr * 100) / 100,
      arrEur: Math.round(mrr * 12 * 100) / 100,
      conversionRate: Math.round(conversionRate * 100) / 100,
      auditLogEntries: auditCount || 0,
      recentSignups: recentSignups || [],
      generatedAt: new Date().toISOString(),
    };

    console.log(`[Admin Get Stats] ${actor.email} consultou KPIs (MRR €${stats.mrrEur}, ${stats.totalUsers} users)`);

    return new Response(
      JSON.stringify(stats),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err: any) {
    console.error(`[Admin Get Stats] Exception: ${err.message}`);
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
