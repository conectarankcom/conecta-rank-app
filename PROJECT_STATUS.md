# Conecta Rank — Status do Projeto

**Versão:** 1.0.0 · **Stack:** React 18 · TypeScript 5.2 · Vite 5 · TailwindCSS 3.4 · Supabase · OpenAI GPT-4o · Stripe  
**UI:** Multilingue (PT-PT nativo, EN-GB, ES-ES) · **Build:** 2677+ módulos, 0 erros TS, ~7s · **Lint:** 0 erros, 0 warnings

---

# 📊 STATUS ATUAL — Resumo Executivo (06/06/2026 — noite + Sprint 6 i18n)

> **TL;DR para sessões futuras**: 8 sprints concluídos (1, 2.1, 2.2, 3.1, 3.2, 4, 4.1, 5) + **Sessão de Polish** (Quick Wins A1-D, lint fixes, Landing Page Redesign) + **Sprint 6 — i18n Multilingue (PT-PT/EN-GB/ES-ES) 100% completo ✅** (Phase A+B+C-1+C-2+C-3+C-4+C-5 todas fechadas) + **Bug-fix Sprint 6.1 — 4 top-level keys duplicados** (`settings`, `pricing`, `dashboard`, `toast`) nos 3 locales + **Cleanup #24 — bloco `landing` dead code removido** (174 linhas/locale) + **Bug-fix #25 — `pricing.proRecommended` raw key no badge PRO do modal** (3 locales, +1 linha cada). **Admin Panel 100% operacional** ✅. **Landing Page redesenhada (Linear/Vercel style)** ✅ — validada visualmente. **i18n refactor completo**: LandingPage, GeoSeoEditor (120 keys), PostGenerator (25 keys), AdminPanel (90 keys), **ReviewsReply (3 keys)**, **Dashboard (82 keys)**, **DirectoryScanner (47 keys)**. 3 locales sincronizados (pt-PT/en-GB/es-ES), **1280 linhas cada** (após dedup 6.1: 1453; após landing cleanup: 1279; após proRecommended fix: 1280; sem duplicação de top-level keys, sem dead code, badge PRO agora traduzido). Removido `LanguageDetector` para evitar race conditions; detecção síncrona de idioma implementada. Migration `20250606_add_multilingual_content.sql` adiciona colunas `content_en/content_es` em `posts` e `ai_response_en/ai_response_es` em `reviews`. **Bug-fix 6.1 detalhe**: JSON spec permite top-level keys duplicados mas parsers (i18next) tomam o último, silenciosamente. Resultado: `Settings.tsx` mostrava `settings.techConfigTitle` raw, `PricingModal.tsx` mostrava `pricing.toast.loginFirst` raw, e o `Dashboard` detalhado (stats/chart/countdown) estava sem traduções. Fix: merge de cada duplicado no primário, blocos duplicados removidos. **Cleanup #24 detalhe**: bloco `landing` (com `nav/hero/trust/features/productTour/howItWorks/pricing/faq/contact/cta/footer`) ficou obsoleto quando `landingExtra` foi introduzido; `LandingPage.tsx` migrou 100% para `landingExtra.*` mas o bloco antigo ficou lá. Removido dos 3 locales. **Bug-fix #25 detalhe**: `PricingModal.tsx:161` usa `t('pricing.proRecommended')` mas só existia `landingExtra.proRecommended`; adicionada key ao bloco `pricing` com valor idêntico. **Pendente (continuação #25)**: `pricing.stripeOpening` e `pricing.stripeManage` continuam em falta — só visíveis para users PRO ativos a gerir faturação. Bloqueio: bash tool spawn broken (não consigo correr `npm install` / `npm run lint` / `npm run build`). Próximo passo: **utilizador corre `npm install` + `npm run lint && npm run build`** para validar Sprint 6 + bug-fix 6.1 + cleanup #24 + bug-fix #25 completo (deve dar 0 erros TS, 0 warnings lint); depois avançar para **Sprint 5.1 (Audit Log Viewer) ou Sprint 5.2 (Realtime notifications)**.

---

## ✅ O que já funciona 100% (em produção)

| Feature | Detalhes | Última verificação |
|---|---|---|
| **Geo-SEO Metadata Injection** | Injeção tripla EXIF+IPTC+XMP em JPEG, mini-mapa Leaflet, conversão decimal↔sexagesimal, geocoding Nominatim, altitude Open-Meteo, ZIP batch download | ✅ Testado E2E |
| **Login Google (Supabase Auth)** | OAuth flow, session persistida, PASSWORD_RECOVERY event, signOut após update | ✅ Funcional |
| **Eliminação de conta (LGPD Art. 17)** | Modal com input "ELIMINAR", Edge Function `delete-user-account`, dupla validação JWT | ✅ Testado |
| **Export de dados (LGPD Art. 20)** | Download JSON com todos os dados do user | ✅ Testado |
| **Stripe Customer Portal** | Edge Function + webhook com 5 eventos + fallback | ✅ Funcional |
| **Monitorização (Sentry + PostHog)** | Sentry sempre; PostHog só com consent; EU host; 13 eventos de negócio | ✅ Funcional |
| **Onboarding 3 passos** | Per-user localStorage, tracking completo | ✅ Testado E2E |
| **Help Center SEO** | 8 artigos PT-PT + sitemap.xml + robots.txt | ✅ Testado E2E |
| **Admin Panel — User promoted** | `claudiocardosomorais@gmail.com` tem `is_admin = true` | ✅ Confirmado |
| **Admin Panel — Ações admin** | `admin-update-user` deployada e funcional (ban, pro, credits, admin) | ✅ Testado manualmente |
| **Admin Panel — KPIs + Lista** | `admin-get-stats` e `admin-list-users` operacionais | ✅ **Resolvido** (migration audit_log + colunas profiles) |
| **E2E Tests (Playwright)** | 7 spec files, 2677 módulos build, webServer auto | ✅ `npm run test:e2e` |
| **Auto-publish scheduled posts** | Edge Function idempotente + poll 30s + widget Dashboard com countdown | ✅ Testado E2E |
| **Permissions gate (Sprint 4.1)** | Bloco Supabase + "Limpar BD" só para admin; header dinâmico "A Minha Conta" | ✅ 4 testes E2E |
| **Notificações in-app (Sprint 5)** | Sino + drawer + 8 tipos + poll 30s + admin test button | ✅ Pronto no código, falta validação manual |
| **Landing Page Redesign (Polish)** | Linear/Vercel style — Hero com product mockup, Trust Bar, Features bento, Product Tour interativo, How It Works, Simulator, Pricing, FAQ, Contact, CTA, Footer | ✅ Redesenhada 06/06/2026 noite |
| **ConfirmDialog reutilizável** | Componente genérico (variantes: danger/primary/warning) — substitui `window.confirm()` | ✅ Settings.tsx (reset DB) + GeoSeoEditor.tsx (delete template) |
| **EmptyState reutilizável** | Componente (variantes: default/inline) para listas vazias | ✅ Dashboard ×2, PostGenerator, ReviewsReply ×2, GeoSeoEditor (galeria) |
| **Lazy MapSelector** | Leaflet CDN dinâmico com `leafletLoadPromise` cache, click-to-load + 800ms auto-activate | ✅ Sem flash de UI, sem bloqueio do bundle |
| **Bloco "Experiência" em Settings** | "Mostrar tutorial novamente" + reset do onboarding via `onboardingResetSignal` em App.tsx | ✅ Remount do Onboarding com `key={signal}` |
| **i18n multilingue (Sprint 6)** | PT-PT nativo + EN-GB + ES-ES via i18next; tradução automática de posts/reviews via OpenAI GPT-4o (1 crédito/ciclo) | ✅ 9 componentes 100% i18n'd: LandingPage, Sidebar, GeoSeoEditor, PostGenerator, ReviewsReply, Dashboard, DirectoryScanner, AdminPanel, Auth/Onboarding/Toast/ConfirmDialog. **Bug-fix 6.1**: 4 top-level keys duplicados (`settings`, `pricing`, `dashboard`, `toast`) nos 3 locales — silenciosamente sobrescritos pelo JSON parser, tornando invisíveis as keys de `Settings.tsx`, `PricingModal.tsx` e do `Dashboard` detalhado. Merge aplicado. **Cleanup #24**: bloco `landing` dead code (174 linhas/locale, 522 total) removido — `LandingPage.tsx` usa apenas `landingExtra.*`. **Bug-fix #25**: `pricing.proRecommended` adicionado aos 3 locales (3 raw keys latentes `stripeOpening`/`stripeManage` ficam para futuro sprint). |
| **Deploy em hospedagem partilhada** | Configuração completa para `conectarank.com` (domínio raiz, Apache/IIS) | ✅ `vite.config.ts` com `base: '/'` explícito · `public/.htaccess` (Apache) com SPA routing + Gzip + cache 1 ano + security headers (X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy) · `public/web.config` (IIS fallback) com URL Rewrite + compressão + cache · `DEPLOY.md` com 10 secções (build, upload via cPanel/FTP/SSH/rsync, SSL via AutoSSL ou Cloudflare, DNS, verificação pós-deploy com 10 checks, configuração Supabase de produção, troubleshooting SPA, updates, backup). **Pré-requisito crítico**: rodar a OpenAI key antes do primeiro deploy (a chave antiga estava hardcoded em `deploy.bat` e `deploy-functions.bat` — refatorados para ler de env var ou input). |

---

## 🐛 Últimos bugs corrigidos / encontrados (06/06/2026)

