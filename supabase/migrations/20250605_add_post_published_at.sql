-- Sprint 4 — Publicação automática de posts agendados
-- Adiciona coluna published_at (timestamp real de publicação) à tabela posts
-- Cria índice composto para a query do cron (status='scheduled' AND scheduled_at <= now)
-- É seguro correr múltiplas vezes (IF NOT EXISTS)

ALTER TABLE posts
  ADD COLUMN IF NOT EXISTS published_at timestamptz;

COMMENT ON COLUMN posts.published_at IS 'Timestamp real de publicação (NULL para rascunhos e agendados). Diferente de scheduledAt (que é o momento FUTURO em que o post deve ser publicado).';

CREATE INDEX IF NOT EXISTS idx_posts_scheduled_publish
  ON posts(scheduled_at)
  WHERE status = 'scheduled' AND scheduled_at IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_posts_status ON posts(status);
CREATE INDEX IF NOT EXISTS idx_posts_user_id_status ON posts(user_id, status);

-- Backfill: posts já com status='published' ganham published_at = created_at (aproximação)
UPDATE posts
SET published_at = created_at
WHERE status = 'published' AND published_at IS NULL;
