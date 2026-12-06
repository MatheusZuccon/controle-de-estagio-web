import { test, expect } from '@playwright/test';
import { apiLogin, completeProfile, createTce, isoDate, loginUi, EMAIL, Api } from './helpers';

test.describe('Relatório de estágio', () => {
  let s1: Api, coord: Api;
  test.beforeAll(async ({ playwright }) => {
    s1 = await apiLogin(playwright, EMAIL.student);
    coord = await apiLogin(playwright, EMAIL.coordinator);
    await completeProfile(s1, 'student');
  });

  const report = (tceId: string, over: Record<string, string> = {}) => ({
    tceId, reportStartDate: isoDate(10), reportEndDate: isoDate(40), deliveredAt: isoDate(41), hoursReported: '80',
    activities: 'Desenvolvimento e testes de funcionalidades do sistema.', internshipType: 'SUPERVISIONADO', ...over,
  });

  async function approvedTce() {
    const t = await createTce(s1, 'student');
    await s1.ctx.post(`tces/${t.id}/submit`);
    await coord.ctx.post(`tces/${t.id}/review`, { data: { decision: 'APPROVE' } });
    return t;
  }

  test('só permite relatório para TCE aprovado do próprio estudante', async () => {
    const draft = await createTce(s1, 'student');
    const r = await s1.ctx.post('internship-reports', { data: report(draft.id) });
    expect(r.ok()).toBeFalsy();
    const t = await approvedTce();
    const ok = await s1.ctx.post('internship-reports', { data: report(t.id) });
    expect(ok.ok(), await ok.text()).toBeTruthy();
  });

  test('valida período dentro do TCE, horas e atividades', async () => {
    const t = await approvedTce();
    expect((await s1.ctx.post('internship-reports', { data: report(t.id, { reportStartDate: isoDate(-5) }) })).status()).toBe(400);
    expect((await s1.ctx.post('internship-reports', { data: report(t.id, { reportEndDate: isoDate(400), deliveredAt: isoDate(401) }) })).status()).toBe(400);
    expect((await s1.ctx.post('internship-reports', { data: report(t.id, { reportStartDate: isoDate(40), reportEndDate: isoDate(10) }) })).status()).toBe(400);
    expect((await s1.ctx.post('internship-reports', { data: report(t.id, { hoursReported: '0' }) })).status()).toBe(400);
    expect((await s1.ctx.post('internship-reports', { data: report(t.id, { hoursReported: '10001' }) })).status()).toBe(400);
    expect((await s1.ctx.post('internship-reports', { data: report(t.id, { activities: 'ab' }) })).status()).toBe(400);
  });

  test('gera o PDF, exige o documento antes do envio e conclui a análise', async ({ page }) => {
    const t = await approvedTce();
    const created = await (await s1.ctx.post('internship-reports', { data: report(t.id) })).json();
    expect((await s1.ctx.post(`internship-reports/${created.id}/submit`)).status()).toBe(400);

    const gen = await s1.ctx.post(`internship-reports/${created.id}/generate-document`);
    expect(gen.ok(), await gen.text()).toBeTruthy();
    const withDoc = await gen.json();
    expect(withDoc.documents.length).toBe(1);
    const download = await s1.ctx.get(`internship-reports/${created.id}/documents/${withDoc.documents[0].id}/download`);
    expect(download.ok()).toBeTruthy();
    expect((await download.body()).subarray(0, 5).toString()).toBe('%PDF-');

    expect((await s1.ctx.post(`internship-reports/${created.id}/submit`)).ok()).toBeTruthy();
    const approved = await coord.ctx.post(`internship-reports/${created.id}/review`, { data: { decision: 'APPROVE' } });
    expect((await approved.json()).status).toBe('APROVADO');

    const hours = await (await s1.ctx.get('internship-reports/reported-hours')).json();
    expect(JSON.stringify(hours)).toContain(t.id);

    await loginUi(page, EMAIL.student);
    await page.goto('/internship-reports');
    await expect(page.locator('main')).toContainText('Aprovado');
  });
});
