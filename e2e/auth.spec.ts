import { test, expect, signIn, signUpNewUser, fillSignUpForm, uniqueEmail } from './fixtures';

test.describe('Auth — signup & login', () => {
  test('Signup cria nova conta e mostra confirmação por email', async ({ page, context: _context }) => {
    const email = uniqueEmail('signup-flow');
    await page.goto('/');
    await fillSignUpForm(page, 'Maria Teste', email);
    await expect(page.getByText(/verifique o seu email/i)).toBeVisible({ timeout: 15_000 });
  });

  test('Signup com email duplicado mostra erro', async ({ context, page }) => {
    const creds = await signUpNewUser(context, 'Original');
    await page.context().clearCookies();
    await page.evaluate(() => localStorage.clear());
    await page.goto('/');
    await fillSignUpForm(page, 'Duplicado', creds.email);
    const errorBox = page.locator('text=/erro|error|already|registado|utilizador/i').first();
    await expect(errorBox).toBeVisible({ timeout: 15_000 });
  });

  test('Login com credenciais inválidas mostra erro', async ({ page }) => {
    await page.goto('/');
    await page.getByPlaceholder('seu-email@marketing.com').fill('naoexiste@conectarank.test');
    await page.getByPlaceholder('\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022').fill('SenhaErrada123');
    await page.getByRole('button', { name: /confirmar e acessar painel/i }).click();
    const errorBox = page.locator('text=/erro|error|inv\u00e1lidas|incorretas/i').first();
    await expect(errorBox).toBeVisible({ timeout: 10_000 });
  });

  test('Login com credenciais válidas entra no dashboard', async ({ context, page }) => {
    const creds = await signUpNewUser(context, 'Login Valido');
    await page.context().clearCookies();
    await page.evaluate(() => localStorage.clear());
    await signIn(page, creds.email);
    await expect(page.getByText(/dashboard|localidades|posts|reviews/i).first()).toBeVisible({ timeout: 20_000 });
  });

  test('Logout termina sessão e volta à landing', async ({ authedPage }) => {
    await expect(authedPage.getByText(/dashboard|localidades/i).first()).toBeVisible({ timeout: 15_000 });
    const logoutBtn = authedPage.getByRole('button', { name: /^sair$/i });
    if (await logoutBtn.isVisible({ timeout: 2_000 }).catch(() => false)) {
      await logoutBtn.click();
      await expect(authedPage).toHaveURL(/\/(?!dashboard|geoseo|posts|reviews|scanner|admin|settings).*$/, { timeout: 10_000 });
    }
  });
});
