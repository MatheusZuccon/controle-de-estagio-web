# Testes E2E (Playwright) - Controle de Estágio

Suíte elaborada para a monografia. 22 casos em 7 grupos (arquivos `tests/01` a `tests/07`).
Combina interação pela interface com chamadas diretas à API (preparação de dados e verificação de regras no servidor).

## Pré-requisitos
- API em `http://localhost:3000` (`npm run start:dev`).
- Web em `http://localhost:4200` (`npm start`).
- Banco PostgreSQL local com migrações aplicadas e `npm run seed` executado.
- Segundo aluno: copie `seed-extra.cjs` para a pasta da API e rode `node seed-extra.cjs`.
- `JWT_ACCESS_SECRET` da API igual ao usado no teste de token expirado (padrão do teste: `e2e-access`).

## Execução
```bash
npm install
npx playwright install chromium
npx playwright test
npx playwright show-report
```
Saídas: `playwright-report/` (HTML), `results/results.json`, `results/junit.xml`.
