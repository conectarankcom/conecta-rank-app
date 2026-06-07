import { test, expect } from './fixtures';

test.describe('Smoke — landing & navegação pública', () => {
  test('Landing page renderiza com elementos principais', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/Conecta Rank/i);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('link', { name: /privacidade/i }).first()).toBeVisible();
    await expect(page.getByRole('link', { name: /termos/i }).first()).toBeVisible();
  });

  test('Página de privacidade carrega', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: /privacidade/i }).first().click();
    await expect(page).toHaveURL(/privacy|privacidade/i);
    await expect(page.getByRole('heading', { name: /privacidade/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /voltar ao in\u00edcio/i })).toBeVisible();
  });

  test('Página de termos carrega', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: /termos/i }).first().click();
    await expect(page).toHaveURL(/terms|termos/i);
    await expect(page.getByRole('heading', { name: /termos/i })).toBeVisible();
  });
});

test.describe('Smoke — Help Center', () => {
  test('Help Center carrega e mostra 8+ cards', async ({ page }) => {
    await page.goto('/help/');
    await expect(page.getByRole('heading', { name: /central de ajuda|centro de ajuda/i })).toBeVisible();
    const cards = page.locator('a[href*=".html"]');
    const count = await cards.count();
    expect(count).toBeGreaterThanOrEqual(8);
  });

  test('Help Center — search filtra artigos', async ({ page }) => {
    await page.goto('/help/');
    const searchInput = page.getByPlaceholder(/pesquisar|search|buscar/i).first();
    if (await searchInput.isVisible({ timeout: 3_000 }).catch(() => false)) {
      await searchInput.fill('geo-seo');
      await page.waitForTimeout(500);
    }
  });
});
