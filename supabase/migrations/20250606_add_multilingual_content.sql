-- Sprint 6 — Suporte Multilingue (PT/EN/ES) para conteúdo gerado
-- Adiciona colunas para traduções automáticas opcionais em inglês e espanhol
-- em posts (content_en, content_es) e reviews (ai_response_en, ai_response_es)
-- É seguro correr múltiplas vezes (IF NOT EXISTS)

ALTER TABLE posts
  ADD COLUMN IF NOT EXISTS content_en text,
  ADD COLUMN IF NOT EXISTS content_es text;

COMMENT ON COLUMN posts.content_en IS 'Tradução automática do content (PT) para inglês, gerada pela IA sob pedido do utilizador. NULA até o utilizador pedir a tradução.';
COMMENT ON COLUMN posts.content_es IS 'Tradução automática do content (PT) para espanhol, gerada pela IA sob pedido do utilizador. NULA até o utilizador pedir a tradução.';

ALTER TABLE reviews
  ADD COLUMN IF NOT EXISTS ai_response_en text,
  ADD COLUMN IF NOT EXISTS ai_response_es text;

COMMENT ON COLUMN reviews.ai_response_en IS 'Tradução automática da ai_response (PT) para inglês, gerada pela IA sob pedido do utilizador. NULA até o utilizador pedir a tradução.';
COMMENT ON COLUMN reviews.ai_response_es IS 'Tradução automática da ai_response (PT) para espanhol, gerada pela IA sob pedido do utilizador. NULA até o utilizador pedir a tradução.';
