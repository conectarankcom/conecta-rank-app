@echo off
title Conecta Rank - Deploy
cd /d "%~dp0"

echo PASSO 1: Instalar Supabase CLI
call npm install -g supabase

echo.
echo PASSO 2: Fazer deploy das funcoes
call supabase functions deploy create-checkout-session
call supabase functions deploy stripe-webhook
call supabase functions deploy openai-completion

echo.
echo PASSO 3: Configurar chave OpenAI
if defined OPENAI_API_KEY (
    echo A usar chave OpenAI da variavel de ambiente OPENAI_API_KEY.
    call supabase secrets set OPENAI_API_KEY=%OPENAI_API_KEY%
) else (
    echo OPENAI_API_KEY nao definida no ambiente.
    set /p openai_key="Cola a tua chave OpenAI (sk-proj-...): "
    if not "%openai_key%"=="" (
        call supabase secrets set OPENAI_API_KEY=%openai_key%
    ) else (
        echo AVISO: nenhuma chave definida. Corre mais tarde: supabase secrets set OPENAI_API_KEY=...
    )
)

echo.
echo === CONCLUIDO! ===
echo Agora corre: npm run dev
pause
