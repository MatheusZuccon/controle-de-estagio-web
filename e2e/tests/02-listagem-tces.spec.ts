import { test, expect } from '@playwright/test';
import { apiLogin, completeProfile, createTce, loginUi, EMAIL } from './helpers';

test.describe('Listagem de TCEs', () => {
  test('estudante vê o termo com a situação e consegue ordenar e pesquisar', async ({ page, playwright }) => {
    const s1 = await apiLogin(playwright, EMAIL.student);
    await completeProfile(s1, 'student');
    const a = await createTce(s1, 'student');
    await loginUi(page, EMAIL.student);
    await page.goto('/tces');
    await expect(page.getByRole('heading', { name: 'Controle de TCE' })).toBeVisible();
    const row = page.locator('tbody tr', { hasText: a.number });
    await expect(row).toBeVisible();
    await expect(row).toContainText('Em elaboração');

    const header = page.locator('th', { has: page.getByRole('button', { name: /Nº do TCE/ }) });
    await header.getByRole('button').click();
    await expect(header).toHaveAttribute('aria-sort', 'ascending');
    await header.getByRole('button').click();
    await expect(header).toHaveAttribute('aria-sort', 'descending');

    await page.getByPlaceholder('Digite o número do TCE').fill(a.number);
    await page.getByRole('button', { name: 'Pesquisar' }).click();
    await expect(page.locator('tbody tr', { hasText: a.number })).toHaveCount(1);
    await page.getByPlaceholder('Digite o número do TCE').fill('000000000000');
    await page.getByRole('button', { name: 'Pesquisar' }).click();
    await expect(page.getByText('Nenhum TCE encontrado.')).toBeVisible();
  });

  test('coordenador vê na lista o termo enviado para análise', async ({ page, playwright }) => {
    const s1 = await apiLogin(playwright, EMAIL.student);
    await completeProfile(s1, 'student');
    const a = await createTce(s1, 'student');
    await s1.ctx.post(`tces/${a.id}/submit`);
    await loginUi(page, EMAIL.coordinator);
    await page.goto('/tces');
    await page.getByPlaceholder('Digite o número do TCE').fill(a.number);
    await page.getByRole('button', { name: 'Pesquisar' }).click();
    const row = page.locator('tbody tr', { hasText: a.number });
    await expect(row).toHaveCount(1);
    await expect(row).toContainText('Em análise');
    await expect(page.getByRole('button', { name: '+ Cadastrar TCE' })).toHaveCount(0);
  });
});
