# Conecta Rank — Guia de Deploy em Hospedagem Partilhada (Apache / IIS)

**Domínio alvo:** `conectarank.com`
**Build output:** pasta `dist/` (gerada por `npm run build`)

---

## 1. Pré-requisitos (no teu PC local)

- Node.js 18+ instalado
- Git (para clonar o repositório)
- Acesso à hospedagem (cPanel / Plesk / FTP)
- OpenAI key **rodada** (revoga a antiga e gera uma nova em https://platform.openai.com/api-keys)

---

## 2. Build local (gera `dist/`)

```bash
cd "C:\Users\claud\.gemini\antigravity\scratch\conecta-rank"

# 1. Instalar dependências (primeira vez)
npm install

# 2. Verificar lint (0 erros esperado)
npm run lint

# 3. Build de produção
npm run build
```

Resultado: pasta `dist/` criada com:
```
dist/
├── index.html
├── assets/
│   ├── index-[hash].js
│   ├── index-[hash].css
│   ├── vendor-react-[hash].js
│   ├── vendor-recharts-[hash].js
│   └── vendor-lucide-[hash].js
├── web.config          (IIS fallback)
├── .htaccess           (Apache config)
├── favicon.ico
└── (outros assets publicos)
```

> ⚠️ **Importante**: os ficheiros `.htaccess` e `web.config` são automaticamente copiados para `dist/` durante o build porque estão em `public/`.

---

## 3. Upload para a hospedagem

### Opção A: cPanel File Manager (mais comum)

1. Login em `https://conectarank.com:2083` (ou `cpanel.conectarank.com`)
2. **File Manager** → navega para `public_html/`
3. (Opcional) Cria uma subpasta se não for deploy no root (ex: `public_html/app/`)
4. **Upload** da pasta `dist/` por completo (zip + extract é mais rápido que upload individual):
   - No teu PC: zipa a pasta `dist/` inteira → `dist.zip`
   - No cPanel: upload `dist.zip` para `public_html/`
   - Clica com botão direito → **Extract** → confirma
   - Move o conteúdo extraído de `dist/` para `public_html/` (raiz)
   - Apaga `dist/` (pasta vazia) e `dist.zip`
5. Verifica que `public_html/` contém: `index.html`, `.htaccess`, `web.config` (se IIS), `assets/`, etc.

### Opção B: FTP (FileZilla, WinSCP)

1. Conecta com as credenciais FTP da hospedagem (host: `ftp.conectarank.com` ou IP)
2. Vai para `public_html/`
3. Arrasta o **conteúdo** de `dist/` (não a pasta `dist/` em si) para `public_html/`
4. Garante permissões 644 nos ficheiros e 755 nas pastas

### Opção C: SSH + rsync (avançado)

```bash
rsync -avz --delete dist/ user@conectarank.com:~/public_html/
```

---

## 4. Configurar SSL (HTTPS)

A maioria das hospedagens partilhadas tem Let's Encrypt gratuito via cPanel:

1. cPanel → **SSL/TLS Status** ou **AutoSSL**
2. Clica em **Run AutoSSL** para `conectarank.com`
3. Aguarda 1-2 min até certificado ser emitido
4. Ativa **Force HTTPS Redirect** no mesmo painel

Se o hosting não tiver AutoSSL, considera Cloudflare (gratuito):
1. Aponta nameservers do domínio para Cloudflare
2. Ativa proxy + SSL/TLS = Full
3. Adiciona regra de redirect HTTP→HTTPS

---

## 5. Configurar DNS (se domínio for novo na hospedagem)

1. No painel do domínio (registrar) aponta:
   - `A` record `@` → IP da hospedagem
   - `A` record `www` → IP da hospedagem
   - (Opcional) `CNAME` `www` → `conectarank.com`
2. Propagação: 1-24h

---

## 6. Verificação pós-deploy

Abre `https://conectarank.com` num browser e verifica:

- [ ] Landing page carrega (hero, features, simulator)
- [ ] Language selector funciona (PT → EN → ES)
- [ ] Botão "Começar" / "Start" / "Empezar" leva ao Auth
- [ ] Login com Supabase funciona
- [ ] Dashboard, Geo-SEO Editor, Post Generator, Reviews Reply, Directory Scanner, Settings — todos abrem
- [ ] **Refresh de página numa rota interna** (ex: `/dashboard`, `/settings`) — deve mostrar a página, NÃO erro 404 (testa o SPA routing)
- [ ] DevTools → Network → verifica que os assets `index-[hash].js` carregam com 200
- [ ] DevTools → Console → zero erros vermelhos
- [ ] Stripe checkout funciona (testa com `4242 4242 4242 4242`)
- [ ] Directory Scanner funciona (cria 1 location, faz scan)

---

## 7. Configurar Supabase para produção

1. **Authentication → URL Configuration**:
   - Site URL: `https://conectarank.com`
   - Redirect URLs: adiciona `https://conectarank.com/**`

2. **Edge Functions → Secrets** (via `supabase secrets set`):
   ```bash
   supabase secrets set OPENAI_API_KEY=<nova-chave-openai>
   supabase secrets set STRIPE_API_KEY=<chave-stripe-producao>
   supabase secrets set STRIPE_WEBHOOK_SECRET=<webhook-secret>
   supabase secrets set STRIPE_PRICE_PRO_MONTHLY=<price-id>
   supabase secrets set STRIPE_PRICE_PRO_ANNUAL=<price-id>
   ```

3. **Stripe → Webhooks**:
   - Endpoint: `https://<teu-project-ref>.supabase.co/functions/v1/stripe-webhook`
   - Eventos: `checkout.session.completed`, `customer.subscription.updated`, `customer.subscription.deleted`, `invoice.payment_failed`

4. **Re-deploy das Edge Functions** (se ainda não estão deployadas em prod):
   ```bash
   supabase functions deploy create-checkout-session
   supabase functions deploy stripe-webhook
   supabase functions deploy openai-completion
   ```

---

## 8. SPA Routing — troubleshooting

**Sintoma**: refresh de página em `/dashboard` dá 404.
**Causa**: o servidor Apache/IIS não sabe que é uma SPA — tenta servir `/dashboard` como ficheiro, não existe, devolve 404.
**Fix**: os ficheiros `.htaccess` (Apache) e `web.config` (IIS) na pasta `public/` (que são copiados para `dist/` no build) já tratam disto. Se o problema persistir:

- **Apache**: confirma que `mod_rewrite` está ativo. Em cPanel: **MultiPHP INI Editor** → verifica, ou contacta suporte.
- **IIS**: confirma que **URL Rewrite Module** está instalado. Em Plesk: **Website & Domains** → **IIS Settings**.
- **Alternativa manual** (cPanel): adiciona no `.htaccess` na raiz do domínio:
  ```apache
  RewriteEngine On
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{REQUEST_FILENAME} !-d
  RewriteRule ^ index.html [L]
  ```

---

## 9. Updates futuros

Para enviar uma nova versão:

1. Local: `npm run build`
2. Upload de `dist/` (conteúdo) para a hospedagem
3. Limpar cache do browser (Ctrl+F5) ou Cloudflare cache (se aplicável)
4. Validar com checklist do passo 6

> **Dica**: usa um versionamento semântico no commit e no changelog (ex: `v1.0.0`, `v1.0.1`, `v1.1.0`).

---

## 10. Backup

- **BD Supabase**: backups automáticos diários (plano gratuito retém 7 dias). Plano Pro retém 30 dias.
- **Código fonte**: está no Git (local + GitHub/GitLab).
- **Ficheiros de build (`dist/`)**: não precisas de fazer backup — são regeneráveis com `npm run build`.
- **Variáveis de ambiente** (Supabase secrets, Stripe keys): mantém uma cópia segura num password manager (1Password, Bitwarden, KeePass).
