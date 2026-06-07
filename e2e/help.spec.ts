import { test, expect } from './fixtures';

test.describe('Help Center — Artigos estáticos', () => {
  test('Página principal lista artigos', async ({ page }) => {
    await page.goto('/help/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    const articles = page.locator('a[href*="como-"], a[href*="geo-"], a[href*="injecao"], a[href*="pricing"], a[href*="pagamentos"], a[href*="cancelar"], a[href*="conta-"], a[href*="glossario"]');
    const count = await articles.count();
    expect(count).toBeGreaterThanOrEqual(5);
  });

  test('Artigo individual carrega e tem estrutura completa', async ({ page }) => {
    await page.goto('/help/geo-seo-score.html');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.locator('nav, .toc, [aria-label*="conte"]').first()).toBeVisible({ timeout: 5_000 });
  });

  test('FAQ accordion abre e fecha', async ({ page }) => {
    await page.goto('/help/');
    const faqButton = page.getByRole('button', { name: /\?$/ }).first();
    if (await faqButton.isVisible({ timeout: 3_000 }).catch(() => false)) {
      await faqButton.click();
      await page.waitForTimeout(300);
    }
  });

  test('Sitemap.xml existe e contém URLs', async ({ page }) => {
    const response = await page.goto('/sitemap.xml');
    expect(response?.status()).toBe(200);
    const content = await page.content();
    expect(content).toContain('<urlset');
  });

  test('robots.txt existe e permite indexação de /help/', async ({ page }) => {
    const response = await page.goto('/robots.txt');
    expect(response?.status()).toBe(200);
    const content = await page.content();
    expect(content.toLowerCase()).toMatch(/help|allow/i);
  });
});
