@echo off
title Conecta Rank - Deploy Edge Functions
cd /d "%~dp0"

echo.
echo === CONECTA RANK - DEPLOY EDGE FUNCTIONS ===
echo.
echo Vai fazer deploy de 3 funcoes no Supabase.
echo.
echo IMPORTANTE: Precisas do Node.js instalado e do Supabase CLI.
echo Se nao tiveres o Supabase CLI, este script instala automaticamente.
echo.
pause

echo.
echo [1/5] A verificar Node.js...
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo ERRO: Node.js nao encontrado. Instala em: https://nodejs.org
    pause
    exit /b 1
)
echo OK - Node.js encontrado

echo.
echo [2/5] A verificar Supabase CLI...
where supabase >nul 2>nul
if %errorlevel% neq 0 (
    echo Supabase CLI nao encontrado. A instalar...
    call npm install -g supabase
    if %errorlevel% neq 0 (
        echo ERRO ao instalar Supabase CLI
        pause
        exit /b 1
    )
    echo Supabase CLI instalado com sucesso!
) else (
    echo OK - Supabase CLI encontrado
)

echo.
echo [3/5] A fazer deploy das Edge Functions...
echo.

echo --- create-checkout-session ---
call supabase functions deploy create-checkout-session
if %errorlevel% neq 0 (
    echo AVISO: Podes precisar de fazer supabase link primeiro.
    echo A tentar mesmo assim...
)

echo.
echo --- stripe-webhook ---
call supabase functions deploy stripe-webhook

echo.
echo --- openai-completion ---
call supabase functions deploy openai-completion

echo.
echo [4/5] Deploy concluido! Agora vamos configurar as secrets.
echo.
echo NOTA: Se tiveres as chaves Stripe, coloca-as aqui.
echo Caso contrario, carrega Enter para saltar.
echo.

set /p stripe_key="Stripe Secret Key (ou Enter para saltar): "
if not "%stripe_key%"=="" (
    call supabase secrets set STRIPE_API_KEY=%stripe_key%
)

set /p stripe_wh="Stripe Webhook Secret (ou Enter para saltar): "
if not "%stripe_wh%"=="" (
    call supabase secrets set STRIPE_WEBHOOK_SECRET=%stripe_wh%
)

set /p stripe_monthly="Stripe Price ID PRO Mensal (ou Enter para saltar): "
if not "%stripe_monthly%"=="" (
    call supabase secrets set STRIPE_PRICE_PRO_MONTHLY=%stripe_monthly%
)

set /p stripe_annual="Stripe Price ID PRO Anual (ou Enter para saltar): "
if not "%stripe_annual%"=="" (
    call supabase secrets set STRIPE_PRICE_PRO_ANNUAL=%stripe_annual%
)

echo.
echo [5/5] A configurar chave OpenAI...
if defined OPENAI_API_KEY (
    echo A usar chave OpenAI da variavel de ambiente OPENAI_API_KEY.
    call supabase secrets set OPENAI_API_KEY=%OPENAI_API_KEY%
) else (
    echo OPENAI_API_KEY nao definida no ambiente.
    set /p openai_key="Cola a tua chave OpenAI (sk-proj-...): "
    if not "%openai_key%"=="" (
        call supabase secrets set OPENAI_API_KEY=%openai_key%
    ) else (
        echo AVISO: chave nao definida. Corre mais tarde: supabase secrets set OPENAI_API_KEY=...
    )
)

echo.
echo === CONCLUIDO! ===
echo.
echo Agora abre o teu terminal normal e corre: npm run dev
echo Depois testa clicar em Upgrade - Assinar PRO.
echo.
pause
