import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import Stripe from "npm:stripe@^12.0.0";

const stripe = new Stripe(Deno.env.get("STRIPE_API_KEY") || "", {
  apiVersion: "2022-11-15",
  httpClient: Stripe.createFetchHttpClient(),
});

const PRICE_LOOKUP: Record<string, { priceId: string; mode: "payment" | "subscription" }> = {
  pro_monthly: {
    priceId: Deno.env.get("STRIPE_PRICE_PRO_MONTHLY") || "",
    mode: "subscription",
  },
  pro_annual: {
    priceId: Deno.env.get("STRIPE_PRICE_PRO_ANNUAL") || "",
    mode: "subscription",
  },
};

serve(async (req) => {
  const origin = req.headers.get("origin") || "http://localhost:5173";

  if (req.method === "OPTIONS") {
    return new Response("ok", {
      headers: { "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Methods": "POST", "Access-Control-Allow-Headers": "authorization, content-type, x-client-info" },
    });
  }

  try {
    const { priceLookupKey, userId } = await req.json();

    if (!priceLookupKey || !userId) {
      return new Response(JSON.stringify({ error: "priceLookupKey and userId are required" }), {
        status: 400,
        headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": origin },
      });
    }

    const config = PRICE_LOOKUP[priceLookupKey];
    if (!config || !config.priceId) {
      return new Response(JSON.stringify({ error: "Invalid priceLookupKey or missing STRIPE_PRICE_* env var" }), {
        status: 400,
        headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": origin },
      });
    }

    const session = await stripe.checkout.sessions.create({
      line_items: [{ price: config.priceId, quantity: 1 }],
      mode: config.mode,
      client_reference_id: userId,
      metadata: { user_id: userId },
      success_url: `${origin}/?checkout=success`,
      cancel_url: `${origin}/?checkout=cancelled`,
    });

    return new Response(JSON.stringify({ url: session.url }), {
      status: 200,
      headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": origin },
    });
  } catch (error: any) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": origin },
    });
  }
});
