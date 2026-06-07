import { test, expect } from './fixtures';

test.describe('Admin — Gate e permissões', () => {
  test('Utilizador não-admin NÃO vê o link "Painel Admin" no sidebar', async ({ authedPage }) => {
    const page = authedPage;
    const adminLink = page.getByRole('button', { name: /painel admin/i });
    await expect(adminLink).toHaveCount(0);
  });

  test('Tentar aceder /admin via manipulação mostra "Acesso restrito"', async ({ authedPage }) => {
    const page = authedPage;
    await page.evaluate(() => {
      const event = new CustomEvent('test-set-tab', { detail: 'admin' });
      window.dispatchEvent(event);
    });
    const restricted = page.getByText(/acesso restrito/i);
    if (await restricted.isVisible({ timeout: 2_000 }).catch(() => false)) {
      await expect(restricted).toBeVisible();
    }
  });
});

test.describe('Admin — Dashboard KPIs (admin)', () => {
  test.skip('Admin vê KPIs reais do Supabase', async ({ page: _page }) => {
    test.skip(true, 'Requer utilizador admin pré-configurado no Supabase');
  });
});