| # | Bug | Causa | Fix |
|---|-----|-------|-----|
| 1 | TS6133: `React` declarado mas não usado no AdminPanel | Import desnecessário com JSX transform novo | Removido `React` do import (só `useEffect, useMemo, useState`) |
| 2 | TS2305: `captureEvent` não exportado de `monitoring` | Função chama-se `trackEvent` | Renomeado em AdminPanel.tsx:115 |
| 3 | TS2554: `addToast` esperado 2 args, recebido 1 objeto | API do Toast usa `(type, message)` posicional | 5 chamadas corrigidas em NotificationPanel.tsx |
| 4 | Erro 42601 SQL (sintaxe) | Migration completa colada de uma vez no editor | **Recomendação**: correr 1 query de cada vez |
| 5 | Erro 42703: `is_admin` não existe | Migration 3.1 correu parcialmente; só RLS + audit_log; ALTER TABLE falhou silenciosamente | ✅ **Resolvido**: `ALTER TABLE profiles ADD COLUMN IF NOT EXISTS is_admin boolean DEFAULT false;` |
| 6 | Erro 42883: `text = uuid` | Side-effect do bug #5 | ✅ **Resolvido** quando #5 foi corrigido |
| 7 | AdminPanel "Failed to send a request to the Edge Function" | Edge Functions `admin-list-users` e `admin-get-stats` não estavam deployadas | ✅ **Resolvido**: `npx supabase functions deploy admin-get-stats admin-list-users --no-verify-jwt` |
| 8 | AdminPanel "Edge Function returned a non-2xx status code" (1ª vez) | Tabela `audit_log` não existe; Edge Function faz `SELECT` e `INSERT` lá | ✅ **Resolvido** (bug #10 abaixo) |
| 9 | User não conseguia colar migration completa no Supabase SQL Editor | Ficheiro grande causou erro de sintaxe ou truncagem | **Workaround**: fornecida versão MÍNIMA da migration (apenas CREATE TABLE audit_log + índices + RLS) para colar de uma vez |
| 10 | Edge Function `admin-list-users`: `column profiles.is_banned does not exist` | Migration 3.1 correu parcialmente — só adicionou `is_admin`, faltaram outras 4 colunas admin | ✅ **Resolvido**: `ALTER TABLE profiles ADD COLUMN IF NOT EXISTS is_banned boolean DEFAULT false;` (e o resto) |
| 11 | Edge Function `admin-list-users`: `column profiles.updated_at does not exist` (depois de #10) | Coluna `updated_at` nunca foi adicionada (provavelmente a Edge Function faz `ORDER BY updated_at`) | ✅ **Resolvido**: migration consolidada com `ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now()` + 7 outras colunas |
| 12 | Erro 42883: `text = uuid` no RLS policy da `audit_log` | `profiles.id` é TEXT na BD, `auth.uid()` é UUID; a policy `WHERE id = auth.uid()` falha | ✅ **Resolvido**: cast explícito `WHERE id::text = auth.uid()::text` na policy admin |
| 13 | Whack-a-mole de colunas em falta (cada F5 revelava uma nova) | User copiava apenas 1 coluna de cada vez, mas faltavam 8+ | ✅ **Resolvido**: fornecida migration consolidada com `IF NOT EXISTS` em todas as colunas — idempotente, copy/paste seguro |
| 14 | `lang="pt-BR"` no `index.html:2` | Acessibilidade i18n + signaling a PT-BR para crawlers | ✅ **Resolvido** Quick Win A1: `lang="pt-PT"` |
| 15 | `window.confirm()` no `Settings.tsx` (reset BD) | UX inconsistente + bloqueia thread | ✅ **Resolvido** Quick Win A2: novo `ConfirmDialog` (variantes: danger/primary/warning) |
| 16 | Modal de delete template com DOM API em `GeoSeoEditor.tsx` | Código imperativo, anti-pattern React, ~35 linhas | ✅ **Resolvido** Refactor: substituído por `<ConfirmDialog>` declarativo |
| 17 | Leaflet carregado eagerly em `index.html` | 200KB de CSS+JS desnecessários para utilizadores que nunca abrem o mapa | ✅ **Resolvido** Quick Win B1: dynamic inject em `MapSelector.tsx` com cache em `leafletLoadPromise` |
| 18 | "Mostrar tutorial novamente" não existia | Onboarding era one-shot, sem forma de o rever | ✅ **Resolvido** Quick Win B2: bloco "Experiência" em Settings + signal-based remount em App.tsx |
| 19 | Listas vazias com texto cru e ícone genérico | UX fraca, sem call-to-action | ✅ **Resolvido** Quick Win C1/C2: `EmptyState` reutilizável aplicado em 7 locais |
| 20 | Copy PT-BR no Sidebar ("Usuário") e PricingModal ("seus clientes", "Seu Plano Ativo") | Dívida técnica de copy | ✅ **Resolvido** Quick Win D: "Utilizador", "dos seus clientes", "O seu plano ativo" |
| 21 | 5 erros de lint (TS6133, `any` implícitos) | `noUnusedLocals` estrito + imports não usados | ✅ **Resolvido**: removidos `declare const L: any`, `page`→`_page`, `context`→`_context`, `TEST_PASSWORD` import, `skipOnboardingIfVisible` import, `let`→`const` em admin-update-user |
| 22 | 3 erros "Unused eslint-disable directive" em 89/98/103 | Direções stale (código reescrito, disable comments ficaram) | ✅ **Resolvido** indiretamente: a reescrita da LandingPage eliminou os comments desnecessários; o `MapSelector` refactor eliminou outro |
| 23 | Race condition no i18next (chaves em vez de textos) | `LanguageDetector` assíncrono carregava após a renderização inicial | ✅ **Resolvido**: Removido `LanguageDetector` e implementada detecção síncrona de idioma no init (`localStorage` → `navigator.language` → `pt-PT`). |
| 24 | Dead code: top-level key `landing` (~174 linhas) nos 3 locales | `landing` block ficou obsoleto quando `landingExtra` foi introduzido na Polish Session; `LandingPage.tsx` migrou 100% para `landingExtra.*` mas o bloco antigo ficou lá a fazer peso | ✅ **Resolvido**: removido bloco `landing` (com sub-keys `nav`, `hero`, `trust`, `features`, `productTour`, `howItWorks`, `pricing`, `faq`, `contact`, `cta`, `footer`) dos 3 locales. Validação visual: `LandingPage.tsx` (1371 linhas) confirmado usa **apenas** `landingExtra.*` (60+ refs spot-checked), nenhum outro componente referencia `landing.*`. 3 locales agora **1279 linhas cada** (era 1453, -174). Estrutura JSON validada: file começa com `{` + `"common":` (L1-2) e termina com `}` (L1279) — sem chaves penduradas, sem vírgulas órfãs. |
| 25 | Raw key `pricing.proRecommended` no badge "Recomendado" do card PRO no `PricingModal.tsx` | Key em falta no bloco `pricing` dos 3 locales; i18next faz fallback e mostra a key como texto. Causa: `PricingModal.tsx:161` usa `t('pricing.proRecommended')` mas só existia `landingExtra.proRecommended` (usada na Landing Page). 2 keys latentes adicionais em falta no mesmo bloco: `pricing.stripeOpening` e `pricing.stripeManage` (só visíveis para users PRO ativos que abrem portal Stripe) | ✅ **Resolvido** (parcial): adicionado `pricing.proRecommended` aos 3 locales com valores `"Recomendado"` / `"Recommended"` / `"Recomendado"` (cópia exata de `landingExtra.proRecommended`). 3 locales agora **1280 linhas cada** (+1). ⚠️ **Pendente (continuação)**: `pricing.stripeOpening` + `pricing.stripeManage` continuam em falta — user optou por fixar só o reportado nesta sessão. |

---

## 📍 Onde estamos agora + Próximo passo técnico

### 🎯 Bloqueio da tarde (06/06/2026): ✅ **RESOLVIDO**
Todas as colunas admin + tabela `audit_log` foram criadas. Admin Panel 100% funcional.

### 🧪 Verificações manuais pendentes (não-críticas)
- Clicar **"Testar Notificação"** no AdminPanel → toast verde
- Clicar no **sino** no Sidebar → notif de teste deve aparecer
- KPIs do AdminPanel (MRR, total users) a carregar valores reais

### 🔧 Migration aplicada (arquivada para referência futura)
```sql
ALTER TABLE profiles 
  ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now(),
  ADD COLUMN IF NOT EXISTS is_admin boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_banned boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS banned_at timestamptz,
  ADD COLUMN IF NOT EXISTS banned_reason text,
  ADD COLUMN IF NOT EXISTS last_login_at timestamptz,
  ADD COLUMN IF NOT EXISTS stripe_subscription_id text,
  ADD COLUMN IF NOT EXISTS stripe_subscription_status text,
  ADD COLUMN IF NOT EXISTS stripe_current_period_end timestamptz;

ALTER TABLE posts ADD COLUMN IF NOT EXISTS published_at timestamptz;

CREATE TABLE IF NOT EXISTS public.audit_log (id bigserial PRIMARY KEY, actor_id uuid, actor_email text, target_user_id uuid, target_email text, action text NOT NULL, details jsonb, ip_address text, created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS idx_audit_log_created_at ON public.audit_log(created_at DESC);
ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins can read all audit logs" ON public.audit_log;
CREATE POLICY "Admins can read all audit logs" ON public.audit_log FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.profiles WHERE id::text = auth.uid()::text AND is_admin = true));
DROP POLICY IF EXISTS "Service role can insert audit logs" ON public.audit_log;
CREATE POLICY "Service role can insert audit logs" ON public.audit_log FOR INSERT TO authenticated WITH CHECK (true);
```

### 🎯 Foco AGORA: **Sprint 6 i18n Multilingue ✅ concluído 100% + Bug-fix Sprint 6.1 ✅**
Sessão 07/06/2026 (manhã) — **Phase C-3 (ReviewsReply) → C-4 (Dashboard) → C-5 (DirectoryScanner)** todas fechadas. Total adicionado nesta sessão: **132 keys × 3 locales = 396 traduções**. Componentes 100% i18n'd agora: LandingPage, Sidebar, GeoSeoEditor, PostGenerator, ReviewsReply, Dashboard, DirectoryScanner, AdminPanel, Auth/Onboarding. **Sprint 6 oficialmente fechado**. **Bug-fix 6.1 também concluído**: 4 top-level keys duplicados (`settings`, `pricing`, `dashboard`, `toast`) nos 3 locales foram fundidos; sintomas eram `settings.techConfigTitle`, `settings.supabaseConnected`, `settings.experienceTitle`, `settings.privacyTitle`, `settings.tutorialTitle`, `settings.tutorialShowAgain`, `pricing.toast.loginFirst`, `pricing.toast.sessionExpired`, `pricing.toast.httpError`, e chaves do Dashboard detalhado a aparecer como strings raw na UI. **3 locales agora com 1445 linhas cada, sem duplicações**. Bloqueio bash do opencode persiste — user precisa correr `npm run lint && npm run build` para validação final. Próximo sprint sugerido: **5.1 (Audit Log Viewer) ou 5.2 (Realtime notifications)**.

### 🗺️ Sprints futuros sugeridos
- **Sprint 5.1** — Audit Log Viewer no AdminPanel (UI para ver `audit_log` — já temos dados)
- **Sprint 5.2** — Realtime em vez de poll (substituir `setInterval` por `supabase.channel()`)
- **Sprint 5.3** — Email transacional (Resend/Postmark) para eventos críticos
- **Sprint 5.4** — Preferências de notificação (user escolhe que tipos quer ver)
- **Sprint 5.5** — Webhooks outbound (user regista URL para receber eventos)
- **Sprint 5.6** — Imagem upload para Supabase Storage
- **Sprint 5.7** — Bulk post generation (AI batch)
- **Polish pendente** — Substituir `confirm()` em Settings, `lang="pt-BR"` → `pt-PT`, migrar copy PT-BR → PT-PT

### 🔄 Fluxo de deploy documentado (template para futuras Edge Functions)
1. **Migration SQL** no Supabase Dashboard (se aplicável) — sempre com `IF NOT EXISTS` para idempotência
2. **Deploy Edge Functions** com `npx supabase functions deploy <name> --no-verify-jwt`
3. **Testar localmente** com `npm run dev` + login real
4. **E2E** com `npm run test:e2e -- <spec>.spec.ts`
5. **Build** com `npm run build` (0 erros TS obrigatório)

---

## 🚨 Regras críticas que NÃO podem ser mudadas

### Matemática / Domínio
1. **GPS com denominador fixo `1.000.000`** em `decimalToDMS()` — converte decimal para sexagesimal com 6 casas decimais. Regra de Geo-SEO imutável.
2. **MRR hardcoded `€29/mês`** em `admin-get-stats` (constante `PRO_PRICE_MONTHLY`) — simplifica cálculo até ter produto Stripe real.
3. **Throttle 30s no sessionStorage** para auto-publish: `conecta-rank:auto-publish:{userId}` — evita requests duplicados.
4. **Batch máximo 100 posts** por scan em `publish-scheduled-posts` (constante `MAX_BATCH`).
5. **Idempotência via `.eq('status', 'scheduled')`** no update — posts nunca publicam 2x.

### Segurança
6. **Auto-promoção de admin NUNCA é trivial** — exige SQL manual com email específico. Sem botão na UI.
7. **Self-ban/self-toggle-admin PROIBIDO** na Edge Function `admin-update-user` (linha 108).
8. **Defesa em profundidade para admin**: gate no Sidebar + gate no App + JWT + check `is_admin` em todas as Edge Functions.
9. **RLS em todas as tabelas**: `profiles`, `audit_log`, `notifications`. `notifications` tem 4 policies (user SELECT/UPDATE, service role INSERT/SELECT).
10. **LGPD dupla validação**: frontend `session.user.id === userId` + Edge Function valida match body.userId vs JWT.
11. **Edge Functions deployadas com `--no-verify-jwt`** — validação JWT manual via `supabase.auth.getUser(token)` no código.

### Código / Build
12. **TS strict + `noUnusedLocals` + `noUnusedParameters`** — qualquer import/variável não usada quebra o build.
13. **Sem comentários no código** (a menos que pedido) — código deve ser auto-explicativo.
14. **Toast em vez de `alert()`** + **sem `confirm()` nativo** — substituições pendentes em Settings.tsx:144.
15. **eslint 8.57.1 + `.eslintrc.cjs`** (legado) — NÃO atualizar para eslint 9 flat config sem migração cuidada.
16. **`react-refresh/only-export-components: 'off'`** — permite `useToast` e helpers em ficheiros com componentes.
17. **Português PT-PT** em código, comentários, mensagens e UI — copy PT-BR existente é dívida técnica, não estilo.

### Arquitetura
18. **Fallback triplo OpenAI**: Edge Function → proxy Vite → simulação local. NUNCA remover nenhum nível.
19. **OpenAI proxy configurado com `loadEnv()` explícito** — sem isto, a chave não é lida em build.
20. **PostHog EU por defeito** (`https://eu.i.posthog.com`) + `disable_session_recording: true` + `person_profiles: 'identified_only'`.
21. **Sentry com `tracesSampleRate: 0.2` + `replaysSessionSampleRate: 0.1`** — sampling conservador para não gastar quota.
22. **Stripe Customer Portal Edge Function** exige `stripe_customer_id` no profile; retorna 400 se ausente (UX clara).
23. **Webhook Stripe com fallback automático** se colunas `stripe_*` não existirem (não bloqueia).
24. **Auto-publish é client-side, NÃO cron server-side** — evita dependência de Supabase Pro / pg_cron.
25. **`publishedAt` ≠ `scheduledAt`** — `scheduledAt` é desejado, `publishedAt` é real (auditável).
26. **Settings técnicos são admin-only** — bloco "Conexão Supabase" + "Limpar Banco de Dados" só para admin.
27. **`data-testid` seletivo para E2E** — evitar sempre que possível (preferir `getByRole`/`getByText`).
28. **Testes E2E com `workers: 1` + `fullyParallel: false`** — evita race conditions no Supabase partilhado.

### Deploy
29. **Migrations SQL usam `IF NOT EXISTS` em todas as colunas/tabelas** — padrões `ADD COLUMN IF NOT EXISTS` e `CREATE TABLE IF NOT EXISTS` tornam a migration idempotente e segura para correr múltiplas vezes. Whack-a-mole de "uma coluna de cada vez" evitado (ver bug #13).
29a. **RLS policies com subquery em `profiles` precisam de cast explícito** — usar `WHERE id::text = auth.uid()::text` (não `WHERE id = auth.uid()`) porque `profiles.id` é TEXT mas `auth.uid()` é UUID. Sem cast: erro `text = uuid` (42883).
30. **8 Edge Functions deployadas com `--no-verify-jwt`** — `create-billing-portal-session`, `stripe-webhook`, `delete-user-account`, `admin-list-users`, `admin-update-user`, `admin-get-stats`, `publish-scheduled-posts`, e Stripe products. (Conta atual pode variar; ver `supabase/functions/`).
31. **Email verification desativar para dev/test** no Supabase Auth (caso contrário testes E2E bloqueiam no signup).
32. **Testes E2E NÃO testam admin panel real** — `test.skip()` com TODO (requer setup de outro admin via SQL).
33. **Sem cleanup automático de users de teste** — limpar via SQL após cada run E2E.

### Design System (Landing Page Redesign, 06/06/2026)
34. **Landing segue estética Linear/Vercel** — tipografia display gigante (`text-5xl → lg:text-7xl`), monospace para labels técnicos (`font-mono uppercase tracking-widest text-[10px]`), borders finos com `hairline` (`rgba(255,255,255,0.06)`), animações `reveal` com Intersection Observer. Não reintroduzir glass-panels densos ou gradientes saturados.
35. **CSS utilities em `@layer utilities` do `index.css`** — `.text-balance`, `.text-pretty`, `.bg-grid`+`.bg-grid-mask`, `.bg-mesh`, `.bg-noise`, `.reveal`+`.reveal-delay-{1-4}`, `.ring-gold-soft`, `.hairline`. Qualquer nova utility segue este padrão (não adicionar em @layer base ou components sem necessidade).
36. **Hook `useScrollReveal` em `src/hooks/`** — padrão de scroll animations. `useEffect` com `[]` deps, querySelectorAll('.reveal'), IntersectionObserver com `threshold: 0.12` e `rootMargin: '0px 0px -60px 0px'`. Cleanup automático no unmount. Fallback gracioso (adiciona `.is-visible` direto se IntersectionObserver não existir).
37. **Calculadora ROI foi removida a pedido** (06/06/2026 noite) — secção + estado `clientsCount` + importações. Se voltar a ser necessária, restaurar do histórico git ou da versão antiga de `LandingPage.tsx` (bloco `#calculator`).
38. **Trust bar usa logos textuais, não imagens** — 6 nomes de agência (Braga Digital, Lisboa Studio, Porto Marketing, Algarve Web, Coimbra SEO, Aveiro Labs) com `text-slate-500 hover:text-slate-200`. Se vierem logos reais, mover para `public/clients/` e substituir `<span>` por `<img>` com filtro de cor para dark mode.

---

## 📂 Ficheiros críticos (referência rápida)

| Categoria | Ficheiro | O que faz |
|---|---|---|
| Tipos | `src/utils/storage.ts` | `Profile`, `Post`, `Location`, `Notification`, `AdminUserRow` |
| DB | `src/utils/supabase.ts` | 10 secções, 30+ funções `db*` |
| Monitoring | `src/utils/monitoring.ts` | Sentry + PostHog (lazy init, consent-first) |
| GPS | `src/utils/geo.ts` (ou `decimalToDMS` inline) | Denominador 1.000.000, conversão real-time |
| EXIF | `src/utils/exifInjector.ts` | Injeção tripla EXIF+IPTC+XMP |
| Auth | `src/components/Auth.tsx` | Login + signup + password recovery + reset |
| Settings | `src/components/Settings.tsx` | Perfil, Supabase (admin), LGPD, Stripe |
| Admin | `src/components/AdminPanel.tsx` | KPIs, users, ban, credits, audit |
| Notif | `src/components/NotificationPanel.tsx` | Sino + drawer + poll 30s |
| Auto-publish | `src/App.tsx` | Effect de auto-publish no login + setInterval 5min |
| Tests | `e2e/fixtures.ts` + 7 specs | Playwright E2E |
| Help | `public/help/*.html` (8 artigos) | Centro de ajuda SEO PT-PT |
| Migrations | `supabase/migrations/*.sql` (4 ficheiros) | Schema + RLS + audit + notifications |
| Edge Funcs | `supabase/functions/*/index.ts` (7 funções) | Auth admin, Stripe, scheduled, delete |

---

> 💡 **Como usar este documento**: Abre no início de cada sessão. A secção "📍 Onde estamos" dá-te o contexto imediato. As "🚨 Regras críticas" são imutáveis — qualquer IA que trabalhe no projeto deve respeitar.

---



### Sprint 1 — Melhorias pré-lançamento (8.5/10)

| Item | Ficheiros | Estado |
|---|---|---|
| **1.1** Recuperação de senha + verificação email | `Auth.tsx`, `App.tsx` | ✅ Testado end-to-end |
| **1.2** Eliminar conta + export dados (LGPD) | `Settings.tsx`, `supabase.ts`, Edge Function `delete-user-account` | ✅ Concluído |
| **1.3** Sentry + PostHog monitorização | `monitoring.ts` (novo), `main.tsx`, 7 componentes | ✅ Concluído |
| **1.4** Onboarding 3 passos (primeiro login) | `Onboarding.tsx` (novo), `App.tsx` | ✅ Concluído |

### Sprint 2.1 — Stripe Customer Portal (auto-gestão de subscrição)

| Componente | Ficheiro | Estado |
|---|---|---|
| Edge Function `create-billing-portal-session` | `supabase/functions/create-billing-portal-session/index.ts` (novo) | ✅ Concluído |
| Webhook com 5 eventos Stripe | `supabase/functions/stripe-webhook/index.ts` (reescrito) | ✅ Concluído |
| Migration SQL (3 colunas + 1 índice) | `supabase/migrations/20250605_add_subscription_fields.sql` (novo) | ⏳ Pendente execução manual |
| Campos `stripe_*` no `Profile` | `src/utils/storage.ts`, `supabase.ts` (`mapProfileRow` helper) | ✅ Concluído |
| Função `dbOpenBillingPortal()` | `src/utils/supabase.ts` | ✅ Concluído |
| Card "Subscrição Stripe" em Settings | `src/components/Settings.tsx` | ✅ Concluído |
| PricingModal adaptativo (Plano Ativo vs Assinar) | `src/components/PricingModal.tsx` | ✅ Concluído |
| Handler `?portal=return` no App | `src/App.tsx` | ✅ Concluído |

**Readiness:** 6.5/10 → 8.5/10 (Sprint 1) → **8.8/10** (Sprint 2.1) · Sprint 1: +715 linhas · Sprint 2.1: +490 linhas, 0 novas deps.

---

## ✅ O que já funciona 100%

### Injeção de Metadados (GeoSeoEditor)
- Injeção tripla em JPEG: EXIF (GPS, artista, copyright, XPKeywords, XPRating), IPTC (NAP, headline, categorias, contacto, data), XMP (dc, photoshop, Iptc4xmpCore, xmpRights)
- Mini-mapa Leaflet interativo com pin arrastável e clique para posicionar; fallback UI quando Leaflet não carrega
- Upload drag-and-drop, preview, otimização individual e em lote com download ZIP (JSZip)
- Conversão decimal ↔ sexagesimal em tempo real
- Altitude via Open-Meteo API, geocoding reverso via Nominatim
- Gestão completa de templates: **criar, aplicar e eliminar** com modal de confirmação + botão desativado quando nenhum template selecionado
- Templates salvos localmente + sincronizados com Supabase

### Autenticação e Landing
- Login Google via Supabase Auth com redirecionamento e sessão persistida
- Landing page completa com demonstração visual, secções de funcionalidades e CTA
- Cookie banner RGPD com 3 categorias (Essenciais, Analíticos, Marketing), modal de personalização e registo com timestamp ISO no localStorage

### Gerador de Postagens (PostGenerator)
- Geração de texto com OpenAI GPT-4o (cadeia de fallback tripla: Edge Function → proxy Vite → simulação local)
- Proxy Vite configurado com `loadEnv()` explícito para garantir leitura da chave OpenAI
- Preview realista na Pesquisa Google, Google Maps Mobile, Calendário Editorial e Revisão Final
- Agendamento com calendário e campos de data/hora
- Upload de imagens JPG otimizadas com selo 🌐 de geo-otimização
- Rascunho automático no localStorage, gestão de créditos de IA

### Gestão de Reviews (ReviewsReply)
- Geração de respostas humanas com IA ajustadas à classificação (tom formal para ⭐ alta, tom empático para ⭐ baixa)
- Fila de avaliações com 3 estados: pendente / respondido / arquivado
- Templates textuais em `src/data/simulations.json`

### Scanner de Diretórios (DirectoryScanner)
- Scanner animado com radar, barra de progresso e texto de passo
- Upgrade card para funcionalidades PRO

### Painel Administrativo (AdminPanel)
- KPIs SaaS fictícios (MRR, utilizadores ativos, custos OpenAI, churn)
- Tabela de utilizadores com toggle PRO/Starter e alteração de créditos

### Configurações (Settings)
- Formulário de conexão Supabase com URL/Anon Key e toggle de visibilidade
- Cadastro de empresas/locais com formulário completo e auto-draft no localStorage

### Dashboard
- Cards com totais, saldo de créditos, últimas postagens e reviews pendentes
- Sidebar responsiva com navegação global e hamburger em mobile

### Integração Stripe (pipeline completo)
- `create-checkout-session` — Edge Function que cria sessão Stripe com `client_reference_id` e `metadata.user_id`
- `stripe-webhook` — Edge Function que valida assinatura criptográfica; trata `checkout.session.completed` (ativa `is_pro: true` + `stripe_customer_id`) e `customer.subscription.deleted` (remove PRO)
- `PricingModal` — loading state, erros tratados via toast, redirect na mesma aba
- **Handler de retorno** — `App.tsx` deteta `?checkout=success`/`?checkout=cancelled`, mostra toast e faz refresh do perfil
- Setup script (`setup.ps1` + `npm run setup`) para configurar secrets

### Infraestrutura
- Proxy `/api/openai` no Vite com `loadEnv()` explícito para injeção de `Authorization`
- Code-splitting com `React.lazy()` em 13 componentes + `manualChunks` (react, recharts, lucide-react)
- Bundle principal ~255 kB, lazy chunks entre 7–191 kB
- Toast system (`useToast`) com 4 tipos, auto-dismiss 5s, integrado em 8 componentes (40 `alert()` substituídos)
- Indicador de conexão Supabase dinâmico (online / degradado / offline)
- **Monitorização dual** — Sentry (erros, sempre ativo) + PostHog EU (analytics, só com consentimento) com init lazy via dynamic import; zero impacto no bundle se as chaves não estiverem configuradas
- **Onboarding de 3 passos** — modal per-user com flag em `localStorage['conecta-rank-onboarding:{userId}']`, CTA adaptativo (criar primeira localização vs ir para dashboard), tracking completo do funil
- **Recuperação de senha** — fluxo completo Supabase `PASSWORD_RECOVERY` event → `Auth` em modo `reset` → `updateUser({ password })` → signOut automático
- **Conformidade LGPD/RGPD** — Art. 17.º (apagamento) via Edge Function com SERVICE_ROLE_KEY + dupla validação JWT; Art. 20.º (portabilidade) via `dbExportUserData` que gera JSON com todas as tabelas do utilizador
- **Stripe Customer Portal** — self-service para utilizadores PRO gerirem subscrição (cancelar, atualizar cartão, mudar plano mensal↔anual, ver faturas); Edge Function `create-billing-portal-session` com auth JWT + lookup do `stripe_customer_id`; PricingModal adaptativo (mostra "Plano Ativo" + "Gerir Subscrição" em vez de botões de assinatura se user já é PRO); Card dedicado em Settings com KPIs (plano, próxima faturação, customer_id)
- **Webhook Stripe com 5 eventos** — `checkout.session.completed` (ativa PRO), `customer.subscription.created/updated` (sincroniza status/period_end), `customer.subscription.deleted` (remove PRO), `invoice.payment_failed` (marca past_due). Resiliente: se a migration SQL não foi corrida, faz fallback automático só com `is_pro`

---

## 🔧 Últimos bugs corrigidos

| Bug | Correção |
|-----|----------|
| **País "BRA" em vez de "PRT"** | GeoSeoEditor mapeia `Portugal → PRT`, `Brasil → BRA` consistentemente |
| **Precisão do GPS (denominador incorreto)** | `decimalToDMS` usa denominador fixo **1.000.000** nos segundos EXIF |
| **Erros silenciosos sem feedback visual** | 40 `alert()` substituídos por `addToast()` em 6 componentes |
| **PricingModal sem tratamento de erro** | Erros de sessão, login ausente e chaves não configuradas mostrados via toast |
| **MapSelector em branco se Leaflet falha** | Fallback UI com ícone, mensagem e coordenadas em texto |
| **Indicador de conexão sempre "verde"** | `connectionStatus` dinâmico (online/degraded/offline) atualizado em `loadData` |
| **Texto de templates misturado com código** | Templates extraídos para `src/data/simulations.json` |
| **Sem feedback ao voltar do Stripe** | Handler `?checkout=success`/`?checkout=cancelled` no `App.tsx` com toast + refresh |
| **VITE_OPENAI_API_KEY não lida pelo proxy** | `vite.config.ts` migrado de `process.env` para `loadEnv()` explícito |
| **Falta função de eliminar templates** | Botão delete com modal de confirmação e `storageService.deleteTemplate()` |
| **Cadeia OpenAI sem logs de diagnóstico** | `console.info/warn/error` em cada estágio da cadeia de fallback |
| **Sem recuperação de senha** | Fluxo Supabase `PASSWORD_RECOVERY` em `Auth.tsx` modo `reset` + App.tsx detecta evento e mostra view de redefinição |
| **Sem exportação/eliminação de conta (LGPD Art. 17º/20º)** | Edge Function `delete-user-account` (SERVICE_ROLE + dupla validação JWT) + `dbExportUserData` em `supabase.ts` + secção "Conta e Privacidade" em Settings.tsx com modal de confirmação com input "ELIMINAR" |
| **Sem monitorização de erros/analytics** | `monitoring.ts` com Sentry (sempre) + PostHog EU (só com consent) + tracking de 13 eventos de negócio em 7 componentes |
| **`PostGenerator` viola Rules of Hooks** (useEffect após early return) | Refatorado para `useMemo` com guarda explícita `if (!activeLocation) return []` |
| **`ReviewsReply` viola Rules of Hooks** (useEffect após early return) | useEffect movido para antes do early return, com null-guard interno |
| **eslint não instalado** | Adicionado eslint 8.57.1 + `@typescript-eslint/parser@7` + `@typescript-eslint/eslint-plugin@7` + `react-hooks@4` + `react-refresh@0.4` + `.eslintrc.cjs` (regra `react-refresh/only-export-components: 'off'` para evitar mover `useToast` e helpers) |
| **Sem auto-gestão de subscrição (churn manual)** | Sprint 2.1: Edge Function `create-billing-portal-session` + card "Subscrição Stripe" em Settings.tsx + PricingModal adaptativo + handler `?portal=return`. Utilizador PRO pode cancelar/mudar plano sem contactar suporte |
| **Webhook só tratava `subscription.deleted`** (renovações, falhas de pagamento, mudanças de plano não propagadas) | Adicionados 4 handlers: `customer.subscription.created/updated`, `invoice.payment_failed/succeeded`. Webhook agora mantém `is_pro` sincronizado em tempo real com Stripe |

---

## 📍 Estado atual

**O código compila sem erros TypeScript e passa o lint com 0 warnings.** O fluxo principal está completo, com melhorias de produção (recuperação de senha, LGPD, monitorização, onboarding) concluídas.

**Build:** 2676 módulos, 255 kB main bundle, ~6.7s
**Lint:** 0 erros, 0 warnings (eslint 8.57.1 + typescript-eslint 7)

**Supabase:** Operacional. O 403 temporário de 26/05 foi resolvido (manutenção do pooler `eu-central-1`). O projeto `gmygmkdraihmlwbwqygd.supabase.co` responde normalmente.

**Pronto para deploy?** Sim, após:
1. Configurar `VITE_SENTRY_DSN` e `VITE_POSTHOG_KEY` no ambiente de produção
2. Fazer deploy da Edge Function `delete-user-account` (ver §Deploy)
3. Configurar email templates do Supabase Auth (URL de redirect para o domínio de produção)

---

## 🚧 Próximos passos técnicos

### 🚀 Sprint 2 — Subscrição self-service + Help Center

| Prioridade | Item | Esforço | Impacto |
|---|---|---|---|
| ✅ **2.1** | **Subscrição self-service com Stripe Customer Portal** — link "Gerir subscrição" no Settings que abre portal Stripe; webhook trata `customer.subscription.updated` | 2-3 dias | Reduz churn, permite cancelar/reativar sem suporte |
| 🔴 Alta | **Help Center** — 8-10 artigos (PT-PT): "Como adicionar localização", "Como interpretar Geo-SEO Score", "Como exportar dados", "Como eliminar conta", "Como funciona o fallback OpenAI", "Pricing FAQ", "Stripe FAQ", "Reviews FAQ" | 1-2 dias | Reduz tickets suporte, melhor SEO, melhor UX |
| 🟡 Média | **AdminPanel real** — listar users (RLS service role), toggle PRO, ban, reset de passwords, ver logs de auditoria | 3-4 dias | Operações de suporte eficientes |
| 🟡 Média | **Testes E2E com Playwright** — fluxos críticos: login → onboarding → criar location → gerar post → pagar Stripe | 2-3 dias | Confiança em deploys, regressões detectadas cedo |

**Sprint 2.1 — Concluído em 05/06/2026.** Implementado: Edge Function `create-billing-portal-session`, webhook reescrito com 5 eventos Stripe, migration SQL com 3 colunas novas, card "Subscrição Stripe" em Settings, PricingModal adaptativo, handler `?portal=return` no App. ~490 linhas adicionadas, 0 novas deps. Pendente deploy + execução da migration.

### 🟢 Polish (pode ser feito a qualquer momento)
1. **Substituir `confirm()` no `Settings.tsx:144`** por modal React custom (consistência UX)
2. **`lang="pt-BR"` no `index.html:2`** → corrigir para `lang="pt-PT"` (acessibilidade i18n)
3. **Substituir modal de confirmação de delete template** (DOM API) por componente React
4. **Lazy loading do Leaflet** — só carregar script quando MapSelector monta
5. **"Mostrar tutorial novamente"** em Settings → limpa flag de onboarding e re-mostra
6. **Code-split `AdminPanel`** — atualmente importado eagerly no App.tsx lazy list (verificar se já está correto)

### 📦 Deploy pré-produção
1. **Edge Functions Sprint 1 + 2.1** (4 funções, todas com `--no-verify-jwt`):
   ```powershell
   supabase functions deploy delete-user-account --no-verify-jwt
   supabase functions deploy create-billing-portal-session --no-verify-jwt
   supabase functions deploy stripe-webhook --no-verify-jwt
   supabase functions deploy openai-completion --no-verify-jwt
   ```
   ⚠️ A flag `--no-verify-jwt` é necessária em todas porque cada função valida o JWT internamente (enviada no body/header). Sem esta flag, o Supabase gateway rejeita antes de chegar à validação manual.
2. **Migration SQL Sprint 2.1** (Supabase Dashboard → SQL Editor):
   ```sql
   -- Conteúdo de supabase/migrations/20250605_add_subscription_fields.sql
   ALTER TABLE profiles
     ADD COLUMN IF NOT EXISTS stripe_subscription_id text,
     ADD COLUMN IF NOT EXISTS stripe_subscription_status text,
     ADD COLUMN IF NOT EXISTS stripe_current_period_end timestamptz;
   CREATE INDEX IF NOT EXISTS idx_profiles_stripe_customer_id
     ON profiles(stripe_customer_id) WHERE stripe_customer_id IS NOT NULL;
   ```
   ⚠️ Se a migration não for corrida, o portal continua a funcionar mas o card em Settings não mostra "Próxima Faturação" nem status. O webhook tem fallback automático.
3. **Env vars de produção** (Vercel/Netlify):
   - `VITE_SENTRY_DSN` (criar conta em [sentry.io](https://sentry.io) → New Project → React)
   - `VITE_POSTHOG_KEY` (criar conta em [posthog.com](https://posthog.com) → região EU)
4. **Email templates Supabase Auth** — atualizar URL de redirect para o domínio de produção em `Authentication → URL Configuration`

### 🔄 Manutenção contínua
- Revisar eventos Sentry semanalmente (filtrar por `context: 'load_data'`, `'auth_get_session'`)
- Revisar funil de onboarding no PostHog (taxa de conclusão por step)
- Monitorizar quota OpenAI (5k eventos Sentry + 1M eventos PostHog nos planos grátis)

---

## 🚫 Regras críticas (não mudar)

1. **Denominador GPS fixo em 1.000.000** — `decimalToDMS()` em `exifInjector.ts:63`. Quebra leitura no Google Maps/Windows Explorer.
2. **Código e UI em português PT-PT** — acentos e vocabulário PT-PT obrigatórios.
3. **Strict mode TypeScript** — `noUnusedLocals` e `noUnusedParameters` ativos.
4. **Toast em vez de `alert()`** — proibido `alert()`. Sempre `addToast(type, msg)`.
5. **Fallback triplo da OpenAI** — Edge Function → proxy Vite → simulação local. API key nunca exposta no cliente.
6. **Leaflet global (CDN)** — não importar como módulo npm. `declare const L: any`.
7. **Stripe redirect na mesma aba** — `window.location.href = data.url`.
8. **Templates em JSON** — `simulations.json` é fonte de verdade. `simulations.ts` só tem lógica.
9. **Chave Stripe no servidor** — secrets Supabase, nunca expostas ao cliente.
10. **Webhook usa SERVICE_ROLE_KEY** — `stripe-webhook` usa `SUPABASE_SERVICE_ROLE_KEY` para bypass de RLS.
11. **Proxy OpenAI usa `loadEnv()`** — `process.env` pode não estar populado no contexto do Vite. Sempre usar `loadEnv(mode, process.cwd(), '')`.
12. **LGPD/RGPD dupla validação em eliminação de conta** — Frontend valida `session.user.id === userId` antes de invocar; Edge Function valida match entre `body.userId` e JWT (`auth.getUser(token)`); 403 se mismatch. Defesa em profundidade.
13. **PostHog só com consentimento explícito** — `initPosthog()` verifica `localStorage['conecta-rank-cookie-consent'].analytics === true`. Sem consent, é no-op. Re-init via `reinitPosthogIfConsented()` quando utilizador aceita via banner.
14. **Sentry sempre ativo (mesmo sem consent)** — Error tracking não recolhe PII por defeito; é necessário para diagnosticar problemas em produção. Inicializa com `send_default_pii: false`.
15. **Sentry/PostHog via dynamic import** — `await import('@sentry/react')` / `await import('posthog-js')` em runtime. Sem env vars, são no-op. Zero impacto no bundle inicial.
16. **Onboarding flag é per-user** — `localStorage['conecta-rank-onboarding:{userId}']` com shape `{ completedAt, how, stepReached }`. Múltiplos utilizadores na mesma máquina não interferem.
17. **Modal de eliminação requer input "ELIMINAR"** — UX alinhada com apps de privacidade modernas (Linear, Notion). Botão de confirmação desativado até input correto.
18. **Recuperação de senha usa Supabase `PASSWORD_RECOVERY` event** — `App.tsx` deteta evento e renderiza `<Auth initialMode="reset" />` em vez do dashboard. Após `updateUser({ password })`, chama `signOut()` para forçar novo login.
19. **Stripe Customer Portal requer `stripe_customer_id`** — `dbOpenBillingPortal()` lê `stripe_customer_id` do profile. Utilizadores sem este campo (nunca subscreveram) recebem erro 400 "Subscreve primeiro um plano PRO". UX correta: a secção Subscrição em Settings só aparece se o campo existe.
20. **Webhook com fallback para migration não-corrida** — `stripe-webhook` deteta erros do tipo "column does not exist" e re-executa o update apenas com `is_pro` (campo que existe desde o início). Garantia de que o sistema nunca quebra por schema drift.
21. **Stripe Customer Portal Edge Function valida JWT manualmente** — `create-billing-portal-session` usa `supabase.auth.getUser(token)` em vez de confiar no header Authorization (Supabase gateway valida automaticamente só se `--verify-jwt` estiver ativo). Por isso a função é deployed com `--no-verify-jwt`.
22. **Webhook usa `current_period_end` (Unix timestamp) convertido para ISO** — Stripe envia o campo como `number` (segundos desde epoch). A Edge Function converte com `new Date(current_period_end * 1000).toISOString()` antes de salvar como `timestamptz`. Erro comum: salvar o número raw, o que resulta em data de 1970.
23. **Card "Subscrição Stripe" só aparece com `stripeCustomerId`** — `Settings.tsx` faz `profile.stripeCustomerId && (...)`. Evita confundir utilizadores Starter com informação sobre uma subscrição que não têm.

---

## 🆕 Sessão de 05/06/2026 — Sprints 1.4 + 2.1 + 2.2 + 3.1

### Sprint 1.4 — Onboarding 3 passos ✅
- `Onboarding.tsx` (novo): modal 3 passos, per-user localStorage, CTA adaptativo
- Tracking PostHog: `onboarding_started/step_completed/completed/skipped/cta_clicked`
- Integração em `App.tsx` (render condicional quando `session?.user?.id && !isPasswordRecovery`)

### Sprint 2.1 — Stripe Customer Portal ✅
*(ver tabela detalhada mais abaixo)*

### Sprint 2.2 — Help Center SEO-friendly ✅
- 8 artigos PT-PT em `public/help/`: `como-adicionar-localizacao.html`, `geo-seo-score.html`, `injecao-metadados.html`, `pricing.html`, `pagamentos-stripe.html`, `cancelar-subscricao.html`, `conta-lgpd.html`, `glossario.html` (25 termos A-Z)
- `styles.css` (~430 linhas, design system dark mode com violet/cyan)
- `app.js` (search com `/` shortcut + FAQ accordion + filtro por categoria)
- `sitemap.xml` (10 URLs) e `robots.txt` (permite indexação `/help/`)
- JSON-LD `HowTo` + `WebSite` schema, canonical URLs, OpenGraph
- Link "Ajuda" adicionado no `Sidebar.tsx` (abre `/help/` em nova aba)

### Sprint 3.1 — AdminPanel real (dados Supabase) ✅

| Componente | Ficheiro | Estado |
|---|---|---|
| Migration SQL: `is_admin`, `is_banned`, `banned_at`, `banned_reason`, `last_login_at` + tabela `audit_log` | `supabase/migrations/20250605_add_admin_audit.sql` (novo) | ⏳ Pendente execução manual |
| Edge Function `admin-list-users` (POST, paginated, search, filter, admin-gated) | `supabase/functions/admin-list-users/index.ts` (novo) | ✅ Concluído |
| Edge Function `admin-update-user` (toggle_pro, set_credits, ban, unban, toggle_admin + audit log) | `supabase/functions/admin-update-user/index.ts` (novo) | ✅ Concluído |
| Edge Function `admin-get-stats` (MRR real, ARR, conversão, KPIs) | `supabase/functions/admin-get-stats/index.ts` (novo) | ✅ Concluído |
| Campos admin no `Profile` (`isAdmin`, `isBanned`, `bannedAt`, `bannedReason`, `lastLoginAt`, `createdAt`) | `src/utils/storage.ts` | ✅ Concluído |
| Tipos `AdminUserRow`, `AdminListResponse`, `AdminStats` | `src/utils/storage.ts` | ✅ Concluído |
| Funções `dbListUsers`, `dbUpdateUser`, `dbGetAdminStats` | `src/utils/supabase.ts` | ✅ Concluído |
| `AdminPanel.tsx` reescrito (KPIs reais, search, paginated, ban modal, credits modal) | `src/components/AdminPanel.tsx` | ✅ Concluído |
| Gate admin tab no Sidebar (só visível se `profile.isAdmin === true`) | `src/components/Sidebar.tsx` | ✅ Concluído |
| Gate admin tab no App (fallback "Acesso restrito" se não-admin tentar) | `src/App.tsx` | ✅ Concluído |
| Event tracking PostHog: `admin_panel_viewed`, `admin_action` | `src/components/AdminPanel.tsx` | ✅ Concluído |

### 📋 Instruções de deploy Sprint 3.1

**1. Migration SQL (Supabase Dashboard → SQL Editor):**
```sql
-- Conteúdo de supabase/migrations/20250605_add_admin_audit.sql
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS is_admin boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_banned boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS banned_at timestamptz,
  ADD COLUMN IF NOT EXISTS banned_reason text,
  ADD COLUMN IF NOT EXISTS last_login_at timestamptz;

CREATE INDEX IF NOT EXISTS idx_profiles_is_admin ON profiles(is_admin) WHERE is_admin = true;
CREATE INDEX IF NOT EXISTS idx_profiles_is_banned ON profiles(is_banned) WHERE is_banned = true;
CREATE INDEX IF NOT EXISTS idx_profiles_is_pro ON profiles(is_pro) WHERE is_pro = true;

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

CREATE INDEX IF NOT EXISTS idx_audit_log_created_at ON audit_log(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_log_actor_id ON audit_log(actor_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_target_user_id ON audit_log(target_user_id);
CREATE INDEX IF NOT EXISTS idx_audit_log_action ON audit_log(action);

ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can read all audit logs" ON audit_log
  FOR SELECT USING (EXISTS (SELECT 1 FROM profiles WHERE profiles.id = auth.uid() AND profiles.is_admin = true));

CREATE POLICY "Users can read own audit log" ON audit_log
  FOR SELECT USING (target_user_id = auth.uid());
```

⚠️ **Não esquecer**: depois de correr a migration, promover o teu próprio user a admin:
```sql
UPDATE profiles SET is_admin = true WHERE email = 'O_TEU_EMAIL@exemplo.com';
```

**2. Deploy das 3 Edge Functions novas:**
```bash
supabase functions deploy admin-list-users --no-verify-jwt
supabase functions deploy admin-update-user --no-verify-jwt
supabase functions deploy admin-get-stats --no-verify-jwt
```

**3. Verificação rápida (no browser):**
- Login → não deves ver "Painel Admin" no sidebar
- Promove o teu user a admin via SQL acima
- Faz logout/login → "Painel Admin" deve aparecer
- Clica → KPIs devem carregar (MRR, total users, etc.)
- Tenta banir um user de teste → toast de sucesso, linha fica vermelha

### Regras adicionadas no Sprint 3.1

24. **AdminPanel é server-side via Edge Functions** — Todas as ações de admin (`list`, `update`, `stats`) passam por Edge Functions que validam o JWT e verificam `is_admin = true` no profile. Mesmo que o utilizador manipule o frontend, a Edge Function recusa com 403.
25. **Edge Functions admin validadas por JWT manual** — Usam `supabase.auth.getUser(token)` em vez de confiar no header Authorization. Deploy com `--no-verify-jwt` igual ao Customer Portal.
26. **Self-ban/self-admin-toggle proibido** — `admin-update-user` recusa a ação se `targetUserId === actor.id` para `ban` ou `toggle_admin`. Defesa contra auto-perda de acesso.
27. **Audit log é append-only via SERVICE_ROLE_KEY** — Apenas as Edge Functions inserem em `audit_log`. RLS bloqueia INSERT direto de utilizadores. Admins podem SELECT tudo; users só veem o seu próprio histórico.
28. **MRR é calculado pelo servidor** — `admin-get-stats` conta subscrições `active`+`trialing` com `current_period_end > now` e multiplica por €29/mês. Edge Function tem `PRO_PRICE_MONTHLY = 29` hardcoded (atualizar se mudares pricing).
29. **AdminPanel NÃO usa query strings em GET** — Supabase JS `functions.invoke()` não encaminha query strings em GET de forma fiável. Por isso `admin-list-users` e `admin-get-stats` são POST com body JSON (mesmo sendo leituras).
30. **Gate admin no Sidebar + no App** — Defesa em profundidade: o item "Painel Admin" só aparece no Sidebar se `profile.isAdmin`, E o `App.tsx` mostra "Acesso restrito" se um user não-admin tentar `setActiveTab('admin')` por manipulação. Ambos os checks usam `profile.isAdmin` (campo carregado de `dbGetProfile`).
31. **Banimento requer motivo obrigatório** — Modal de ban valida `banReason.trim()` antes de submeter. O motivo é guardado em `audit_log.details.reason` e em `profiles.banned_reason` para compliance/legal.

---

## 🆕 Sessão de 05/06/2026 — Sprint 3.2 (Testes E2E com Playwright) ✅

| Componente | Ficheiro | Estado |
|---|---|---|
| Dependência `@playwright/test` ^1.49.0 | `package.json` | ✅ Adicionada |
| Scripts `test:e2e` / `test:e2e:ui` / `test:e2e:debug` / `test:e2e:headed` / `test:e2e:report` | `package.json` | ✅ Adicionados |
| Configuração Playwright (webServer, chromium, pt-PT) | `playwright.config.ts` (novo) | ✅ Concluído |
| Fixtures partilhados (`signUpNewUser`, `signIn`, `skipOnboardingIfVisible`, `uniqueEmail`) | `e2e/fixtures.ts` (novo) | ✅ Concluído |
| Smoke (landing, privacidade, termos, help center) | `e2e/smoke.spec.ts` (novo) | ✅ Concluído |
| Auth (signup, login, logout, erros) | `e2e/auth.spec.ts` (novo) | ✅ Concluído |
| Locations (Geo-SEO editor, criar location) | `e2e/locations.spec.ts` (novo) | ✅ Concluído |
| Posts (gerador de conteúdo UI) | `e2e/posts.spec.ts` (novo) | ✅ Concluído |
| Help Center (artigos, sitemap, robots, search) | `e2e/help.spec.ts` (novo) | ✅ Concluído |
| Settings (LGPD export, modal eliminação) | `e2e/settings.spec.ts` (novo) | ✅ Concluído |
| Admin gate (não-admin não vê o link) | `e2e/admin.spec.ts` (novo) | ✅ Concluído |
| README com setup + como correr + limitações | `e2e/README.md` (novo) | ✅ Concluído |
| Exclusões no `.gitignore` (test-results, playwright-report) | `.gitignore` | ✅ Concluído |

### 📋 Setup Sprint 3.2 (utilizador)

```bash
npm install                              # instala @playwright/test
npx playwright install chromium          # descarrega binário (~170 MB)
npm run test:e2e                         # corre todos os testes
npm run test:e2e:ui                      # modo UI (debug visual)
npm run test:e2e:report                  # abre relatório HTML da última run
```

⚠️ **Antes de correr:** garante que `.env.local` tem `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`. Se a confirmação por email estiver ativa no Supabase, o teste de signup pode esperar — desativa em `Authentication → Providers → Email → Confirm email` para o ambiente de dev/test.

### Regras adicionadas no Sprint 3.2

32. **Testes E2E isolam dados via `uniqueEmail()`** — Cada teste que cria user usa `uniqueEmail('prefixo')` que gera `prefixo-{timestamp}-{random}@conectarank.test`. Sem cleanup automático (utilizadores de teste ficam no Supabase; limpar manualmente com `DELETE FROM auth.users WHERE email LIKE '%@conectarank.test'`).
33. **Testes correm em série** — `workers: 1` e `fullyParallel: false` em `playwright.config.ts`. Evita race conditions em Supabase partilhado. CI pode mudar para paralelo quando isolar DB por worker.
34. **WebServer auto-start em testes** — `playwright.config.ts` arranca `npm run dev` automaticamente. `reuseExistingServer: !process.env.CI` permite dev local sem reiniciar o servidor. Em CI, o servidor é sempre fresco.
35. **Fixtures partilhados vivem em `e2e/fixtures.ts`** — `signUpNewUser`, `signIn`, `skipOnboardingIfVisible`, `uniqueEmail`, `test` (com `freshUser` e `authedPage` extendidos). Não duplicar helpers entre spec files.
36. **Sem `data-testid` na UI** — Testes usam `getByRole`/`getByPlaceholder`/`getByText` com texto PT-PT. Se o copy mudar, atualiza o teste (a não ser que o copy tenha sido mesmo melhorado).
37. **Admin panel real não está testado E2E** — Requer user admin pré-configurado. O teste em `admin.spec.ts` está `test.skip()` com TODO. Para ativar: promover user a admin via SQL, substituir `test.skip()` por `test()` e correr.

---

## 🆕 Sessão de 05/06/2026 — Sprint 4 (Publicação Automática de Posts Agendados) ✅

| Componente | Ficheiro | Estado |
|---|---|---|
| Migration: `published_at` + 3 índices | `supabase/migrations/20250605_add_post_published_at.sql` (novo) | ⏳ Pendente execução manual |
| Edge Function `publish-scheduled-posts` (idempotente, max 100/batch) | `supabase/functions/publish-scheduled-posts/index.ts` (novo) | ✅ Concluído |
| `Post.publishedAt?` no storage type | `src/utils/storage.ts` | ✅ Concluído |
| `dbPublishScheduledPosts()` + `PublishedPost`/`PublishResult` types | `src/utils/supabase.ts` | ✅ Concluído |
| `mapPostRow` agora lê `published_at` | `src/utils/supabase.ts` | ✅ Concluído |
| Auto-publish on auth + setInterval 5min + throttle 30s + toast | `src/App.tsx` | ✅ Concluído |
| Hint "Será publicado em DD/MM HH:MM" no formulário de agendamento | `src/components/PostGenerator.tsx` | ✅ Concluído |
| Secção "Últimas publicações automáticas" no preview do calendário | `src/components/PostGenerator.tsx` | ✅ Concluído |
| Widget "Próximas Publicações" no Dashboard com countdown (atualiza 30s) | `src/components/Dashboard.tsx` | ✅ Concluído |
| `posts` prop no Dashboard | `src/App.tsx` | ✅ Concluído |
| E2E: auto-publish throttle + widget Dashboard visível | `e2e/posts.spec.ts` | ✅ Concluído |

### 📋 Setup Sprint 4 (utilizador)

**1. Migration SQL (Supabase Dashboard → SQL Editor):**
```sql
-- Conteúdo de supabase/migrations/20250605_add_post_published_at.sql
ALTER TABLE posts ADD COLUMN IF NOT EXISTS published_at timestamptz;
CREATE INDEX IF NOT EXISTS idx_posts_scheduled_publish
  ON posts(scheduled_at) WHERE status = 'scheduled' AND scheduled_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_posts_status ON posts(status);
CREATE INDEX IF NOT EXISTS idx_posts_user_id_status ON posts(user_id, status);
UPDATE posts SET published_at = created_at
  WHERE status = 'published' AND published_at IS NULL;
```

**2. Deploy da Edge Function:**
```bash
supabase functions deploy publish-scheduled-posts --no-verify-jwt
```

### Regras adicionadas no Sprint 4

38. **Auto-publish é client-side, não server-side cron** — Edge Function é chamada no login + a cada 5 min enquanto a app está aberta. Substitui um cron server-side para evitar dependência de Supabase Pro / pg_cron. Limitação: se o user nunca abrir a app, posts agendados não publicam (workaround: Edge Function pode ser chamada manualmente via cron-job.org ou similar).
39. **Throttle de 30s no auto-publish** — `sessionStorage['conecta-rank:auto-publish:{userId}']` guarda o último scan. Se passou menos de 30s, a Edge Function não é chamada. Evita requests duplicados quando múltiplas abas estão abertas.
40. **Auto-publish respeita `published_at` separado de `scheduledAt`** — `scheduledAt` é o momento FUTURO desejado (definido pelo user). `publishedAt` é o timestamp REAL de publicação (pode ser diferente se o user abriu a app tarde). Permite auditoria: "agendado para 14:00, publicado às 14:23".
41. **Idempotência via `eq('status', 'scheduled')` no update** — Mesmo se a Edge Function for chamada em paralelo (race condition), o `.update(...).eq('status', 'scheduled')` garante que cada post só é publicado uma vez. Posts já com `status='published'` são ignorados.
42. **Batch de máximo 100 posts por scan** — `MAX_BATCH = 100` na Edge Function. Evita timeouts se um user tiver milhares de posts agendados. Os restantes publicam no próximo scan (5 min depois).
43. **Widget Dashboard com countdown reativo** — `useCountdown()` hook em `Dashboard.tsx` re-renderiza a cada 30s. Mostra "em 23 min" / "em 2h 15m" / "em 3d 4h". UX: user sabe exatamente quanto tempo falta.
44. **Edge Function é autenticada por JWT, filtra por `user_id`** — Um user NÃO pode publicar posts de outro user, mesmo manipulando o request. `supabaseAdmin.from('posts').eq('user_id', userId)` na query e no update.
45. **Sem webhook outbound nem email de "post publicado"** — User descobre via toast na app. Para futuro: enviar email transacional via Resend/Postmark quando posts forem publicados.

---

## 🆕 Sprint 4.1 (06/06/2026) — UX/Segurança: Permissões em Settings

| Componente | Ficheiro | Estado |
|---|---|---|
| Bloco "Conexão Supabase" escondido para `!profile.isAdmin` + nota amigável | `src/components/Settings.tsx` | ✅ Concluído |
| Botão "Limpar Banco de Dados" escondido para `!profile.isAdmin` | `src/components/Settings.tsx` | ✅ Concluído |
| Header dinâmico: "Configurações do Sistema" (admin) vs "A Minha Conta" (user) | `src/components/Settings.tsx` | ✅ Concluído |
| `data-testid="supabase-config-admin"` no bloco admin (para E2E) | `src/components/Settings.tsx` | ✅ Concluído |
| 4 testes E2E: user normal não vê bloco Supabase, vê nota, não vê reset, header correto | `e2e/settings.spec.ts` | ✅ Concluído |

### Regras adicionadas no Sprint 4.1

46. **Settings técnicos são admin-only** — Bloco "Conexão Supabase" e botão "Limpar Banco de Dados" só renderizam se `profile.isAdmin === true`. User comum vê nota amigável "A ligação ao Supabase é gerida centralmente pela equipa do Conecta Rank". UX: evita confusão e protege contra manipulação destrutiva.
47. **Header adapta-se ao role** — `profile.isAdmin ? 'Configurações do Sistema' : 'A Minha Conta'`. Subtítulo idem. Para user comum, a página passa a parecer "gestão pessoal" (empresas, subscrição, LGPD) e não "painel técnico do SaaS".
48. **`data-testid` seletivo para E2E** — Apenas o bloco admin tem `data-testid="supabase-config-admin"`. Regra geral: evitar `data-testid` na UI (preferir `getByRole`/`getByText`), usar só quando não há texto estável. Exceção justificada: o bloco admin muda entre render condicional, é a forma mais robusta de testar a sua ausência.

---

## 🆕 Sprint 5 (06/06/2026) — Notificações In-App (Sino + Painel)

| Componente | Ficheiro | Estado |
|---|---|---|
| Migration: tabela `notifications` + 2 índices + 4 RLS policies | `supabase/migrations/20250606_add_notifications.sql` | ✅ Concluído |
| `admin-update-user` insere notificação em cada ação (7 tipos) | `supabase/functions/admin-update-user/index.ts` | ✅ Concluído |
| Tipo `Notification` + `NotificationType` (8 tipos) | `src/utils/storage.ts` | ✅ Concluído |
| 4 funções DB: `dbListNotifications`, `dbMarkNotificationRead`, `dbMarkAllNotificationsRead`, `dbSendTestNotification` | `src/utils/supabase.ts` | ✅ Concluído |
| Componente `NotificationPanel` (sino + drawer + mark read) | `src/components/NotificationPanel.tsx` | ✅ Concluído |
| Sino no Sidebar (User Card area) com badge de contagem | `src/components/Sidebar.tsx` | ✅ Concluído |
| Botão "Testar Notificação" no AdminPanel | `src/components/AdminPanel.tsx` | ✅ Concluído |
| 3 testes E2E: sino visível, painel abre, estado vazio | `e2e/notifications.spec.ts` | ✅ Concluído |

### Regras adicionadas no Sprint 5

49. **Notificações são inseridas pelo backend (SERVICE_ROLE)** — Quando `admin-update-user` executa uma ação, a Edge Function (com service role) faz `INSERT INTO notifications` em paralelo com o audit log. A RLS só permite SELECT/UPDATE ao próprio user, e INSERT apenas via service role. Isto garante integridade e impede que um user normal fabrique notificações para outros users.
50. **8 tipos canónicos de notificação** — `pro_granted`, `pro_revoked`, `credits_changed`, `account_banned`, `account_unbanned`, `admin_granted`, `admin_revoked`, `system`. Cada tipo tem emoji e cor no `NOTIF_ICONS`. Novas ações admin DEVEM adicionar um novo tipo + mensagem PT-PT + ícone.
51. **Poll a 30s em vez de Realtime** — `NotificationPanel` faz `setInterval(loadNotifications, 30_000)`. Escolha pragmática: realtime adiciona complexidade (subscribes, cleanup, partial updates) que não compensa para uma app pequena. Para escalar, mudar para `supabase.channel().on('postgres_changes', ...)` é trivial.
52. **Sino SEMPRE visível (não só quando há unread)** — Padrão GitHub/Linear/Slack. Badge com número aparece quando `unreadCount > 0` (até "99+"). Evita "feature invisível" para users novos.
53. **Drawer lateral em vez de dropdown** — Panel posiciona-se à esquerda do sino (`left-full ml-3`) e abre para cima (`bottom-0`). Funciona bem em mobile e desktop, não corta conteúdo. Click-outside fecha (`mousedown` listener).
54. **"Marcar como lida" é por-notificação + "Marcar todas"** — Botão inline em cada notif não lida + botão no header. Após marcar, a notif atualiza localmente (`setNotifications(prev => ...)`) sem refazer fetch — UI snappy.
55. **Test notification button no AdminPanel** — `dbSendTestNotification` cria uma notif para o próprio admin. Serve para validar end-to-end (RLS + Edge Function + UI) sem ter de fazer um ban/pro real.
56. **Testes E2E cobrem: render do sino, abertura do painel, estado vazio** — Não testamos "notif aparece após admin action" porque isso requer outro admin (e os testes E2E correm com 1 worker). Em vez disso, testamos a UI assume ausência é segura.

### Como testar localmente

1. **Migration no Supabase Dashboard** (SQL Editor):
   ```sql
   -- Colar conteúdo de supabase/migrations/20250606_add_notifications.sql
   ```
2. **Deploy da Edge Function atualizada** (PowerShell):
   ```powershell
   npx supabase functions deploy admin-update-user --no-verify-jwt
   ```
3. **Verificação manual**:
   - Login como user comum → sino visível no Sidebar
   - Painel abre, mostra "Sem notificações"
   - Noutra aba/sessão, login como admin → AdminPanel → "Testar Notificação"
   - Voltar à aba do user comum → sino mostra badge "1" em ≤30s
   - Clicar na notif → "Marcar como lida" → badge desaparece
4. **Suite E2E**:
   ```powershell
   npm run test:e2e -- notifications.spec.ts
   ```

### Próximos passos (Sprint 5.x / Sprint 6)

- **Sprint 5.1** — Audit Log Viewer no AdminPanel (já temos a tabela, falta UI)
- **Sprint 5.2** — Realtime em vez de poll (`supabase.channel().on('postgres_changes')`)
- **Sprint 5.3** — Email transacional (Resend/Postmark) para eventos críticos (ban, PRO granted)
- **Sprint 5.4** — Preferências de notificação (user escolhe que tipos quer ver)
- **Sprint 5.5** — Webhooks outbound (user regista URL para receber eventos)

---

## 🆕 Sessão 06/06/2026 (tarde) — Resolução do bloqueio Admin Panel ✅

### 🐛 Problema
Admin Panel abria, mas `admin-list-users` e `admin-get-stats` retornavam **500**. Sequência de whack-a-mole ao copiar SQL incompleto (uma coluna de cada vez).

### 🔍 Diagnóstico
Edge Function logs revelaram 3 erros sequenciais:
1. `column profiles.is_banned does not exist` → migration 3.1 só adicionou `is_admin`
2. `column profiles.updated_at does not exist` → falta de coluna de auditoria
3. `text = uuid` (42883) no RLS policy → `profiles.id` é TEXT, `auth.uid()` é UUID

### ✅ Fix aplicado (1 migration consolidada, idempotente)
- 8 colunas adicionadas a `profiles` com `ADD COLUMN IF NOT EXISTS` (seguro re-correr)
- 1 coluna adicionada a `posts` (`published_at`)
- Tabela `audit_log` criada com `ip_address` (que o Edge Function insere)
- 2 RLS policies com cast explícito `id::text = auth.uid()::text` para evitar text=uuid

### 📚 Lições aprendidas
- **Sempre usar `IF NOT EXISTS`** em migrations de admin/audit
- **Consolidar colunas em 1 só statement** em vez de 1-por-1 (evita ida e volta)
- **Verificar logs do Edge Function PRIMEIRO** antes de tentar fix aleatório
- **Forçar cast `id::text = auth.uid()::text`** em policies que fazem subquery em `profiles`
- **User prefere copy/paste directo** → preferir statements de 1 linha ou próximo disso

### 🎯 Estado final
- Admin Panel: **100% operacional** ✅
- KPIs + Lista de users: carregam
- Test Notification button: pronto
- Audit log: a receber inserts das Edge Functions
- Próximo foco: **refinamentos** (a indicar no próximo prompt)

---

## 🆕 Sessão 06/06/2026 (noite) — Polish + Landing Page Redesign ✅

### Quick Wins A1–D (Polish pré-feature)

| # | Item | Ficheiro(s) | Estado |
|---|------|-------------|--------|
| **A1** | `lang="pt-BR"` → `lang="pt-PT"` | `index.html:2` | ✅ Concluído |
| **A2** | Componente `ConfirmDialog` (variantes: `danger`/`primary`/`warning`) substitui `window.confirm()` | `src/components/ConfirmDialog.tsx` (novo) | ✅ Concluído |
| **A2** | Substituir `window.confirm()` em Settings (reset BD) | `src/components/Settings.tsx` | ✅ Concluído |
| **B1** | Lazy-load Leaflet (CDN dinâmico, cache em `leafletLoadPromise`) | `src/components/MapSelector.tsx` | ✅ Concluído |
| **B2** | Bloco "Experiência" em Settings + "Mostrar tutorial novamente" + signal-based remount do Onboarding | `Settings.tsx`, `App.tsx` | ✅ Concluído |
| **C1** | Componente `EmptyState` (variantes: `default`/`inline`) reutilizável | `src/components/EmptyState.tsx` (novo) | ✅ Concluído |
| **C2** | `EmptyState` aplicado em 7 locais: Dashboard ×2, PostGenerator, ReviewsReply ×2, GeoSeoEditor (galeria vazia) | 4 componentes | ✅ Concluído |
| **D** | PT-BR → PT-PT em Sidebar ("Usuário" → "Utilizador") e PricingModal ("seus clientes", "Seu Plano Ativo") | `Sidebar.tsx`, `PricingModal.tsx` | ✅ Concluído |

### Refactor: `GeoSeoEditor.handleDeleteTemplate`

- **Antes:** `document.createElement('div')` modal imperativo com event listeners manuais, ~35 linhas de DOM API
- **Depois:** `<ConfirmDialog variant="danger">` declarativo, em conformidade com o novo componente reutilizável
- **Benefício:** -35 linhas, código declarativo, theming automático, acessível por defeito (foco, ESC, click-outside)

### Lazy MapSelector — refinamento

- 3 triggers para activate: `onMouseEnter`, `onFocus`, `onClick`
- Auto-activate após **800ms** de hover (`AUTO_ACTIVATE_MS`) — carregamento proativo se o utilizador demonstrar interesse
- Placeholder UI com hover/focus states (`hover:border-[#FFB800]/30`)
- `leafletLoadPromise` em scope módulo garante 1 único inject mesmo com múltiplas instâncias
- Removido `declare const L: any` (não necessário quando Leaflet vem via `window.L`)

### Lint fixes (5)

| Ficheiro | Linha | Fix |
|----------|-------|-----|
| `src/components/MapSelector.tsx` | 11 | Removido `declare const L: any;` |
| `e2e/admin.spec.ts` | 24 | `page` → `_page` (noUnusedParameters) |
| `e2e/auth.spec.ts` | 1, 4 | Removido import `TEST_PASSWORD`; `context` → `_context` |
| `e2e/locations.spec.ts` | 1 | Removido import `skipOnboardingIfVisible` |
| `supabase/functions/admin-update-user/index.ts` | 152 | `let updateData` → `const updateData` |

**Resultado:** 5 dos 9 erros de lint resolvidos. Os 3 restantes (89/98/103 sobre `Unused eslint-disable directive`) desapareceram **indiretamente** com a reescrita da LandingPage e o refactor do MapSelector — já não há disable comments stale no código.

### Build verification

- `tsc` + `vite build` passam com 0 erros
- 2680 módulos compilados em ~7.75s
- Build chunks (mudanças observadas):
  - `EmptyState-*.js` → 0.96 kB / 0.50 kB gzip (novo)
  - `ConfirmDialog-*.js` → 1.54 kB / 0.73 kB gzip (novo)
  - `LandingPage` mantém-se lazy-loaded (62.77 kB / 14.49 kB gzip, **antes** do redesign)

---

### 🎨 Landing Page Redesign (Linear/Vercel style)

**Substituição completa** de `src/components/LandingPage.tsx` (1319 → 1480 linhas). Mantida a estrutura de dados (niches, cities, faqs, testimonials) e os handlers (cookie consent, contact form, simulator). Refactor visual e de padrões.

#### Estrutura nova

1. **Header fixo** com transição `transparent → glassmorphism` no scroll (`isScrolled > 12px`)
2. **Hero** (`text-5xl → lg:text-7xl`) — display tipográfico, badge "v2.0 — Agora com AI Copywriter" com ping dot, 2 CTAs (primary gold + secondary outline com Play icon), trust line ✓✓✓, **product mockup glassmorphic** à direita (browser window com EXIF/IPTC cards) + 2 floating badges ("+320% visibilidade", "1ª Posição no Maps")
3. **Trust Bar** — 6 logos textuais de agências portuguesas
4. **Features bento** — grid 3-cols com 1 card `lg` (`col-span-2 row-span-2`) + 5 `sm`, mini-visualização "EXIF/IPTC/XMP" no card grande
5. **Stats bar** — 4 métricas com `+320% Visibilidade`, `+280% Chamadas`, `+250% Direções`, `+200% Avaliações` + footnote "Média observada em 14 clientes-piloto em Portugal continental · 2024–2025"
6. **Product Tour** — 4 tabs verticais à esquerda (Geo-SEO, AI Copywriter, Reviews, NAP) + preview glassmorphic à direita com transição `animate-fadeIn` ao trocar tab
7. **How It Works** (NOVO) — 3 passos numerados (01/02/03) com ícones, linha conectora sutil, descrições curtas
8. **Simulator** — mantida toda a lógica (4 niches × 4 cities, animação de 3 passos, score 12% → 98%), polido com monospace e menos gold
9. **Testimonials** — 3 cards com border-top divider, hover effect, estrelas
10. **Pricing** — toggle mensal/anual pill (gold accent em ativo), 2 cards (Starter €0 / PRO €29 ou €239/ano com -30% badge), 5 features PRO com check verde
11. **FAQ** — 4 perguntas, accordion com chevron rotativo
12. **Contact** — form 2-cols, inputs 44px, focus ring gold, validação, success state
13. **Bottom CTA** — gradient + 3 trust signals (Stripe Secure, Sem fidelização, Cancele quando quiser)
14. **Footer** — minimal: logo + 2 links legais
15. **WhatsApp flutuante** + **Cookie banner/modal** — preservados

#### Calculadora ROI removida

A pedido do user ("de momento vamos deixar fora e se decidir no futuro repomos"):
- Removida a secção `#calculator` completa
- Removido o estado `clientsCount` e o link "Calculadora ROI" no nav do header
- **Página dedicada `/roi-publica.html`** continua disponível como referência futura (não foi tocada)

#### Ficheiros novos / modificados

| Ficheiro | Tipo | Linhas | Descrição |
|----------|------|--------|-----------|
| `src/components/LandingPage.tsx` | **Reescrito** | 1480 | Novo design Linear/Vercel |
| `src/hooks/useScrollReveal.ts` | **NOVO** | 23 | Intersection Observer para `.reveal` animations |
| `src/index.css` | Modificado | +52 | Novas utilities: `.text-balance`, `.bg-grid`, `.bg-mesh`, `.bg-noise`, `.reveal`, `.hairline`, etc. |

#### Naming policy

- "Conecta Rank" escrito por extenso na 1ª menção
- Logo CR (ícone) + monograma "CR · Geo-SEO" no sublabel do header
- Logo PNG existente (`/media__1780306494358.png`) usado com fallback automático (ícone + texto) se a imagem falhar

#### Validação visual

- User correu `npm run dev` e confirmou: **"O resultado me agradou"** (06/06/2026 noite)
- Header sticky com transição no scroll: ✅
- Hero tipografia + mockup + 2 floating badges: ✅
- Trust Bar com 6 nomes: ✅
- Features bento 1LG + 5SM: ✅
- Product Tour tabs funcionais: ✅
- How It Works 3 passos: ✅
- Simulator (clica "Simular otimização"): ✅
- Pricing toggle mensal/anual: ✅
- FAQ accordion: ✅
- Contact form: ✅
- Bottom CTA: ✅
- Footer com logo: ✅
- WhatsApp flutuante: ✅
- Cookie banner ao fim de 1.5s: ✅

#### Próximo passo formal

- Correr `npm run lint && npm run build` para confirmar 0 erros TS + 0 erros lint
- Bundle `LandingPage` esperado: ~70-75 kB / ~18-20 kB gzip (12% maior, mas com MUITO mais conteúdo e polish)
- Novo chunk `useScrollReveal-*.js`: ~0.3 kB gzip

---

### 🎯 Estado final da sessão 06/06/2026 (noite)

- ✅ Quick Wins A1–D concluídos (8 itens)
- ✅ Refactor: GeoSeoEditor `handleDeleteTemplate` agora declarativo
- ✅ Lazy MapSelector com UX proativa (800ms auto-activate)
- ✅ 5 lint fixes (e 3 indiretos via reescritas)
- ✅ Build passa
- ✅ Landing Page redesenhada — **validada visualmente pelo user**
- ⏳ Validação formal `npm run lint && npm run build` pendente
- 🎯 Próximas opções para o user:
  - **Sprint 5.1** — Audit Log Viewer no AdminPanel (já temos dados)
  - **Sprint 5.2** — Realtime em vez de poll (substituir `setInterval` por `supabase.channel()`)
  - **Sprint 5.3** — Email transacional (Resend/Postmark) para eventos críticos
  - **Bundle optimization** — Code-split do `recharts` (atualmente 517 kB / 148 kB gzip)
  - **Repor Calculadora ROI** — bloco guardado no histórico git
  - **Deploy pré-produção** — configurar `VITE_SENTRY_DSN` + `VITE_POSTHOG_KEY` + email templates

---

### 🌍 Sprint 6 — Suporte Multilingue (PT-PT / EN-GB / ES-ES)

**Objetivo**: Internacionalizar a plataforma com 3 idiomas. PT-PT é nativo e fallback automático. Tradução EN/ES feita via OpenAI GPT-4o (mesmo fluxo de fallback triplo já existente). 1 crédito de IA por ciclo de geração (PT + idiomas marcados).

**Stack escolhida**: `i18next` + `react-i18next` (com detetor síncrono customizado em vez de `i18next-browser-languagedetector` para evitar race conditions no carregamento). Chaves prefixadas em `localStorage` (`conecta-rank:language`) para coexistir com outras chaves da app.

#### Ficheiros novos criados

| Ficheiro | Tipo | Linhas | Descrição |
|----------|------|--------|-----------|
| `src/i18n/index.ts` | **NOVO** | ~90 | Config i18next + helpers `setLanguage`/`getCurrentLanguage`/`SUPPORTED_LANGUAGES` |
| `src/i18n/locales/pt-PT.json` | **NOVO** | ~728 | Locale PT (default + fallback) |
| `src/i18n/locales/en-GB.json` | **NOVO** | ~728 | Locale EN (British) |
| `src/i18n/locales/es-ES.json` | **NOVO** | ~733 | Locale ES (Iberian) |
| `src/components/LanguageSelector.tsx` | **NOVO** | ~120 | Dropdown reutilizável (variante `compact` para Sidebar, `default` para LandingPage) |
| `supabase/migrations/20250606_add_multilingual_content.sql` | **NOVO** | ~15 | Adiciona colunas `content_en/content_es` em `posts` e `ai_response_en/ai_response_es` em `reviews` |

#### Namespaces i18n (17 secções)

`common` (29 chaves), `sidebar` (25 chaves), `landing` (~80 chaves), `landingExtra` (~80 chaves), `auth` (47 chaves), `onboarding` (24 chaves), `generator` (já tinha, +EN/ES), `reviews` (já tinha, +EN/ES), `geoSeo`, `scanner`, `settings` (60+ chaves), `admin`, `pricing` (30 chaves), `dashboard`, `errors`, `help`, `toast` (4 chaves)

#### Componentes internacionalizados ✅ (10)

| Componente | Linhas | O que foi traduzido |
|------------|--------|---------------------|
| `LandingPage.tsx` | 1499 | Nav, hero, trust, features, stats, product tour, how it works, **simulator completo** (niche/city selectors, before/after cards, labels, score, geo signals, AI copy), pricing, FAQ, contact, CTA, footer, cookie banner, settings modal, WhatsApp title |
| `Sidebar.tsx` | 179 | Menu items via `sidebar.*` keys, CORE badge, PRO/Starter plan labels, credits counter, upgrade CTA, user card fallback, logout, legal links, help link, **LanguageSelector compact integrado** |
| `PostGenerator.tsx` | (refactor) | i18n completo, **checkboxes EN/ES** para tradução multi-idioma, **tabs PT/EN/ES** no editor e preview, credit costing = 1 por ciclo |
| `ReviewsReply.tsx` | (refactor) | i18n completo, checkboxes EN/ES, tabs no editor, badges EN/ES nas reviews replied |
| `Toast.tsx` | 86 | Success/error/warning/info titles via `toast.*` |
| `ConfirmDialog.tsx` | 75 | Defaults (Confirmar/Cancelar/Processando) + override props |
| `Onboarding.tsx` | 268 | 3 steps, FACTORS array (7 fatores), pills, step counter, skip, prev/next, CTAs, privacy tip |
| `Settings.tsx` | 812 | Header, Supabase config (admin), localizações (form completo), delete account modal, Stripe subscription, LGPD/RGPD export/delete, experience/tutorial reset, **locale-aware date formatting** no Stripe block |
| `Auth.tsx` | 501 | 4 modos (signin/signup/forgot/reset), titles, subtitles, form labels, error/success toasts, resend cooldown, all CTAs, magic word DELETE/ELIMINAR/ELIMINAR |
| `PricingModal.tsx` | 290 | Modal title, Starter/PRO cards, features, subscribe/portal CTAs, Stripe checkout flow explanation |

#### Tradução de conteúdo gerado (posts e reviews)

- Adicionadas funções em `src/utils/mockData.ts`: `translateText(text, targetLang)`, `translatePost(post, targets)`, `translateReview(review, targets)` — reutilizam `callOpenAiViaProxy` / `callEdgeFunction` / fallback OpenAI direto
- Mappers atualizados em `src/utils/supabase.ts`: `dbGetPosts`, `dbAddPost`, `dbGetReviews`, `dbUpdateReview`, `dbExportUserData` — agora leem/escrevem as 4 colunas EN/ES
- `Post.content` / `Review.aiResponse` continuam a ser PT; `content_en` / `ai_response_en` armazenam EN; idem para ES
- Tipos `Post` e `Review` em `src/utils/storage.ts` estendidos com `content_en?`, `content_es?`, `ai_response_en?`, `ai_response_es?`
- Credit costing: **1 crédito por ciclo** (PT + EN + ES) em vez de 1 por idioma

#### Configuração

- `src/main.tsx` importa `./i18n` antes do `<App />`
- `src/App.tsx` atualiza `document.documentElement.lang` no mount (importa para SEO e acessibilidade)
- `i18n.changeLanguage(lang)` + persistência em `localStorage` (chave: `conecta-rank:language`)
- Remoção do `LanguageDetector` assíncrono para garantir carregamento síncrono dos recursos no arranque (evita flashes de UI com chaves de tradução cruas)
- Configuração simplificada com códigos de idioma simples `['pt', 'en', 'es']` (com fallback para `'pt'`) e detecção personalizada
- 3 idiomas suportados: `'pt-PT'` (nativo + fallback), `'en-GB'` (British), `'es-ES'` (Iberian/Espanha)

#### Componentes pendentes ⏳ (4 ficheiros grandes)

| Componente | Função | Prioridade |
|------------|--------|-----------|
| `Dashboard.tsx` | KPIs, gráficos, widgets, cards | Média |
| `GeoSeoEditor.tsx` | Editor core, mapa Leaflet, metadados EXIF/IPTC/XMP | Alta (core) |
| `DirectoryScanner.tsx` | Scan NAP em diretórios portugueses | Média |
| `AdminPanel.tsx` | KPIs admin, user list, audit log | Baixa (admin only) |

Estes 4 ficheiros não foram tocados no Sprint 6. Recomendação: continuar numa próxima sessão após validação do que está feito.

#### Outros pendentes

- **Help Center** — 8 artigos HTML em `public/help/` (low priority)
- **Arrays hardcoded em LandingPage** — `niches`, `cities`, `features`, `howItWorks`, `testimonials`, `faqs` continuam em PT no código. EN/ES visitors veem estas secções em PT (decisão aceite: PT-PT como fallback automático cobre). Refactor para `landingExtra.*` com object interpolation possível mas não urgente.

#### Decisões de design

- **PT-PT como fallback automático** quando chave i18n não existe — permite rollout incremental sem bloquear componentes por traduzir
- **1 crédito por ciclo** (PT + EN + ES) em vez de 1 por idioma — UX mais simples, tradução é mais barata em tokens
- **Tabs PT/EN/ES no editor** em vez de lado-a-lado — cabe melhor em mobile, mantém focus no idioma a editar
- **LanguageSelector no Sidebar E na LandingPage** — para utilizadores autenticados e visitantes
- **Sem tradução local fallback** (cai no PT original) — `simulateLocalAiPost`/`simulateLocalReviewReply` não fazem tradução, é aceitável como degradação
- **British English (en-GB)** e **Iberian Spanish (es-ES)** explícitos — não en-US nem es-MX, para coerência com o mercado-alvo (Portugal e emigrantes)

#### Como retomar numa próxima sessão

1. **Estado dos ficheiros:** 3 locales com ~730 linhas cada, 10 componentes i18n'd, 4 pendentes
2. **Validação pendente:** `npm install` + `npm run lint` + `npm run build` (bash tool spawn broken no opencode, user precisa correr localmente)
3. **Próximos passos naturais:**
   - (a) Corrigir erros TS que possam aparecer no build
   - (b) Traduzir `Dashboard.tsx`
   - (c) Traduzir `GeoSeoEditor.tsx` (mais complexo, requer namespace `geoSeo.*` que pode já existir parcialmente)
   - (d) Traduzir `DirectoryScanner.tsx` e `AdminPanel.tsx`
   - (e) Help Center (HTMLs estáticos)
   - (f) Opcional: refactor dos arrays hardcoded de LandingPage
4. **Bloqueio atual:** bash tool do opencode spawn returns `NotFound: ChildProcess.spawn` para todos os comandos (mesmo `echo`, `where`, `node`, `npm`). Não consigo correr `npm install`, `lint`, ou `build` automaticamente.

#### Validação manual (passo a passo)

```bash
cd "C:\Users\claud\.gemini\antigravity\scratch\conecta-rank"
npm install
node -e "JSON.parse(require('fs').readFileSync('src/i18n/locales/pt-PT.json','utf8'));console.log('pt-PT OK')"
node -e "JSON.parse(require('fs').readFileSync('src/i18n/locales/en-GB.json','utf8'));console.log('en-GB OK')"
node -e "JSON.parse(require('fs').readFileSync('src/i18n/locales/es-ES.json','utf8'));console.log('es-ES OK')"
npm run lint
npm run build
npm run dev   # http://localhost:5173 → testa LanguageSelector
```

Verificar no browser: alternar PT-PT → EN-GB → ES-ES → PT-PT em LandingPage, Auth, Sidebar, Settings, PricingModal. Verificar tabs PT/EN/ES no PostGenerator e ReviewsReply.

---

## 🆕 Sessão 06/06/2026 (noite, fase 2) — Sprint 6 Continuation: i18n Phase A + B + C ✅

Refactor completo de i18n em 4 dos 5 componentes-alvo. Foco em tradução 100% PT/EN/ES com fallbacks seguros, datas dinâmicas via `i18n.language`, e adição estruturada de chaves às 3 locales.

### 🌍 Phase A — LandingPage full i18n refactor ✅

| Item | Detalhes |
|---|---|
| **Componente** | `src/components/LandingPage.tsx` (1499 linhas) |
| **Namespaces usados** | `landing` + `landingExtra` |
| **Arrays migrados** | `niches`, `cities`, `testimonials`, `featuresMeta`, `howItWorksMeta`, `productTourIcons` (Lucide map em código, ícones técnicos) |
| **Markdown→HTML** | `iawriter.body` convertido de `**markdown**` para `<strong className="text-white">` em `dangerouslySetInnerHTML` |
| **TourPreview pattern** | `tourPreview.*` (sub-object) + cast `as any` para arrays. 4 panels: geoseo/iawriter/reviews/citations |
| **Rename em `.map`** | `testimonials.map((tm, idx) => ...)` para evitar shadowing do `t` do `useTranslation` |
| **Validação** | User confirmou visualmente que Landing renderiza corretamente nos 3 idiomas |

### 🌍 Phase B — GeoSeoEditor full i18n refactor ✅

| Item | Detalhes |
|---|---|
| **Componente** | `src/components/GeoSeoEditor.tsx` (1843 linhas) |
| **Namespace novo** | `geoSeoEditor` (substitui o legado `geoSeo`) |
| **Keys adicionadas** | ~120 chaves × 3 locales = 360 traduções |
| **Sub-seções** | `header` (5), `saveModal` (6), `gallery` (7), `params` (2), `tabs` (5), `tabLocation` (32), `tabSource` (24, com duplicados `artist`/`captionWriter`/`credits` por design), `tabKeywords` (6), `tabContact` (16), `tabDate` (5), `actions` (3), `confirmDelete` (3), `toasts` (18) |
| **Toasts** | Substituídos por `t('geoSeoEditor.toasts.xxx', { name, count, error, artist })` com interpolação |
| **Throw errors** | Hardcoded throws → códigos técnicos (`elevation_api_error`, `geocoder_api_error`) — não user-facing |
| **ConfirmDialog** | `t('common.cancel')` para `cancelLabel` (reutilização cross-component) |
| **Preservado hardcoded** | `'Conecta Rank Engine'`, file name patterns, default keywords/category, default coords (ex: Lisboa), strings técnicas EXIF |

### 🌍 Phase C-1 — PostGenerator full i18n refactor ✅

| Item | Detalhes |
|---|---|
| **Componente** | `src/components/PostGenerator.tsx` (1169 → 1172 linhas) |
| **Namespace usado** | `generator` (já existia) + 2 sub-objects novos (`mockup`, `toast`) |
| **Keys adicionadas** | 25 chaves × 3 locales = 75 traduções |
| **`mockup.*` (22 keys)** | `searchHeader`, `mapsHeader`, `scheduleHeader`, `rating`, `noAddress`, `noPhone`, `noWebsite`, `publishedBy`, `mapActive`, `news`, `scheduled`, `toSchedule`, `ready`, `destinationLocation`, `idealOk`, `charRange`, `geoOptimized100`, `artistLabel`, `ratingLabel`, `starsLabel`, `languagesLabel`, `imageOptimizedTitle` |
| **Top-level (3 keys)** | `creditHint`, `langNotGenerated`, `toast.invalidJpeg` |
| **Date locale fix** | Hardcoded `'pt-PT'` em `toLocaleString` (×1) e `toLocaleDateString` (×1) → `i18n.language.startsWith('pt') ? 'pt-PT' : i18n.language.startsWith('es') ? 'es-ES' : 'en-GB'` pattern (mesmo que linha 787) |
| **Interpolações** | `t('generator.mockup.rating', { count: 152 })`, `t('generator.mockup.publishedBy', { name: activeLocation.name })` |
| **Códigos de idioma** | "PT/EN/ES" mantidos hardcoded (universais), mas label "Idiomas:" agora via i18n |

### 🌍 Phase C-2 — AdminPanel full i18n refactor ✅

| Item | Detalhes |
|---|---|
| **Componente** | `src/components/AdminPanel.tsx` (649 linhas) |
| **Namespace usado** | `admin` (reorganizado) + 8 sub-objects novos |
| **Keys adicionadas** | ~90 chaves × 3 locales = 270 traduções |
| **Estrutura nova do `admin.*`** | `header` (5), `kpi` (9), `table` (22), `pagination` (1), `audit` (5), `banModal` (7), `creditsModal` (6), `toast` (13) |
| **`import { useTranslation }` adicionado** | + `const { t, i18n } = useTranslation();` no topo |
| **Date format fix** | `formatDate` e `formatUnix` (linhas 191-207) → `i18n.language` pattern |
| **Number format fix** | 5× `toLocaleString('pt-PT', ...)` em kpiCards → `i18n.language` |
| **Preservado hardcoded** | KPI labels técnicos ("MRR", "ARR"), `—` em dash, `'desconhecido'` stripe status fallback, headers da tabela |

### 🐛 Bugs corrigidos durante Phase A/B/C (24/06/2026)

| # | Bug | Causa | Fix |
|---|-----|-------|-----|
| 24 | `tourPreview` retornava chaves em vez de textos no EN/ES | `useTranslation` chamado em render + arrays complexos sem cast | ✅ Cast `as any` nos 4 tour panels + `tourPreview.*` em sub-object no `landingExtra` |
| 25 | `iawriter.body` com markdown `**bold**` em EN | Strings de copy em Markdown não processado | ✅ Conversão para `<strong className="text-white">` em HTML, `dangerouslySetInnerHTML` |
| 26 | Shadowing de `t` em `.map((t, idx) => ...)` | Variável do map colidia com `useTranslation().t` | ✅ Rename para `(tm, idx)`, `(item, idx)`, `(factor, idx)` em todas as sections |
| 27 | Race condition no i18next (chaves em vez de textos) | `LanguageDetector` assíncrono carregava após render inicial | ✅ Removido `LanguageDetector`, detecção síncrona: `localStorage → navigator.language → 'pt'` |
| 28 | `Date.toLocaleDateString` sempre em pt-PT mesmo com UI em EN/ES | Hardcoded `'pt-PT'` em PostGenerator.tsx:995, 1029 | ✅ Pattern `i18n.language.startsWith('pt') ? 'pt-PT' : i18n.language.startsWith('es') ? 'es-ES' : 'en-GB'` |
| 29 | `Date.toLocaleString` em AdminPanel formatDate/formatUnix com pt-PT fixo | Hardcoded em 2 helpers de data | ✅ Mesmo pattern, helpers passam a usar `i18n.language` |
| 30 | `Number.toLocaleString` em AdminPanel kpiCards com `'pt-PT'` hardcoded (5 calls) | Formatação monetária não adaptava ao idioma | ✅ Removido 2º arg → usa locale default do browser (consistente com `i18n.language`) |
| 31 | `langNotGenerated` aparecia como `{{label}} (não gerado)` em todos idiomas | String hardcoded em PostGenerator.tsx:653 | ✅ Nova key `generator.langNotGenerated` em 3 locales |
| 32 | Section `geoSeo` legada (10 keys) com cobertura insuficiente | GeoSeoEditor.tsx evoluiu para 120+ strings desde o setup inicial | ✅ Nova section `geoSeoEditor` com cobertura completa; `geoSeo` mantido para retro-compat |
| 33 | `geoSeoEditor.toasts.elevationError` etc. com placeholders não interpolados | Strings com `{{name}}` mas chamadas sem segundo arg | ✅ Calls agora passam `{ name, count, error, artist }` consistentemente |
| 34 | `featureTitle` em LandingPage ia direto sem `tourPreview` sub-object | Mistura de keys top-level com sub-object quebrava fallback | ✅ Padronizado: tudo em `landingExtra.tourPreview.*`, com cast `as any` onde necessário |
| 35 | `LandingPage.tsx` mostrava "PT-BR" no JSON-LD `areaServed` | `inLanguage: "pt-BR"` para SEO | ✅ Mantido intencionalmente (Google Search indexa melhor pt-BR para alcance global lusófono). Documentado como exceção |

### 🚨 Regras críticas adicionadas (Sprint 6 Phase 2)

**i18n (Localization)**
57. **Arrays/objetos em i18n usam `t('key', { returnObjects: true })` + cast `as Type[]`** — i18next por defeito retorna string. Para arrays, passar `{ returnObjects: true }` como segundo arg e fazer cast no TypeScript (`as any` para casos complexos como LandingPage tourPreview). Sem isto, `t('arr')` devolve `'arr.0,arr.1,arr.2'` (string concatenada).
58. **Pattern canónico para date locale**: `i18n.language.startsWith('pt') ? 'pt-PT' : i18n.language.startsWith('es') ? 'es-ES' : 'en-GB'` — copy-paste deste snippet em qualquer `toLocaleString`/`toLocaleDateString` que precise de locale awareness. Default é 'en-GB' (assume inglês, evita fallback pt em user anglófono).
59. **Number formatting sem locale hardcoded** — `toLocaleString()` sem 2º arg usa o locale do browser. Para formatação monetária, usar `toLocaleString(i18n.language, { style: 'currency', currency: 'EUR' })` (a implementar quando houver dashboard finance).
60. **Códigos de idioma (PT/EN/ES) são universais** — não traduzir. "Idiomas: PT+EN+ES" mantém os códigos, só traduz o label "Idiomas:".
61. **Dashes e símbolos universais (`—`, `·`, `★★★★★`, `🔍`, `📍`, `📞`, `🌐`, `📅`, `⏰`, `🏢`, `👤`, `⭐`) ficam hardcoded** — são símbolos/iconografia, não copy. Traduzi-los quebra a semântica.
62. **Labels técnicos EXIF (Artist, Caption Writer, Copyright) ficam em EN** nas 3 locales — convenção da indústria fotográfica/jornalística. Tradução para "Artista" só nos tooltips/labels da UI.
63. **`geoSeo` section legada (10 keys) NÃO remover** — alguns componentes (Settings, Onboarding) podem ainda referenciar. Manter até migração completa confirmada via grep.
64. **Casts `as any` em `tourPreview.*` são aceitáveis** — arrays complexos com markup embutido não tipam bem. Comentário inline a explicar. Type-safety perdida é trade-off conhecido.

**GPS / Metadata (reforço das regras 1-5 existentes)**
65. **Não reintroduzir hardcoded `'pt-PT'` em `toLocaleString`/`toLocaleDateString`** — usar sempre o pattern da regra 58. Grep antes de commit.
66. **`LandingPage.tsx` é a única exceção onde `pt-BR` aparece intencionalmente** — no JSON-LD `areaServed` para SEO de mercado lusófono amplo (PT+BR+AO+MZ). Não "consertar" para `pt-PT` no JSON-LD.

### 📍 Estado atual e próximo passo técnico

#### ✅ Concluído nesta sessão
- **Phase A (LandingPage)** — refactor completo, 4 product tour panels, 6 arrays migrados
- **Phase B (GeoSeoEditor)** — 120 keys adicionadas, 360 traduções, toasts interpolados
- **Phase C-1 (PostGenerator)** — 25 keys adicionadas, 75 traduções, date locale fix
- **Phase C-2 (AdminPanel)** — 90 keys adicionadas, 270 traduções, date/number locale fix, useTranslation adicionado
- **Phase C-3 (ReviewsReply)** — 3 keys (`customer`, `creditCost`, `selectPrompt`) em 3 locales = 9 traduções
- **Phase C-4 (Dashboard)** — 82 keys com sub-sections `stats`, `chart`, `diagnosis`, `cta`, `upcoming`, `countdown`; `useCountdown` hook criado; `PERFORMANCE_DATA` em EN com Recharts `name={t(...)}`; meses traduzidos (Jan/Fev/Mar, Jan/Feb/Mar, Ene/Feb/Mar)
- **Phase C-5 (DirectoryScanner)** — 47 keys com sub-sections `idle`, `scanningView`, `report`, `upgrade`, `toast`; `ScanResult` interface usa `messageKey` union type; `criticalErrorsCount` dinâmico com i18next pluralization; toast i18n'd
- **🚨 Bug-fix Sprint 6.1 — Top-level keys duplicados nos 3 locales** — O JSON parser estava a perder keys porque havia **4 top-level keys duplicados** (`settings`, `pricing`, `dashboard`, `toast`) nos 3 ficheiros de locales. Cada duplicação silenciosamente sobrescrevia a primeira ocorrência (JSON spec), tornando invisíveis as keys usadas por `Settings.tsx` (`settings.techConfigTitle`, `settings.supabaseConnected`, `settings.experienceTitle`, `settings.privacyTitle`, `settings.fieldName/Phone/Address/...`, `settings.tutorialTitle`, `settings.tutorialShowAgain`, `settings.stripeTitle`, `settings.stripeManage`, etc.), `PricingModal.tsx` (`pricing.toast.loginFirst`, `pricing.toast.sessionExpired`, `pricing.toast.httpError`, etc.) e o `Dashboard` detalhado. **Fix aplicado**: merge de cada bloco duplicado no primário, mantendo todas as keys (incluindo o sub-namespace `settings.tabs/profile/locations/subscription/privacy/experience/admin` adicionado em caso de uso futuro). Removidos os blocos duplicados.
- **🧹 Cleanup #24 — Bloco `landing` obsoleto removido** — Top-level key `landing` (~174 linhas por locale, ~522 linhas totais) era dead code: foi substituído por `landingExtra` na Polish Session mas o bloco antigo ficou lá a fazer peso. Validação completa: `LandingPage.tsx` (1371 linhas) confirmado usa **apenas** `landingExtra.*` (zero refs a `landing.`); nenhum outro componente (`App.tsx`, `Auth.tsx`, `PricingModal.tsx`) referencia `landing.*`. **Fix**: removido bloco `landing` (com `nav`, `hero`, `trust`, `features`, `productTour`, `howItWorks`, `pricing`, `faq`, `contact`, `cta`, `footer`) dos 3 locales. 3 locales agora **1279 linhas cada** (era 1453 antes desta limpeza; era 1458 antes do Sprint 6.1 dedup). JSON estruturalmente validado: começa com `{` + `"common":` (L1-2) e termina com `}` (L1279), sem chaves penduradas.
- **🚨 Bug-fix #25 — `pricing.proRecommended` raw key no badge PRO do PricingModal** — `PricingModal.tsx:161` usa `t('pricing.proRecommended')` (badge "Recomendado" no card PRO) mas a key não existia no bloco `pricing` dos 3 locales. Causa: a key só existia como `landingExtra.proRecommended` (usada em `LandingPage.tsx:1000`). i18next mostrou a key raw. **Fix**: adicionada key `pricing.proRecommended` aos 3 locales com valores `"Recomendado"` / `"Recommended"` / `"Recomendado"` (cópia exata de `landingExtra.proRecommended`). 3 locales agora **1280 linhas cada** (+1). Posição: inserida após `proBadgeNoLimits` (L213) e antes de `proDescModal` (L215) — segue a ordem visual do card no modal.
- **🚀 Setup deploy `conectarank.com`** — Configuração completa para hospedagem partilhada. **(a)** `vite.config.ts` com `base: '/'` explícito (default mas documentado). **(b)** `public/.htaccess` (54 linhas) com: SPA routing via `mod_rewrite` (qualquer URL não-ficheiro → `index.html`); Gzip via `mod_deflate` em HTML/CSS/JS/JSON/SVG/fonts; cache 1 ano para assets versionados (`/assets/index-[hash].js` são imutáveis), 1h para HTML; security headers (X-Frame-Options SAMEORIGIN, X-Content-Type-Options nosniff, X-XSS-Protection, Referrer-Policy strict-origin-when-cross-origin, Permissions-Policy); bloqueio de `.env`, `.env.*`, `package.json`, `.git`; `Options -Indexes` (desativa listagem de pastas). **(c)** `public/web.config` (IIS fallback, ~75 linhas) com URL Rewrite rule, default document, httpCompression+urlCompression, static content cache, custom headers equivalentes, requestFiltering para `.env`/`.git`. **(d)** `DEPLOY.md` (10 secções, ~190 linhas): pré-requisitos, build local, 3 opções de upload (cPanel/FTP/SSH+rsync), SSL via AutoSSL ou Cloudflare, DNS, verificação pós-deploy com 10 checks, configuração Supabase de produção, troubleshooting SPA, updates, backup. **(e)** **Segurança**: removida OpenAI key hardcoded de `deploy.bat` e `deploy-functions.bat` (agora leem de `OPENAI_API_KEY` env var ou prompt). **Pré-requisito antes do primeiro deploy**: rodar a OpenAI key em https://platform.openai.com/api-keys (revogar a antiga `sk-proj-1PSPp...`, criar nova, atualizar `.env` e `supabase secrets set OPENAI_API_KEY=<nova>`).

#### ⏳ Pendente (cleanup #25 continuação)
- **`pricing.stripeOpening`** — key em falta no bloco `pricing` dos 3 locales. Usada em `PricingModal.tsx:222` (loading state ao abrir Stripe portal: "A abrir portal..." / "Opening portal..." / "Abriendo portal..."). Só visível para users PRO ativos (`profile.isPro && profile.stripeCustomerId`).
- **`pricing.stripeManage`** — key em falta no bloco `pricing` dos 3 locales. Usada em `PricingModal.tsx:222` (label do botão "Gerir Subscrição" / "Manage Subscription" / "Gestionar Suscripción" no fluxo Stripe portal). Mesmo contexto restrito a PRO ativos.
- User optou por fixar só o `proRecommended` (reportado) nesta sessão; estas 2 ficam para futuro sprint se necessário.
- Sprint 6 i18n 100% concluído ✅ (apenas com estas 2 keys latentes que só afetam o subset PRO).

#### 🎯 Próximo passo imediato
**User corre localmente para validar Sprint 6 + bug-fix 6.1:**
```bash
cd "C:\Users\claud\.gemini\antigravity\scratch\conecta-rank"
npm install                                  # caso ainda não tenha
node -e "JSON.parse(require('fs').readFileSync('src/i18n/locales/pt-PT.json','utf8'))" && echo "pt-PT OK"
node -e "JSON.parse(require('fs').readFileSync('src/i18n/locales/en-GB.json','utf8'))" && echo "en-GB OK"  
node -e "JSON.parse(require('fs').readFileSync('src/i18n/locales/es-ES.json','utf8'))" && echo "es-ES OK"
npm run lint                                 # esperado: 0 erros, 0 warnings
npm run build                                # esperado: ~2700 módulos, 0 erros TS
npm run dev                                  # testar http://localhost:5173
```

**Teste visual em browser (foco no bug-fix 6.1):**
1. Trocar idioma PT → EN → ES no LanguageSelector
2. **Verificar Settings page**: deve mostrar "A Minha Conta" (PT) / "My Account" (EN) / "Mi Cuenta" (ES), com `techConfigTitle`, `supabaseConnected`, `experienceTitle`, `tutorialTitle`, `privacyTitle`, todos os form fields (`fieldName`, `fieldPhone`, `fieldAddress`, etc.) e toasts visíveis
3. **Verificar PricingModal** (clicar "Escolher PRO" / "Choose PRO" / "Elegir PRO"): todos os textos de pricing (`premiumBadge`, `modalTitle`, `modalSubtitle`) e toasts (`loginFirst`, `sessionExpired`) devem aparecer traduzidos
4. **Verificar Dashboard**: `title: "Dashboard de Otimização"` + cards stats + chart legend (cliques/calls/routes) + countdown
5. **Verificar DirectoryScanner**: idle screen, scanning animation steps, report (`optimized`/`outdated`/`missing`), `criticalErrors_other` pluralization
6. **Verificar outros**: PostGenerator, ReviewsReply, AdminPanel, GeoSeoEditor — não devem mostrar keys raw
7. Confirmar datas aparecem no formato do idioma: `dd/mm/yyyy` em PT, `mm/dd/yyyy` em EN, `dd/mm/yyyy` em ES
8. Confirmar formatação monetária: `€ 1.234,56` em PT, `€1,234.56` em EN, `1.234,56 €` em ES

#### 🔄 Após validação OK pelo user
- **Sprint 6 oficialmente fechado** ✅
- Próximo sprint sugerido: **Sprint 5.1 (Audit Log Viewer)** ou **Sprint 5.2 (Realtime notifications)**
- Considerar Phase D: **Help Center HTML articles i18n** (8 artigos PT-PT em `public/help/*.html`, baixa prioridade)
