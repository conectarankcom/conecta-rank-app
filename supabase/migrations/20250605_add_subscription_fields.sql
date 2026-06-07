-- Sprint 2.1 — Stripe Customer Portal
-- Adiciona campos para rastrear o estado da subscrição Stripe
-- Necessário para mostrar detalhes da subscrição no portal do utilizador
-- É seguro correr múltiplas vezes (IF NOT EXISTS)

ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS stripe_subscription_id text,
  ADD COLUMN IF NOT EXISTS stripe_subscription_status text,
  ADD COLUMN IF NOT EXISTS stripe_current_period_end timestamptz;

COMMENT ON COLUMN profiles.stripe_subscription_id IS 'Stripe subscription ID (sub_xxx)';
COMMENT ON COLUMN profiles.stripe_subscription_status IS 'Stripe subscription status: active, past_due, canceled, incomplete, trialing, unpaid, incomplete_expired';
COMMENT ON COLUMN profiles.stripe_current_period_end IS 'Data de fim do período de faturação atual (Unix timestamp convertido para timestamptz)';

-- Índice para lookups por customer_id (usado pelo webhook)
CREATE INDEX IF NOT EXISTS idx_profiles_stripe_customer_id
  ON profiles(stripe_customer_id)
  WHERE stripe_customer_id IS NOT NULL;
