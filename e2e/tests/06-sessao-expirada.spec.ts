import { test, expect } from '@playwright/test';
import { createHmac } from 'node:crypto';
import { apiLogin, completeProfile, loginUi, EMAIL } from './helpers';

test.describe('Sessão expirada', () => {
  test('redireciona para o login quando a API responde 401', async ({ page, playwright }) => {
    const s1 = await apiLogin(playwright, EMAIL.student);
    await completeProfile(s1, 'student');
    await loginUi(page, EMAIL.student);
    await page.goto('/tces');
    await expect(page.getByRole('heading', { name: 'Controle de TCE' })).toBeVisible();

    await page.route('**/api/v1/tces?*', route => route.fulfill({ status: 401, contentType: 'application/json', body: JSON.stringify({ statusCode: 401, message: 'Sessão inválida ou expirada.' }) }));
    await page.getByRole('button', { name: 'Pesquisar' }).click();
    await expect(page).toHaveURL(/\/login/);
    expect(await page.evaluate(() => localStorage.getItem('session'))).toBeNull();
  });

  test('token expirado é recusado pela API', async ({ playwright }) => {
    const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');
    const now = Math.floor(Date.now() / 1000);
    const unsigned = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: 'qualquer', roles: ['STUDENT'], iat: now - 7200, exp: now - 3600 })}`;
    const signature = createHmac('sha256', process.env.JWT_ACCESS_SECRET ?? 'e2e-access').update(unsigned).digest('base64url');
    const anon = await playwright.request.newContext();
    const expired = await anon.get('http://localhost:3000/api/v1/tces', { headers: { Authorization: `Bearer ${unsigned}.${signature}` } });
    expect(expired.status()).toBe(401);
    const invalid = await anon.get('http://localhost:3000/api/v1/tces', { headers: { Authorization: 'Bearer token.invalido.aqui' } });
    expect(invalid.status()).toBe(401);
  });

  test('rota protegida sem sessão leva ao login', async ({ page }) => {
    await page.goto('/tces');
    await expect(page).toHaveURL(/\/login/);
  });
});
