import { test as base, expect, Page, BrowserContext } from '@playwright/test';

export const TEST_PASSWORD = 'TesteSeguro123!';

export function uniqueEmail(prefix: string = 'e2e'): string {
  const ts = Date.now();
  const rnd = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${ts}-${rnd}@conectarank.test`;
}

export async function fillSignUpForm(
  page: Page,
  fullName: string,
  email: string,
  password: string = TEST_PASSWORD
): Promise<void> {
  await page.getByRole('button', { name: /ainda n\u00e3o \u00e9 cadastrado|crie sua conta/i }).click();
  await page.getByPlaceholder('Ex: Carlos Silva').fill(fullName);
  await page.getByPlaceholder('seu-email@marketing.com').fill(email);
  await page.getByPlaceholder('\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022').fill(password);
  await page.getByRole('button', { name: /confirmar e criar conta/i }).click();
}

export async function fillSignInForm(
  page: Page,
  email: string,
  password: string = TEST_PASSWORD
): Promise<void> {
  await page.getByPlaceholder('seu-email@marketing.com').fill(email);
  await page.getByPlaceholder('\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022\u2022').fill(password);
  await page.getByRole('button', { name: /confirmar e acessar painel/i }).click();
}

export async function signUpNewUser(
  context: BrowserContext,
  fullName: string = 'Teste E2E'
): Promise<{ email: string; password: string }> {
  const page = await context.newPage();
  const email = uniqueEmail('signup');
  try {
    await page.goto('/');
    await fillSignUpForm(page, fullName, email);
    await page.waitForLoadState('networkidle', { timeout: 30_000 }).catch(() => {});
  } finally {
    await page.close();
  }
  return { email, password: TEST_PASSWORD };
}

export async function signIn(
  page: Page,
  email: string,
  password: string = TEST_PASSWORD
): Promise<void> {
  await page.goto('/');
  await page.waitForLoadState('domcontentloaded');
  await fillSignInForm(page, email, password);
}

export async function skipOnboardingIfVisible(page: Page): Promise<void> {
  const skipButton = page.getByRole('button', { name: /pular|skip|tutoriais vistos/i });
  try {
    if (await skipButton.isVisible({ timeout: 2_000 }).catch(() => false)) {
      await skipButton.first().click();
    }
  } catch {
    // onboarding pode n\u00e3o estar vis\u00edvel
  }
}

export const test = base.extend<{
  freshUser: { email: string; password: string };
  authedPage: Page;
}>({
  freshUser: async ({ context }, use) => {
    const creds = await signUpNewUser(context);
    await use(creds);
  },
  authedPage: async ({ freshUser, page }, use) => {
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');
    await signIn(page, freshUser.email, freshUser.password);
    await page.waitForLoadState('networkidle', { timeout: 30_000 }).catch(() => {});
    await skipOnboardingIfVisible(page);
    await use(page);
  }
});

export { expect };
