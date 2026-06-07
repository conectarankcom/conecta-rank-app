# Conecta Rank — Setup Script
# Requer: Node.js, Supabase CLI (npm i -g supabase)

param(
  [string]$OpenAiKey = "",
  [string]$StripeKey = "",
  [string]$StripeWebhookSecret = ""
)

Write-Host "=== Conecta Rank Setup ===" -ForegroundColor Cyan
Write-Host ""

# 1. Verificar dependências
$missing = @()
if (-not (Get-Command "node" -ErrorAction SilentlyContinue)) { $missing += "Node.js" }
if (-not (Get-Command "supabase" -ErrorAction SilentlyContinue)) { $missing += "Supabase CLI (npm i -g supabase)" }

if ($missing.Count -gt 0) {
  Write-Host "Faltam dependências:" -ForegroundColor Red
  $missing | ForEach-Object { Write-Host "  - $_" }
  exit 1
}

Write-Host "[OK] Node.js" -ForegroundColor Green
Write-Host "[OK] Supabase CLI" -ForegroundColor Green
Write-Host ""

# 2. Pedir chaves se não foram passadas como argumento
if (-not $OpenAiKey) {
  $OpenAiKey = Read-Host "OpenAI API Key (sk-...)"
}
if (-not $StripeKey) {
  $StripeKey = Read-Host "Stripe Secret Key (sk_live_... ou sk_test_...)"
}
if (-not $StripeWebhookSecret) {
  $StripeWebhookSecret = Read-Host "Stripe Webhook Secret (whsec_...)"
}
$StripePriceMonthly = Read-Host "Stripe Price ID para PRO Mensal (price_...) [ENTER para saltar]"
$StripePriceAnnual = Read-Host "Stripe Price ID para PRO Anual (price_...) [ENTER para saltar]"

Write-Host ""

# 3. Configurar .env para desenvolvimento local
$envContent = @"
# Supabase (obrigatório para auth, db, edge functions)
VITE_SUPABASE_URL=https://hytnjrpboxnyohvwesll.supabase.co
VITE_SUPABASE_ANON_KEY=sb_publishable_md2mGHs2Jzp5hXD7MbSX7w_leaXnkxA

# OpenAI — necessário para o proxy de desenvolvimento
VITE_OPENAI_API_KEY=$OpenAiKey
"@

Set-Content -Path ".env" -Value $envContent -Force
Write-Host "[OK] .env atualizado" -ForegroundColor Green

# 4. Configurar secrets no Supabase
Write-Host "A configurar secrets no Supabase..." -ForegroundColor Yellow
Write-Host ""

supabase secrets set OPENAI_API_KEY=$OpenAiKey
if ($LASTEXITCODE -ne 0) { Write-Host "[ERRO] OPENAI_API_KEY" -ForegroundColor Red; exit 1 }
Write-Host "[OK] OPENAI_API_KEY" -ForegroundColor Green

supabase secrets set STRIPE_API_KEY=$StripeKey
if ($LASTEXITCODE -ne 0) { Write-Host "[ERRO] STRIPE_API_KEY" -ForegroundColor Red; exit 1 }
Write-Host "[OK] STRIPE_API_KEY" -ForegroundColor Green

supabase secrets set STRIPE_WEBHOOK_SECRET=$StripeWebhookSecret
if ($LASTEXITCODE -ne 0) { Write-Host "[ERRO] STRIPE_WEBHOOK_SECRET" -ForegroundColor Red; exit 1 }
Write-Host "[OK] STRIPE_WEBHOOK_SECRET" -ForegroundColor Green

if ($StripePriceMonthly) {
  supabase secrets set STRIPE_PRICE_PRO_MONTHLY=$StripePriceMonthly
  if ($LASTEXITCODE -eq 0) { Write-Host "[OK] STRIPE_PRICE_PRO_MONTHLY" -ForegroundColor Green }
}
if ($StripePriceAnnual) {
  supabase secrets set STRIPE_PRICE_PRO_ANNUAL=$StripePriceAnnual
  if ($LASTEXITCODE -eq 0) { Write-Host "[OK] STRIPE_PRICE_PRO_ANNUAL" -ForegroundColor Green }
}

Write-Host ""
Write-Host "=== Setup concluído com sucesso! ===" -ForegroundColor Cyan
Write-Host ""
Write-Host "Nota: Cria os preços no Stripe Dashboard (https://dashboard.stripe.com/products) e depois corre:" -ForegroundColor Yellow
Write-Host "  supabase secrets set STRIPE_PRICE_PRO_MONTHLY=price_xxx" -ForegroundColor White
Write-Host "  supabase secrets set STRIPE_PRICE_PRO_ANNUAL=price_xxx" -ForegroundColor White
Write-Host ""
Write-Host "Comandos úteis:" -ForegroundColor White
Write-Host "  npm run dev          — Iniciar servidor de desenvolvimento"
Write-Host "  npm run build        — Compilar para produção"
Write-Host "  supabase start       — Iniciar Supabase local"
Write-Host "  supabase functions serve --env-file .env  — Testar Edge Functions"
