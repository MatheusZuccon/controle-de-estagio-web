import { test, expect } from '@playwright/test';
import { apiLogin, completeProfile, createTce, loginUi, EMAIL, Api } from './helpers';

test.describe('Análise e correção', () => {
  let s1: Api, coord: Api;
  test.beforeAll(async ({ playwright }) => {
    s1 = await apiLogin(playwright, EMAIL.student);
    coord = await apiLogin(playwright, EMAIL.coordinator);
    await completeProfile(s1, 'student');
  });

  test('ciclo completo: enviar, pedir correção com motivo, reenviar e aprovar', async () => {
    const a = await createTce(s1, 'student');
    expect((await coord.ctx.post(`tces/${a.id}/review`, { data: { decision: 'APPROVE' } })).status()).toBe(403);
    expect((await s1.ctx.post(`tces/${a.id}/submit`)).ok()).toBeTruthy();

    expect((await s1.ctx.post(`tces/${a.id}/review`, { data: { decision: 'APPROVE' } })).status()).toBe(400);
    expect((await coord.ctx.post(`tces/${a.id}/review`, { data: { decision: 'REQUEST_CORRECTION' } })).status()).toBe(400);
    expect((await coord.ctx.post(`tces/${a.id}/review`, { data: { decision: 'REQUEST_CORRECTION', reason: '   ' } })).status()).toBe(400);
    const corr = await coord.ctx.post(`tces/${a.id}/review`, { data: { decision: 'REQUEST_CORRECTION', reason: 'Corrigir a data de término.' } });
    expect(corr.ok()).toBeTruthy();
    expect((await corr.json()).status).toBe('CORRECAO_NECESSARIA');

    expect((await s1.ctx.post(`tces/${a.id}/submit`)).ok()).toBeTruthy();
    const ok = await coord.ctx.post(`tces/${a.id}/review`, { data: { decision: 'APPROVE' } });
    expect((await ok.json()).status).toBe('APROVADO');
    expect((await coord.ctx.post(`tces/${a.id}/review`, { data: { decision: 'REJECT', reason: 'x' } })).status()).toBe(400);
  });

  test('estudante pode cancelar em elaboração, mas não depois de aprovado', async () => {
    const a = await createTce(s1, 'student');
    expect((await s1.ctx.post(`tces/${a.id}/cancel`)).ok()).toBeTruthy();
    const b = await createTce(s1, 'student');
    await s1.ctx.post(`tces/${b.id}/submit`);
    await coord.ctx.post(`tces/${b.id}/review`, { data: { decision: 'APPROVE' } });
    expect((await s1.ctx.post(`tces/${b.id}/cancel`)).status()).toBe(400);
  });

  test('interface: coordenador exige motivo e aprova pelo formulário de análise', async ({ page }) => {
    const a = await createTce(s1, 'student');
    await s1.ctx.post(`tces/${a.id}/submit`);
    await loginUi(page, EMAIL.coordinator);
    await page.goto(`/tces/${a.id}?review=true`);
    await expect(page.getByRole('heading', { name: 'Analisar TCE' })).toBeVisible();
    await page.getByLabel('Solicitar correção').check();
    await page.getByRole('button', { name: 'Confirmar decisão' }).click();
    await expect(page.getByText('Informe o motivo para solicitar correção ou indeferir.')).toBeVisible();
    await page.getByLabel('Aprovar').check();
    await page.getByRole('button', { name: 'Confirmar decisão' }).click();
    await expect(page).toHaveURL(/\/tces$/);
    const detail = await coord.ctx.get(`tces/${a.id}`);
    expect((await detail.json()).status).toBe('APROVADO');
  });
});
