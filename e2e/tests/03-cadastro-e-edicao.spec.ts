import { test, expect } from '@playwright/test';
import { apiLogin, completeProfile, createTce, tceFields, isoDate, loginUi, PDF, EMAIL, Api } from './helpers';

test.describe('Cadastro e edição', () => {
  let s1: Api;
  test.beforeAll(async ({ playwright }) => {
    s1 = await apiLogin(playwright, EMAIL.student);
    await completeProfile(s1, 'student');
  });

  const post = (overrides: Record<string, string>, document: any = PDF) =>
    s1.ctx.post('tces', { multipart: { ...tceFields('student', overrides), document } });

  test('rejeita término igual ou anterior ao início', async () => {
    const r = await post({ startDate: isoDate(10), endDate: isoDate(10) });
    expect(r.status()).toBe(400);
    const r2 = await post({ startDate: isoDate(10), endDate: isoDate(5) });
    expect(r2.status()).toBe(400);
  });

  test('rejeita data inexistente, início no passado, arquivo não PDF e bolsa ausente', async () => {
    expect((await post({ startDate: '2027-02-30' })).status()).toBe(400);
    expect((await post({ startDate: isoDate(-3) })).status()).toBe(400);
    expect((await post({}, { name: 'x.txt', mimeType: 'text/plain', buffer: Buffer.from('x') })).status()).toBe(400);
    expect((await post({ isPaid: 'true' })).status()).toBe(400);
    expect((await post({ isPaid: 'true', stipendAmount: '150000' })).ok()).toBeTruthy();
  });

  test('permite editar em elaboração e bloqueia a edição depois do envio', async () => {
    const a = await createTce(s1, 'student');
    expect(a.status).toBe('EM_ELABORACAO');
    const edit = await s1.ctx.patch(`tces/${a.id}`, { multipart: { ...tceFields('student', { number: a.number, companyName: 'Empresa Editada Ltda.' }) } });
    expect(edit.ok(), await edit.text()).toBeTruthy();
    expect((await s1.ctx.post(`tces/${a.id}/submit`)).ok()).toBeTruthy();
    const blocked = await s1.ctx.patch(`tces/${a.id}`, { multipart: { ...tceFields('student', { number: a.number }) } });
    expect(blocked.status()).toBe(400);
  });

  test('formulário: valida término anterior ao início e cadastra um TCE válido', async ({ page }) => {
    const f = tceFields('student');
    await loginUi(page, EMAIL.student);
    await page.goto('/tces/new');
    await page.locator('#number').fill(f.number);
    await page.locator('#company').fill('Empresa Interface Ltda.');
    await page.locator('#enrollment').fill(f.enrollment);
    await page.locator('#studentName').fill(f.studentName);
    await page.locator('#email').fill(f.email);
    await page.locator('#phone').fill('24999999999');
    await page.locator('#isPaid').selectOption({ label: 'Não' });
    await page.locator('#internshipType').selectOption('SUPERVISIONADO');
    await page.locator('#startDate').fill(isoDate(20));
    await page.locator('#endDate').fill(isoDate(10));
    await page.locator('#document').setInputFiles(PDF);
    await page.locator('.form-actions .primary').click();
    await expect(page).toHaveURL(/\/tces\/new/);

    await page.locator('#endDate').fill(isoDate(120));
    await page.locator('.form-actions .primary').click();
    await expect(page).toHaveURL(/\/tces$/);
    await page.getByPlaceholder('Digite o número do TCE').fill(f.number);
    await page.getByRole('button', { name: 'Pesquisar' }).click();
    await expect(page.locator('tbody tr', { hasText: f.number })).toContainText('Em elaboração');
  });
});
