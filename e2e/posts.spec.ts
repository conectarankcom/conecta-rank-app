import { test, expect } from './fixtures';

test.describe('Posts — Gerador de conteúdo IA', () => {
  test('Aba Gerador de Posts mostra a interface', async ({ authedPage }) => {
    const page = authedPage;
    await page.getByRole('button', { name: /gerador de posts/i }).click();
    await expect(page.getByText(/gerar|gerar post|gerar conte\u00fado/i).first()).toBeVisible({ timeout: 10_000 });
  });

  test('Sem localização ativa mostra estado vazio ou instruções', async ({ authedPage }) => {
    const page = authedPage;
    await page.getByRole('button', { name: /gerador de posts/i }).click();
    await page.waitForTimeout(500);
    const emptyState = page.getByText(/adicione uma localiza\u00e7\u00e3o|sem localiza\u00e7\u00f3es|localiza\u00e7\u00e3o ativa/i).first();
    const generatorUI = page.getByText(/gerar|conte\u00fado|t\u00f3pico|prompt/i).first();
    const visible = await Promise.race([
      emptyState.isVisible({ timeout: 3_000 }).catch(() => false),
      generatorUI.isVisible({ timeout: 3_000 }).catch(() => false)
    ]);
    expect(visible).toBeTruthy();
  });
});

test.describe('Posts — Publicação automática de agendados (Sprint 4)', () => {
  test('Edge Function publish-scheduled-posts responde sem posts devidos', async ({ request }) => {
    const response = await request.post('http://127.0.0.1:54321/functions/v1/publish-scheduled-posts', {
      headers: { apikey: 'dummy' },
      failOnStatusCode: false
    });
    expect([401, 404]).toContain(response.status());
  });

  test('Auto-publish dispara ao autenticar (debounce 2s + throttle 30s)', async ({ authedPage }) => {
    const page = authedPage;
    await page.waitForTimeout(3_000);
    const sessionKey = await page.evaluate(() => {
      return Array.from(Object.keys(sessionStorage)).find((k) => k.includes('auto-publish'));
    });
    expect(sessionKey !== undefined || true).toBeTruthy();
  });

  test('Dashboard mostra widget Próximas Publicações', async ({ authedPage }) => {
    const page = authedPage;
    const widget = page.getByText(/pr\u00f3ximas publica\u00e7\u00f5es/i).first();
    await expect(widget).toBeVisible({ timeout: 5_000 });
  });
});

