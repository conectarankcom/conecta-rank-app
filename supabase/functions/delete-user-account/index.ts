import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

serve(async (req) => {
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  const authHeader = req.headers.get("Authorization");
  if (!authHeader) {
    return new Response("Missing Authorization header", { status: 401 });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
  const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  const supabaseAdmin = createClient(supabaseUrl, supabaseServiceKey);

  const supabaseUser = createClient(supabaseUrl, Deno.env.get("SUPABASE_ANON_KEY") || "", {
    global: { headers: { Authorization: authHeader } }
  });

  const { data: userData, error: userErr } = await supabaseUser.auth.getUser();
  if (userErr || !userData?.user) {
    return new Response("Unauthorized", { status: 401 });
  }
  const userId = userData.user.id;

  try {
    const body = await req.json();
    if (body?.userId && body.userId !== userId) {
      console.warn(`[Delete Account] userId do body (${body.userId}) não coincide com o utilizador autenticado (${userId})`);
      return new Response("Forbidden: userId mismatch", { status: 403 });
    }
  } catch {
    // Body vazio é aceitável (a Edge Function usa o userId do token)
  }

  console.log(`[Delete Account] Pedido de eliminação para o utilizador ${userId}`);

  try {
    const { error: profileErr } = await supabaseAdmin
      .from("profiles")
      .delete()
      .eq("id", userId);

    if (profileErr) {
      console.error(`[Delete Account] Erro ao apagar profile: ${profileErr.message}`);
      return new Response(`DB Error: ${profileErr.message}`, { status: 500 });
    }

    const { error: adminErr } = await supabaseAdmin.auth.admin.deleteUser(userId);
    if (adminErr) {
      console.error(`[Delete Account] Erro ao apagar auth user: ${adminErr.message}`);
      return new Response(`Auth Error: ${adminErr.message}`, { status: 500 });
    }

    console.log(`[Delete Account] Utilizador ${userId} eliminado com sucesso`);
    return new Response(
      JSON.stringify({ success: true, message: "Conta eliminada com sucesso" }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  } catch (err: any) {
    console.error(`[Delete Account] Exceção: ${err.message}`);
    return new Response(`Server Error: ${err.message}`, { status: 500 });
  }
});
