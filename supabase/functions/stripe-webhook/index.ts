import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import Stripe from "npm:stripe@^12.0.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const stripe = new Stripe(Deno.env.get("STRIPE_API_KEY") || "", {
  apiVersion: "2022-11-15",
  httpClient: Stripe.createFetchHttpClient(),
});

const cryptoProvider = Stripe.createSubtleCryptoProvider();

serve(async (req) => {
  const signature = req.headers.get("stripe-signature");
  if (!signature) {
    return new Response("Missing signature", { status: 400 });
  }

  const webhookSecret = Deno.env.get("STRIPE_WEBHOOK_SECRET");
  let event;

  try {
    const body = await req.text();
    event = await stripe.webhooks.constructEventAsync(
      body,
      signature,
      webhookSecret || "",
      undefined,
      cryptoProvider
    );
  } catch (err: any) {
    console.error(`Error verifying webhook signature: ${err.message}`);
    return new Response(`Webhook Error: ${err.message}`, { status: 400 });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
  const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  const supabase = createClient(supabaseUrl, supabaseServiceKey);

  console.log(`[Stripe Webhook] Evento recebido: ${event.type}`);

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object;
        const userId = session.client_reference_id;
        const stripeCustomerId = session.customer;

        if (userId && stripeCustomerId) {
          console.log(`[Stripe Webhook] Checkout completo. User ${userId} → Customer ${stripeCustomerId}`);
          const { error } = await supabase
            .from("profiles")
            .update({
              is_pro: true,
              stripe_customer_id: stripeCustomerId
            })
            .eq("id", userId);

          if (error) {
            console.error(`[Stripe Webhook] Erro ao ativar PRO: ${error.message}`);
          }
        } else {
          console.warn("[Stripe Webhook] client_reference_id ou customer ID ausente no checkout.session.completed");
        }
        break;
      }

      case "customer.subscription.created":
      case "customer.subscription.updated": {
        const subscription = event.data.object;
        const stripeCustomerId = subscription.customer;
        const subscriptionId = subscription.id;
        const status = subscription.status;
        const currentPeriodEnd = subscription.current_period_end;

        if (stripeCustomerId) {
          console.log(`[Stripe Webhook] Subscrição ${event.type}: ${subscriptionId} status=${status}`);

          const isProActive = status === "active" || status === "trialing";

          const updatePayload: Record<string, any> = {
            is_pro: isProActive
          };

          try {
            updatePayload.stripe_subscription_id = subscriptionId;
            updatePayload.stripe_subscription_status = status;
            updatePayload.stripe_current_period_end = currentPeriodEnd
              ? new Date(currentPeriodEnd * 1000).toISOString()
              : null;
          } catch {
            // Se as colunas não existirem, o update falhará mas faremos fallback abaixo
          }

          const { error } = await supabase
            .from("profiles")
            .update(updatePayload)
            .eq("stripe_customer_id", stripeCustomerId);

          if (error) {
            const msg = error.message || "";
            const missingColumn = msg.includes("column") || msg.includes("does not exist");
            if (missingColumn) {
              console.warn("[Stripe Webhook] Colunas de subscrição em falta. A migrar profile com is_pro apenas.");
              const { error: fallbackError } = await supabase
                .from("profiles")
                .update({ is_pro: isProActive })
                .eq("stripe_customer_id", stripeCustomerId);
              if (fallbackError) {
                console.error(`[Stripe Webhook] Fallback também falhou: ${fallbackError.message}`);
              }
            } else {
              console.error(`[Stripe Webhook] Erro ao atualizar subscrição: ${msg}`);
            }
          }
        }
        break;
      }

      case "customer.subscription.deleted": {
        const subscription = event.data.object;
        const stripeCustomerId = subscription.customer;

        if (stripeCustomerId) {
          console.log(`[Stripe Webhook] Subscrição cancelada. Customer ${stripeCustomerId} perde PRO.`);

          const updatePayload: Record<string, any> = {
            is_pro: false,
            stripe_subscription_status: "canceled"
          };

          let { error } = await supabase
            .from("profiles")
            .update(updatePayload)
            .eq("stripe_customer_id", stripeCustomerId);

          if (error) {
            const msg = error.message || "";
            const missingColumn = msg.includes("column") || msg.includes("does not exist");
            if (missingColumn) {
              console.warn("[Stripe Webhook] Coluna stripe_subscription_status em falta. Fallback sem ela.");
              const fallback = await supabase
                .from("profiles")
                .update({ is_pro: false })
                .eq("stripe_customer_id", stripeCustomerId);
              error = fallback.error;
            }
            if (error) {
              console.error(`[Stripe Webhook] Erro ao desativar PRO: ${error.message}`);
            }
          }
        }
        break;
      }

      case "invoice.payment_failed": {
        const invoice = event.data.object;
        const stripeCustomerId = invoice.customer;

        if (stripeCustomerId) {
          console.warn(`[Stripe Webhook] Pagamento falhado. Customer ${stripeCustomerId} perde PRO temporariamente.`);

          const updatePayload: Record<string, any> = {
            is_pro: false,
            stripe_subscription_status: "past_due"
          };

          let { error } = await supabase
            .from("profiles")
            .update(updatePayload)
            .eq("stripe_customer_id", stripeCustomerId);

          if (error) {
            const msg = error.message || "";
            const missingColumn = msg.includes("column") || msg.includes("does not exist");
            if (missingColumn) {
              const fallback = await supabase
                .from("profiles")
                .update({ is_pro: false })
                .eq("stripe_customer_id", stripeCustomerId);
              error = fallback.error;
            }
            if (error) {
              console.error(`[Stripe Webhook] Erro ao marcar past_due: ${error.message}`);
            }
          }
        }
        break;
      }

      case "invoice.payment_succeeded": {
        const invoice = event.data.object;
        console.log(`[Stripe Webhook] Pagamento de fatura succeeded. Invoice ${invoice.id}`);
        break;
      }

      default:
        console.log(`[Stripe Webhook] Evento ignorado: ${event.type}`);
    }
  } catch (err: any) {
    console.error(`[Stripe Webhook] Erro não tratado: ${err.message}`);
    return new Response(`Internal Error: ${err.message}`, { status: 500 });
  }

  return new Response(JSON.stringify({ received: true }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
});
