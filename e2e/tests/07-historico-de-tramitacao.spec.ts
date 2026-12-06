import { test, expect } from '@playwright/test';
import { apiLogin, completeProfile, createTce, loginUi, EMAIL, Api } from './helpers';

test.describe('Histórico de tramitação', () => {
  let s1: Api, coord: Api;
  test.beforeAll(async ({ playwright }) => {
    s1 = await apiLogin(playwright, EMAIL.student);
    coord = await apiLogin(playwright, EMAIL.coordinator);
    await completeProfile(s1, 'student');
  });

  test('registra cada mudança de situação com responsável e motivo', async () => {
    const a = await createTce(s1, 'student');
    await s1.ctx.post(`tces/${a.id}/submit`);
    await coord.ctx.post(`tces/${a.id}/review`, { data: { decision: 'REQUEST_CORRECTION', reason: 'Ajustar o documento.' } });
    const history = await (await s1.ctx.get(`tces/${a.id}/history`)).json();
    const steps = history.map((h: any) => `${h.fromStatus ?? '-'}>${h.toStatus}`);
    expect(steps).toEqual(expect.arrayContaining(['-' + '>EM_ELABORACAO', 'EM_ELABORACAO>EM_ANALISE', 'EM_ANALISE>CORRECAO_NECESSARIA']));
    const correction = history.find((h: any) => h.toStatus === 'CORRECAO_NECESSARIA');
    expect(correction.reason).toBe('Ajustar o documento.');
    expect(correction.actor?.email ?? correction.actorId).toBeTruthy();
  });

  test('a interface mostra a aba Histórico com as transições', async ({ page }) => {
    const a = await createTce(s1, 'student');
    await s1.ctx.post(`tces/${a.id}/submit`);
    await loginUi(page, EMAIL.student);
    await page.goto(`/tces/${a.id}`);
    await page.getByRole('button', { name: 'Histórico' }).click();
    await expect(page.locator('.history-row').first()).toBeVisible();
    await expect(page.locator('.history')).toContainText('Em elaboração → Em análise');
    await expect(page.locator('.history')).toContainText(EMAIL.student);
  });

  test('não há registro de consultas ou downloads no histórico', async () => {
    const a = await createTce(s1, 'student');
    const before = (await (await s1.ctx.get(`tces/${a.id}/history`)).json()).length;
    await s1.ctx.get(`tces/${a.id}`);
    const detail = await (await s1.ctx.get(`tces/${a.id}`)).json();
    const doc = detail.documents[0];
    await s1.ctx.get(`tces/${a.id}/documents/${doc.id}/download`);
    const after = (await (await s1.ctx.get(`tces/${a.id}/history`)).json()).length;
    expect(after).toBe(before);
  });
});
