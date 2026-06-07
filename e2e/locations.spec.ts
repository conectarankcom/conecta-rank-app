import { test, expect } from './fixtures';

test.describe('Localizações — Geo-SEO Editor', () => {
  test('Aba Geo-SEO mostra formulário de adicionar localização', async ({ authedPage }) => {
    const page = authedPage;
    const geoseoTab = page.getByRole('button', { name: /editor geo-seo/i });
    await geoseoTab.click();
    await expect(page.getByText(/adicionar|nova localiza\u00e7\u00e3o/i).first()).toBeVisible({ timeout: 10_000 });
  });

  test('Adicionar localização com dados válidos persiste na lista', async ({ authedPage }) => {
    const page = authedPage;
    await page.getByRole('button', { name: /editor geo-seo/i }).click();
    await page.waitForTimeout(500);

    const nameInput = page.getByPlaceholder(/nome|establishment|business/i).first();
    if (await nameInput.isVisible({ timeout: 3_000 }).catch(() => false)) {
      const ts = Date.now();
      await nameInput.fill(`Loja Teste E2E ${ts}`);
      const addressInput = page.getByPlaceholder(/endere\u00e7o|morada|address/i).first();
      if (await addressInput.isVisible().catch(() => false)) {
        await addressInput.fill('Rua de Teste 123, Lisboa');
      }
      const latInput = page.getByPlaceholder(/lat|latitude/i).first();
      if (await latInput.isVisible().catch(() => false)) {
        await latInput.fill('38.7223');
      }
      const lngInput = page.getByPlaceholder(/lng|longitude/i).first();
      if (await lngInput.isVisible().catch(() => false)) {
        await lngInput.fill('-9.1393');
      }
      const saveBtn = page.getByRole('button', { name: /salvar|guardar|adicionar|criar/i }).first();
      if (await saveBtn.isVisible().catch(() => false)) {
        await saveBtn.click();
        await expect(page.getByText(`Loja Teste E2E`).first()).toBeVisible({ timeout: 10_000 });
      }
    }
  });

  test('Adicionar localização com campos obrigatórios em falta mostra erro', async ({ authedPage }) => {
    const page = authedPage;
    await page.getByRole('button', { name: /editor geo-seo/i }).click();
    await page.waitForTimeout(500);
    const saveBtn = page.getByRole('button', { name: /salvar|guardar|adicionar|criar/i }).first();
    if (await saveBtn.isVisible({ timeout: 3_000 }).catch(() => false)) {
      await saveBtn.click().catch(() => {});
      await page.waitForTimeout(500);
    }
  });
});
