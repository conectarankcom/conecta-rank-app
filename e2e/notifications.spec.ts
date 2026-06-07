import { test, expect } from './fixtures';

test.describe('Notifications — Sprint 5', () => {
  test('Sino de notificações está visível no Sidebar', async ({ authedPage }) => {
    const bellBtn = authedPage.getByRole('button', { name: /notifica\u00e7\u00f5es/i });
    await expect(bellBtn).toBeVisible({ timeout: 10_000 });
  });

  test('Clicar no sino abre o painel de notificações', async ({ authedPage }) => {
    const bellBtn = authedPage.getByRole('button', { name: /notifica\u00e7\u00f5es/i });
    await bellBtn.click();
    const panel = authedPage.getByRole('dialog', { name: /painel de notifica\u00e7\u00f5es/i });
    await expect(panel).toBeVisible({ timeout: 5_000 });
  });

  test('Painel mostra estado vazio quando não há notificações', async ({ authedPage }) => {
    const bellBtn = authedPage.getByRole('button', { name: /notifica\u00e7\u00f5es/i });
    await bellBtn.click();
    const panel = authedPage.getByRole('dialog', { name: /painel de notifica\u00e7\u00f5es/i });
    await expect(panel).toBeVisible();
    await expect(panel.getByText(/sem notifica\u00e7\u00f5es/i)).toBeVisible({ timeout: 5_000 });
  });
});
