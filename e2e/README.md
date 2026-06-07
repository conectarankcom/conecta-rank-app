# Testes E2E (Playwright)

Suite de testes end-to-end que valida fluxos críticos do Conecta Rank: auth, Geo-SEO, posts, LGPD, admin e Help Center.

## Setup (1 vez)

```bash
# 1. Instalar dependências (inclui @playwright/test)
npm install

# 2. Descarregar binários do Chromium (~170 MB)
npx playwright install chromium

# 3. Garantir que .env.local tem as credenciais do Supabase
# (URL + ANON_KEY do teu projeto)
```

## Como correr

```bash
# Todos os testes (headless, ~2-5 min)
npm run test:e2e

# Modo UI (recomendado para debug)
npm run test:e2e:ui

# Headed (vê o browser a trabalhar)
npm run test:e2e:headed

# Debug passo-a-passo
npm run test:e2e:debug

# Ver relatório HTML da última execução
npm run test:e2e:report
```

## Ficheiros

| Ficheiro | Cobre |
|---|---|
| `smoke.spec.ts` | Landing page, privacidade, termos, Help Center |
| `auth.spec.ts` | Signup, login, logout, validação de erros |
| `locations.spec.ts` | Editor Geo-SEO, criar localização |
| `posts.spec.ts` | Gerador de Posts (UI) |
| `help.spec.ts` | Artigos, search, sitemap, robots |
| `settings.spec.ts` | LGPD export, modal de eliminação |
| `admin.spec.ts` | Gate admin (não-admin não vê o link) |
| `fixtures.ts` | Helpers: `signUpNewUser`, `signIn`, `skipOnboardingIfVisible`, `uniqueEmail` |

## Configuração

- **`playwright.config.ts`** (na raiz) — webServer arranca `npm run dev` automaticamente
- **`workers: 1`** — testes correm em série (evita race conditions no Supabase)
- **`fullyParallel: false`** —mesmo motivo
- **Base URL:** `http://127.0.0.1:5173`
- **Locale:** `pt-PT` (data/hora europeia)
- **Trace + screenshot:** apenas em falhas (`on-first-retry` / `only-on-failure`)

## Como os testes isolam dados

Cada `test()` que cria utilizadores usa `uniqueEmail('prefixo')` que gera emails como `signup-1717593000000-abc123@conectarank.test`. Não há cleanup automático — os utilizadores de teste ficam no Supabase. Para um projeto de produção real, adiciona um `afterAll()` que chame a Edge Function `delete-user-account` com SERVICE_ROLE_KEY. **Não foi adicionado** neste MVP porque:
1. Aumenta complexidade (precisa de SERVICE_ROLE_KEY no test runner)
2. O Supabase free tier tem 50k MAU — alguns users de teste não são problema
3. O user pode limpar manualmente via SQL: `DELETE FROM auth.users WHERE email LIKE '%@conectarank.test';`

## Adicionar novo teste

```ts
import { test, expect } from './fixtures';

test('Meu novo cenário', async ({ authedPage }) => {
  // authedPage já tem um user novo e onboarding pulado
  await authedPage.getByRole('button', { name: /configura\u00e7\u00f5es/i }).click();
  await expect(authedPage.getByText(/conta/i)).toBeVisible();
});
```

Para testes que **não** precisam de auth, usa `page` direto:

```ts
test('Landing carrega', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});
```

## Seletores

Preferimos:
- `getByRole()` — mais robusto
- `getByPlaceholder()` — para inputs
- `getByText()` — para texto visível
- **Evitar** `data-testid` por agora (a UI é PT-PT estável)

Se um teste falhar porque o texto mudou, **atualiza o teste, não o componente** (a não ser que o copy tenha sido mesmo melhorado).

## Limitações conhecidas

- ⚠️ **Email verification:** testes que criam user podem receber "Verifique o seu email" em vez de entrar no dashboard, se a confirmação por email estiver ativa no Supabase. Solução: no Supabase Dashboard → Authentication → Providers → Email → desativar "Confirm email" para o ambiente de teste, OU usar a flag `email_confirm: true` via admin API (não implementado).
- ⚠️ **Stripe payment flow** não está testado E2E (requer Stripe test mode + webhook configurado). O Customer Portal é testado indiretamente via `settings.spec.ts`.
- ⚠️ **OpenAI** não é mockado — os testes que geram posts dependem do fallback triplo (Edge Function → proxy Vite → simulação local). Em dev, o proxy Vite está disponível. Em CI, só a simulação local funciona.
- ⚠️ **Não testa o admin panel real** (lista, ban, KPIs) — requer um user admin pré-configurado no Supabase. O teste está `test.skip()` em `admin.spec.ts` com TODO.

## Próximos passos

- [ ] CI no GitHub Actions (matrix: chromium + webkit + firefox)
- [ ] Visual regression tests (Playwright `toHaveScreenshot()`)
- [ ] API mocking (intercept Supabase + Stripe requests)
- [ ] Test admin panel com user admin real
- [ ] Test Stripe checkout com Stripe CLI (`stripe trigger checkout.session.completed`)
