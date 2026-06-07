import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

interface UpdatePayload {
  targetUserId: string;
  action: "toggle_pro" | "set_credits" | "ban" | "unban" | "toggle_admin";
  credits?: number;
  reason?: string;
}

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

async function logAudit(
  supabaseAdmin: any,
  params: {
    actorId: string;
    actorEmail: string;
    targetUserId: string;
    targetEmail: string;
    action: string;
    details: Record<string, any>;
  }
) {
  try {
    await supabaseAdmin.from("audit_log").insert({
      actor_id: params.actorId,
      actor_email: params.actorEmail,
      target_user_id: params.targetUserId,
      target_email: params.targetEmail,
      action: params.action,
      details: params.details,
    });
  } catch (err: any) {
    console.warn(`[Audit Log] Falha ao registar auditoria: ${err.message}`);
  }
}

async function sendNotification(
  supabaseAdmin: any,
  params: {
    userId: string;
    type: string;
    title: string;
    body?: string;
    metadata?: Record<string, any>;
  }
) {
  try {
    await supabaseAdmin.from("notifications").insert({
      user_id: params.userId,
      type: params.type,
      title: params.title,
      body: params.body || null,
      metadata: params.metadata || null,
    });
  } catch (err: any) {
    console.warn(`[Notifications] Falha ao criar notificação: ${err.message}`);
  }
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

  let payload: UpdatePayload;
  try {
    payload = await req.json();
  } catch {
    return new Response("Invalid JSON body", { status: 400, headers: corsHeaders });
  }

  if (!payload?.targetUserId || !payload?.action) {
    return new Response(
      JSON.stringify({ error: "Missing targetUserId or action" }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  const { targetUserId, action, credits, reason } = payload;

  if (targetUserId === actor.id && (action === "ban" || action === "toggle_admin")) {
    return new Response(
      JSON.stringify({ error: "Não podes banir-te ou alterar o teu próprio is_admin" }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  try {
    const { data: target, error: targetErr } = await supabaseAdmin
      .from("profiles")
      .select("email, is_pro, credits, is_admin, is_banned")
      .eq("id", targetUserId)
      .single();

    if (targetErr || !target) {
      return new Response(
        JSON.stringify({ error: `Utilizador não encontrado: ${targetErr?.message || "not found"}` }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const updateData: Record<string, any> = {};
    let auditAction = action;

    if (action === "toggle_pro") {
      const newValue = !target.is_pro;
      updateData.is_pro = newValue;
      updateData.is_banned = false;
      auditAction = newValue ? "grant_pro" : "revoke_pro";
    } else if (action === "set_credits") {
      const newCredits = Number(credits);
      if (!Number.isFinite(newCredits) || newCredits < 0 || newCredits > 100000) {
        return new Response(
          JSON.stringify({ error: "credits inválido (0-100000)" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      updateData.credits = Math.floor(newCredits);
      auditAction = "set_credits";
    } else if (action === "ban") {
      updateData.is_banned = true;
      updateData.banned_at = new Date().toISOString();
      updateData.banned_reason = (reason || "Sem motivo especificado").slice(0, 500);
    } else if (action === "unban") {
      updateData.is_banned = false;
      updateData.banned_at = null;
      updateData.banned_reason = null;
    } else if (action === "toggle_admin") {
      updateData.is_admin = !target.is_admin;
      auditAction = updateData.is_admin ? "grant_admin" : "revoke_admin";
    } else {
      return new Response(
        JSON.stringify({ error: `Ação desconhecida: ${action}` }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { data: updated, error: updateErr } = await supabaseAdmin
      .from("profiles")
      .update(updateData)
      .eq("id", targetUserId)
      .select()
      .single();

    if (updateErr) {
      console.error(`[Admin Update User] Update error: ${updateErr.message}`);
      return new Response(
        JSON.stringify({ error: updateErr.message }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    await logAudit(supabaseAdmin, {
      actorId: actor.id,
      actorEmail: actor.email,
      targetUserId,
      targetEmail: target.email || "",
      action: auditAction,
      details: { before: target, after: updateData, reason: reason || null },
    });

    const notifMessages: Record<string, { type: string; title: string; body: string }> = {
      grant_pro: {
        type: "pro_granted",
        title: "Plano PRO ativado",
        body: "A sua subscrição PRO foi ativada. Tem acesso a todas as funcionalidades premium.",
      },
      revoke_pro: {
        type: "pro_revoked",
        title: "Plano PRO desativado",
        body: "A sua subscrição PRO terminou. Voltou ao plano Starter.",
      },
      set_credits: {
        type: "credits_changed",
        title: "Créditos ajustados",
        body: `Os seus créditos foram ajustados para ${updateData.credits}.`,
      },
      ban: {
        type: "account_banned",
        title: "Conta suspensa",
        body: `Motivo: ${updateData.banned_reason || "Sem motivo especificado"}. Contacte o suporte se considerar isto um erro.`,
      },
      unban: {
        type: "account_unbanned",
        title: "Conta reativada",
        body: "A sua conta foi reativada. Já pode aceder à plataforma.",
      },
      grant_admin: {
        type: "admin_granted",
        title: "Privilégio de administrador",
        body: "Agora tem acesso ao painel de administração do Conecta Rank.",
      },
      revoke_admin: {
        type: "admin_revoked",
        title: "Privilégio de administrador removido",
        body: "Já não tem acesso ao painel de administração.",
      },
    };
    const notif = notifMessages[auditAction];
    if (notif) {
      await sendNotification(supabaseAdmin, {
        userId: targetUserId,
        type: notif.type,
        title: notif.title,
        body: notif.body,
        metadata: { before: target, after: updateData, reason: reason || null },
      });
    }

    console.log(`[Admin Update User] ${actor.email} → ${auditAction} em ${target.email || targetUserId}`);

    return new Response(
      JSON.stringify({ success: true, user: updated, action: auditAction }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err: any) {
    console.error(`[Admin Update User] Exception: ${err.message}`);
    return new Response(
      JSON.stringify({ error: err.message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
