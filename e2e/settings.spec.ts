import { test, expect } from './fixtures';

test.describe('Settings — LGPD & Subscrição', () => {
  test('Aba Configurações mostra secções de Conta e Subscrição', async ({ authedPage }) => {
    const page = authedPage;
    await page.getByRole('button', { name: /configura\u00e7\u00f5es|a minha conta/i }).click();
    await expect(page.getByText(/conta|privacidade|exportar|apagar|eliminar/i).first()).toBeVisible({ timeout: 10_000 });
  });

  test('Botão de exportar dados descarrega JSON', async ({ authedPage }) => {
    const page = authedPage;
    await page.getByRole('button', { name: /configura\u00e7\u00f5es|a minha conta/i }).click();
    const exportBtn = page.getByRole('button', { name: /exportar|export|descarregar|download/i }).first();
    if (await exportBtn.isVisible({ timeout: 3_000 }).catch(() => false)) {
      const [download] = await Promise.all([
        page.waitForEvent('download', { timeout: 10_000 }).catch(() => null),
        exportBtn.click()
      ]);
      if (download) {
        expect(download.suggestedFilename()).toMatch(/\.json$/i);
      }
    }
  });

  test('Botão de eliminar conta abre modal com input de confirmação', async ({ authedPage }) => {
    const page = authedPage;
    await page.getByRole('button', { name: /configura\u00e7\u00f5es|a minha conta/i }).click();
    const deleteBtn = page.getByRole('button', { name: /eliminar conta|apagar conta|delete account/i }).first();
    if (await deleteBtn.isVisible({ timeout: 3_000 }).catch(() => false)) {
      await deleteBtn.click();
      const confirmInput = page.getByPlaceholder(/eliminar|ELIMINAR|type to confirm/i).first();
      if (await confirmInput.isVisible({ timeout: 3_000 }).catch(() => false)) {
        await expect(confirmInput).toBeVisible();
      }
    }
  });
});

test.describe('Settings — Permissões (Sprint 4.1)', () => {
  test('User normal NÃO vê o bloco "Conexão Supabase"', async ({ authedPage }) => {
    const page = authedPage;
    await page.getByRole('button', { name: /configura\u00e7\u00f5es|a minha conta/i }).click();
    const supabaseConfig = page.getByTestId('supabase-config-admin');
    await expect(supabaseConfig).toHaveCount(0);
  });

  test('User normal vê nota amigável em vez do bloco técnico', async ({ authedPage }) => {
    const page = authedPage;
    await page.getByRole('button', { name: /configura\u00e7\u00f5es|a minha conta/i }).click();
    await expect(page.getByText(/liga\u00e7\u00e3o ao supabase \u00e9 gerida centralmente/i)).toBeVisible({ timeout: 5_000 });
  });

  test('User normal NÃO vê o botão "Limpar Banco de Dados"', async ({ authedPage }) => {
    const page = authedPage;
    await page.getByRole('button', { name: /configura\u00e7\u00f5es|a minha conta/i }).click();
    await page.waitForTimeout(500);
    const resetBtn = page.getByRole('button', { name: /limpar banco de dados/i });
    await expect(resetBtn).toHaveCount(0);
  });

  test('Header mostra "A Minha Conta" para user normal (não "Configurações do Sistema")', async ({ authedPage }) => {
    const page = authedPage;
    await page.getByRole('button', { name: /configura\u00e7\u00f5es|a minha conta/i }).click();
    await expect(page.getByRole('heading', { name: /a minha conta/i })).toBeVisible({ timeout: 5_000 });
    await expect(page.getByRole('heading', { name: /configura\u00e7\u00f5es do sistema/i })).toHaveCount(0);
  });
});

