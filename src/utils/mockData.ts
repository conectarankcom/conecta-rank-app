import { getSupabaseClient } from './supabase';
import { simulateLocalAiPost, simulateLocalReviewReply } from '../data/simulations';

async function callOpenAiViaProxy(messages: { role: string; content: string }[], temperature: number, maxTokens: number): Promise<string | null> {
  try {
    console.info('[OpenAI Proxy] A chamar /api/openai/chat/completions...');
    const res = await fetch('/api/openai/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'gpt-4o',
        messages,
        temperature,
        max_tokens: maxTokens,
      }),
    });
    if (!res.ok) {
      const text = await res.text();
      console.error(`[OpenAI Proxy] HTTP ${res.status}: ${text}`);
      return null;
    }
    const data = await res.json();
    return data?.choices?.[0]?.message?.content ?? null;
  } catch (err) {
    console.error('[OpenAI Proxy] Exceção:', err);
    return null;
  }
}

async function callEdgeFunction(messages: { role: string; content: string }[], temperature: number, maxTokens: number): Promise<string | null> {
  let supabase = null;
  try {
    supabase = getSupabaseClient();
  } catch {
    console.warn('[OpenAI Edge] Supabase não configurado');
    return null;
  }
  if (!supabase) return null;
  try {
    console.info('[OpenAI Edge] A chamar openai-completion...');
    const { data, error } = await supabase.functions.invoke('openai-completion', {
      body: { model: 'gpt-4o', messages, temperature, max_tokens: maxTokens },
    });
    if (error) {
      console.error('[OpenAI Edge] Erro:', error);
      throw error;
    }
    return data?.choices?.[0]?.message?.content ?? null;
  } catch {
    return null;
  }
}

// Gera postagem com Inteligência Artificial (GPT-4o via Edge Function) ou Simulação Premium
export async function generateAiPost(
  promptText: string, 
  keywords: string[], 
  locationName: string,
  city: string,
  address: string
): Promise<string> {

  const systemPrompt = `Você é o redator de elite e copywriter especialista em Geo-SEO de alta conversão para o Google Business Profile (GMB) do Conecta Rank.
Escreva um artigo de altíssimo valor e persuasão para o negócio "${locationName}", localizado em "${city}" (Endereço completo: ${address}).

Instruções Estruturais e de Copywriting:
1. NÃO use introduções clichês ou genéricas como "Procura por...", "Quando pensamos em...", "Somos especialistas em...". Comece com um gancho forte, instigante ou uma pergunta direta sobre a necessidade/dor do cliente local.
2. Utilize o framework clássico de copywriting PAS (Problema, Agitação da Dor, Solução) de forma elegante ao longo dos parágrafos, gerando desejo imediato no leitor.
3. Destaque os diferenciais e a proposta de valor única do negócio, focando em benefícios reais e em gerar valor indiscutível para quem mora na região.
4. Insira de forma fluida, natural e com alta relevância de SEO as seguintes palavras-chave (destacando-as no contexto): ${keywords.join(', ')}.
5. Como o público-alvo é local (especialmente em Portugal), use termos e expressões do português europeu caso aplicável (ex: equipa, telemóvel, agendamento, freguesia, proximidade) de forma orgânica.
6. Regra Crítica de Caracteres: O texto gerado DEVE ter obrigatoriamente entre 1300 e 1480 caracteres totais (contando espaços e parágrafos), nunca ultrapassando o limite máximo de 1500 caracteres, garantindo excelente densidade de palavras-chave para o algoritmo de indexação do Google.
7. Formatação: NÃO utilize formatações Markdown como negrito (**), itálico (*) ou listas com marcadores. Divida o texto em parágrafos limpos e bem estruturados separados por linhas em branco.`;

  const userPrompt = `Crie uma publicação engajadora sobre: "${promptText}".`;
  const messages = [
    { role: 'system' as const, content: systemPrompt },
    { role: 'user' as const, content: userPrompt },
  ];

  // 1. Tenta Edge Function do Supabase (seguro, chave no servidor)
  const edgeResult = await callEdgeFunction(messages, 0.8, 700);
  if (edgeResult) {
    console.info('[OpenAI] Usou Edge Function Supabase');
    return cleanPostFormatting(edgeResult);
  }
  console.warn('[OpenAI] Edge Function falhou');

  // 2. Fallback: proxy Vite (requer VITE_OPENAI_API_KEY no .env)
  const proxyResult = await callOpenAiViaProxy(messages, 0.8, 700);
  if (proxyResult) {
    console.info('[OpenAI] Usou proxy Vite');
    return cleanPostFormatting(proxyResult);
  }
  console.warn('[OpenAI] Proxy Vite falhou');

  // 3. Último fallback: simulação local
  console.warn('[OpenAI] A usar simulação local (texto genérico)');
  return simulateLocalAiPost(promptText, keywords, locationName);
}

