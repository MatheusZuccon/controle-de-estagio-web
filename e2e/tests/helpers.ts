import { APIRequestContext, Page, Playwright, expect } from '@playwright/test';

export const API = 'http://localhost:3000/api/v1';
export const PASSWORD = 'Senha@123';
export const EMAIL = {
  student: 'aluno@faeterj-petropolis.edu.br',
  student2: 'aluno2@faeterj-petropolis.edu.br',
  coordinator: 'coordenador@faeterj-petropolis.edu.br',
};

export const PDF = { name: 'tce.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF') };

export function isoDate(offsetDays = 0): string {
  const base = new Date();
  base.setUTCDate(base.getUTCDate() + offsetDays);
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(base);
  const p = (t: string) => parts.find(x => x.type === t)!.value;
  return `${p('year')}-${p('month')}-${p('day')}`;
}

let counter = 0;
export function uniqueNumber(): string {
  counter += 1;
  return `${Date.now().toString().slice(-9)}${counter}`.slice(-12);
}

export type Api = { ctx: APIRequestContext; session: any };

export async function apiLogin(playwright: Playwright, email: string): Promise<Api> {
  const anon = await playwright.request.newContext({ baseURL: API });
  const response = await anon.post('/api/v1/auth/login', { data: { email, password: PASSWORD } });
  expect(response.ok(), `login ${email}`).toBeTruthy();
  const session = await response.json();
  await anon.dispose();
  const ctx = await playwright.request.newContext({ baseURL: API + '/', extraHTTPHeaders: { Authorization: `Bearer ${session.accessToken}` } });
  return { ctx, session };
}

const PROFILE = {
  student: { enrollment: '2023100101', name: 'Aluno de Teste', phone: '24999999999', cpf: '52998224725' },
  student2: { enrollment: '2023100202', name: 'Segundo Aluno de Teste', phone: '24988888888', cpf: '11144477735' },
};

export async function completeProfile(api: Api, who: 'student' | 'student2') {
  const p = PROFILE[who];
  const response = await api.ctx.put('students/me', {
    multipart: {
      enrollment: p.enrollment, name: p.name, phone: p.phone, birthDate: '2000-01-15', gender: 'Masculino',
      address: 'Rua Teste 100', postalCode: '25600000', neighborhood: 'Centro', city: 'Petropolis', state: 'RJ',
      course: 'Tecnologia da Informação e Comunicação - TIC', identity: '123456789', cpf: p.cpf,
      academicPeriod: '3', educationLevel: 'SUPERIOR_INCOMPLETO', internshipType: 'SUPERVISIONADO',
    },
  });
  expect(response.ok(), `perfil ${who}: ${await response.text()}`).toBeTruthy();
}

export function tceFields(who: 'student' | 'student2', overrides: Record<string, string> = {}) {
  const p = PROFILE[who];
  return {
    number: uniqueNumber(), companyName: 'Empresa E2E Ltda.', enrollment: p.enrollment, studentName: p.name,
    email: who === 'student' ? EMAIL.student : EMAIL.student2, phone: p.phone, isPaid: 'false', internshipType: 'SUPERVISIONADO',
    startDate: isoDate(0), endDate: isoDate(200), ...overrides,
  };
}

export async function createTce(api: Api, who: 'student' | 'student2', overrides: Record<string, string> = {}) {
  const fields = tceFields(who, overrides);
  const response = await api.ctx.post('tces', { multipart: { ...fields, document: PDF } });
  expect(response.ok(), `criar TCE: ${await response.text()}`).toBeTruthy();
  return { ...(await response.json()), number: fields.number } as { id: string; number: string; status: string };
}

export async function listNumbers(api: Api, number: string): Promise<string[]> {
  const response = await api.ctx.get(`tces?number=${number}&pageSize=100`);
  expect(response.ok()).toBeTruthy();
  const body = await response.json();
  return (body.items ?? body).map((i: any) => i.number);
}

export async function loginUi(page: Page, email: string) {
  await page.goto('/login');
  await page.locator('#email').fill(email);
  await page.locator('#password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Entrar no sistema' }).click();
  await expect(page).toHaveURL(/\/inicio/);
}
