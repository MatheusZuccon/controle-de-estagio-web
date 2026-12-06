import { test, expect } from '@playwright/test';
import { apiLogin, completeProfile, createTce, listNumbers, EMAIL, Api } from './helpers';

test.describe('Consulta por perfil', () => {
  let s1: Api, s2: Api, coord: Api;
  test.beforeAll(async ({ playwright }) => {
    s1 = await apiLogin(playwright, EMAIL.student);
    s2 = await apiLogin(playwright, EMAIL.student2);
    coord = await apiLogin(playwright, EMAIL.coordinator);
    await completeProfile(s1, 'student');
    await completeProfile(s2, 'student2');
  });

  test('cada estudante lista apenas os próprios TCEs', async () => {
    const a = await createTce(s1, 'student');
    const b = await createTce(s2, 'student2');
    expect(await listNumbers(s1, a.number)).toContain(a.number);
    expect(await listNumbers(s1, b.number)).not.toContain(b.number);
    expect(await listNumbers(s2, b.number)).toContain(b.number);
    expect(await listNumbers(s2, a.number)).not.toContain(a.number);
  });

  test('estudante não acessa o detalhe do TCE de outro estudante', async () => {
    const b = await createTce(s2, 'student2');
    const response = await s1.ctx.get(`tces/${b.id}`);
    expect(response.ok()).toBeFalsy();
    expect([403, 404]).toContain(response.status());
  });

  test('coordenador só vê TCE depois que ele é enviado para análise', async () => {
    const a = await createTce(s1, 'student');
    expect(await listNumbers(coord, a.number)).not.toContain(a.number);
    expect((await coord.ctx.get(`tces/${a.id}`)).status()).toBe(403);
    expect((await s1.ctx.post(`tces/${a.id}/submit`)).ok()).toBeTruthy();
    expect(await listNumbers(coord, a.number)).toContain(a.number);
    expect((await coord.ctx.get(`tces/${a.id}`)).ok()).toBeTruthy();
  });

  test('rotas protegidas recusam requisição sem token', async ({ playwright }) => {
    const anon = await playwright.request.newContext();
    const response = await anon.get('http://localhost:3000/api/v1/tces');
    expect(response.status()).toBe(401);
  });
});
