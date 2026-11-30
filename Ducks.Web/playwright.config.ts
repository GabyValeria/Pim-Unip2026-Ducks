import { defineConfig, devices } from '@playwright/test';

/**
 * Testes ponta a ponta contra a API e o banco REAIS (sem mocks).
 * Antes de rodar: suba a Ducks.Api e o site (npm run build && npm start). Ver docs/TESTES.md.
 *   E2E_BASE_URL  endereço do site (padrão http://localhost:3000)
 *   E2E_API_URL   endereço direto da API (padrão http://localhost:5058)
 *   E2E_SQL       comando que executa um SQL no banco de teste (usado só para promover o 1º administrador)
 *   E2E_API_LOG   arquivo de log da API com o e-mail simulado (Email__Provedor=Mock) para o teste de redefinir senha
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [['list'], ['html', { open: 'never', outputFolder: 'playwright-report' }]],
  use: {
    baseURL: process.env.E2E_BASE_URL || 'http://localhost:3000',
    locale: 'pt-BR',
    timezoneId: 'America/Sao_Paulo',
    trace: 'off',
    screenshot: 'only-on-failure'
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }]
});
