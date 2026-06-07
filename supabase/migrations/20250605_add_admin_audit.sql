-- Sprint 3.1 — AdminPanel real
-- Adiciona campos de admin e banimento à tabela profiles
-- Cria tabela de auditoria para ações administrativas
-- É seguro correr múltiplas vezes (IF NOT EXISTS)

ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS is_admin boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_banned boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS banned_at timestamptz,
  ADD COLUMN IF NOT EXISTS banned_reason text,
  ADD COLUMN IF NOT EXISTS last_login_at timestamptz;

COMMENT ON COLUMN profiles.is_admin IS 'Administrador do SaaS (acesso ao AdminPanel)';
COMMENT ON COLUMN profiles.is_banned IS 'Conta banida (não pode fazer login)';
COMMENT ON COLUMN profiles.banned_at IS 'Data do banimento';
COMMENT ON COLUMN profiles.banned_reason IS 'Motivo do banimento (auditoria)';
COMMENT ON COLUMN profiles.last_login_at IS 'Último login do utilizador (atualizado em onAuthStateChange SIGNED_IN)';

CREATE INDEX IF NOT EXISTS idx_profiles_is_admin ON profiles(is_admin) WHERE is_admin = true;
CREATE INDEX IF NOT EXISTS idx_profiles_is_banned ON profiles(is_banned) WHERE is_banned = true;
CREATE INDEX IF NOT EXISTS idx_profiles_is_pro ON profiles(is_pro) WHERE is_pro = true;

-- Tabela de auditoria: regista todas as ações administrativas e eventos Stripe
CREATE TABLE IF NOT EXISTS audit_log (
  id bigserial PRIMARY KEY,
  created_at timestamptz DEFAULT now() NOT NULL,
  actor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  actor_email text,
  target_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  target_email text,
  action text NOT NULL,
  details jsonb,
  ip_address text
);

COMMENT ON TABLE audit_log IS 'Registo de auditoria: ações admin, eventos Stripe críticos, eliminações de conta';

CREATE INDEX IF NOT EXISTS idx_audit_log_created_at ON audit_log(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_log_actor_id ON audit_log(actor_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_target_user_id ON audit_log(target_user_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_action ON audit_log(action);

-- RLS: audit_log só é leitura pelo próprio user (para ver o seu histórico) ou admin
-- Escrita só via SERVICE_ROLE_KEY (Edge Functions)
ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;

-- Política: admins podem ler tudo
CREATE POLICY "Admins can read all audit logs" ON audit_log
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.is_admin = true
    )
  );

-- Política: user pode ler o seu próprio histórico
CREATE POLICY "Users can read own audit log" ON audit_log
  FOR SELECT
  USING (target_user_id = auth.uid());

-- IMPORTANTE: Promover o primeiro admin manualmente
-- Após correr esta migration, executa:
-- UPDATE profiles SET is_admin = true WHERE email = 'O_TEU_EMAIL@exemplo.com';
-- (substitui pelo teu email)