// Limpa caracteres indesejados e garante limite máximo absoluto de 1500 caracteres de forma inteligente
function cleanPostFormatting(text: string): string {
  let cleaned = text.replace(/\*\*?/g, '').trim();
  
  // Limite absoluto do Google Business Profile
  const ABSOLUTE_MAX = 1500;
  if (cleaned.length > ABSOLUTE_MAX) {
    // Tenta cortar no final da última frase completa que caiba em 1500 caracteres
    const truncated = cleaned.substring(0, ABSOLUTE_MAX);
    const lastPeriod = truncated.lastIndexOf('.');
    const lastExclamation = truncated.lastIndexOf('!');
    const lastQuestion = truncated.lastIndexOf('?');
    const cutIndex = Math.max(lastPeriod, lastExclamation, lastQuestion);
    
    // Se achou uma pontuação de fim de frase razoável (acima de 1000 caracteres), corta nela
    if (cutIndex > 1000) {
      cleaned = cleaned.substring(0, cutIndex + 1).trim();
    } else {
      cleaned = truncated.trim();
    }
  }
  
  return cleaned;
}

// Gera resposta de IA para avaliações/reviews (via Edge Function Supabase) ou simulação local
export async function generateAiReviewReply(comment: string, rating: number, locationName: string): Promise<string> {
  const systemPrompt = `Você é o gerente empático do estabelecimento "${locationName}".
Sua tarefa é responder de forma extremamente humana, empática e profissional à avaliação de um cliente no Google Maps.
O cliente deixou uma nota de ${rating} estrelas de 5.
Regras Críticas:
1. Identifique o tom do comentário do cliente: se for positivo, seja alegre, agradecido e caloroso. Se for negativo ou neutro, seja empático, peça desculpas sinceras, mostre vontade de corrigir e convide para um contato direto.
2. A resposta deve ser curta (entre 2 a 4 frases), natural e com tom 100% de conversa humana.`;

  const userComment = `Comentário do cliente: "${comment || '(Sem comentário escrito)'}"`;
  const messages = [
    { role: 'system' as const, content: systemPrompt },
    { role: 'user' as const, content: userComment },
  ];

  // 1. Tenta Edge Function do Supabase
  const edgeResult = await callEdgeFunction(messages, 0.7, 150);
  if (edgeResult) return edgeResult.trim();

  // 2. Fallback: proxy Vite
  const proxyResult = await callOpenAiViaProxy(messages, 0.7, 150);
  if (proxyResult) return proxyResult.trim();

  // 3. Último fallback: simulação local
  return simulateLocalReviewReply(comment, rating);
}

export type TargetLanguage = 'en' | 'es';

const LANGUAGE_NAMES: Record<TargetLanguage, string> = {
  en: 'English (British)',
  es: 'Spanish (European/Iberian)',
};

const LANGUAGE_INSTRUCTIONS: Record<TargetLanguage, string> = {
  en: 'Translate the text to natural, professional British English. Keep the same tone, structure, paragraph breaks, and approximate length. Do not add commentary, do not summarize — translate faithfully. Do not include the original Portuguese text.',
  es: 'Traduce el texto al español natural y profesional de España. Mantén el mismo tono, estructura, saltos de párrafo y longitud aproximada. No añadas comentarios, no resumas — traduce fielmente. No incluyas el texto original en portugués.',
};

export async function translateText(
  text: string,
  targetLang: TargetLanguage,
  context: 'post' | 'review' = 'post'
): Promise<string> {
  if (!text || !text.trim()) return '';

  const systemPrompt = `You are a professional translator. Your only task is to translate texts between languages, preserving the original tone, formatting, and approximate length.

Target language: ${LANGUAGE_NAMES[targetLang]}

${LANGUAGE_INSTRUCTIONS[targetLang]}

Context: This is ${context === 'post' ? 'a Google Business Profile post (Geo-SEO content for a local business)' : 'a reply to a customer review on Google Maps'}. Adapt idioms and cultural references naturally to the target language audience.`;

  const messages = [
    { role: 'system' as const, content: systemPrompt },
    { role: 'user' as const, content: text },
  ];

  const maxTokens = context === 'post' ? 800 : 200;

  const edgeResult = await callEdgeFunction(messages, 0.3, maxTokens);
  if (edgeResult) return edgeResult.trim();

  const proxyResult = await callOpenAiViaProxy(messages, 0.3, maxTokens);
  if (proxyResult) return proxyResult.trim();

  return text;
}

export async function translatePost(
  text: string,
  targetLang: TargetLanguage
): Promise<string> {
  return translateText(text, targetLang, 'post');
}

export async function translateReview(
  text: string,
  targetLang: TargetLanguage
): Promise<string> {
  return translateText(text, targetLang, 'review');
}
