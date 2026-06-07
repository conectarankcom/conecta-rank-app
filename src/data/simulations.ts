import data from './simulations.json';

function resolveTemplate(text: string, vars: Record<string, string>): string {
  return text.replace(/\{\{(\w+)\}\}/g, (_, key) => vars[key] || '');
}

export function simulateLocalAiPost(prompt: string, keywords: string[], locationName: string): string {
  const kwStr = (prompt + ' ' + keywords.join(' ')).toLowerCase();

  let template: typeof data.posts.barbearia;
  let defaultKw: string[];

  if (data.posts.barbearia.keywords.some(k => kwStr.includes(k))) {
    template = data.posts.barbearia;
    defaultKw = ['barbearia tradicional', 'corte de cabelo masculino', 'design de barba personalizado'];
  } else if (data.posts.restaurante.keywords.some(k => kwStr.includes(k))) {
    template = data.posts.restaurante;
    defaultKw = ['gastronomia tradicional', 'ingredientes frescos locais', 'experiência gastronómica única'];
  } else {
    template = data.posts.generic;
    defaultKw = ['soluções sob medida', 'equipa de especialistas', 'resultado de excelência'];
  }

  const kw1 = keywords[0] || defaultKw[0];
  const kw2 = keywords[1] || defaultKw[1];
  const kw3 = keywords[2] || defaultKw[2];

  const paragraphs = template.paragraphs.map(p =>
    resolveTemplate(p, { locationName, kw1, kw2, kw3 })
  );

  let combined = paragraphs.join('\n\n');
  const { targetMin, targetMax, truncationSuffix } = data.formats;

  if (combined.length < targetMin) {
    combined += resolveTemplate(template.paddingTemplate, { paddingKw: kw1 });
  }

  if (combined.length > targetMax) {
    combined = combined.substring(0, targetMax - truncationSuffix.length) + truncationSuffix;
  }

  return combined;
}

export function simulateLocalReviewReply(_comment: string, rating: number): string {
  const pool = rating >= 4 ? data.reviews.highRating : data.reviews.lowRating;
  return pool[Math.floor(Math.random() * pool.length)];
}
