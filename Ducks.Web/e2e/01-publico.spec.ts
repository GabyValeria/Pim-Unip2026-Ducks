import { expect, test } from '@playwright/test';
import { aceitarCookies, semRolagemHorizontal, semViolacoesA11y, vigiarConsole } from './apoio';

test.describe('Páginas públicas', () => {
  test('o site abre na página inicial (não no login)', async ({ page }) => {
    const erros = vigiarConsole(page);
    await page.goto('/');
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Principal' })).toBeVisible();
    await expect(page.getByRole('link', { name: /Acesso administrativo/i }).first()).toBeVisible();
    expect(erros).toEqual([]);
  });

  test('banner de cookies: nada de analytics antes da escolha; aceitar, rejeitar, personalizar e revogar', async ({ page }) => {
    await page.goto('/');
    const banner = page.getByRole('region', { name: 'Aviso de cookies' });
    await expect(banner).toBeVisible();
    await expect(banner.getByRole('button', { name: 'Aceitar', exact: true })).toBeVisible();
    await expect(banner.getByRole('button', { name: 'Rejeitar', exact: true })).toBeVisible();
    // Sem ID do GA configurado neste ambiente: nenhum script do Google em momento algum
    expect(await page.locator('script[src*="googletagmanager"]').count()).toBe(0);

    await banner.getByRole('button', { name: 'Personalizar' }).click();
    const painel = page.getByRole('dialog', { name: 'Preferências de cookies' });
    await expect(painel).toBeVisible();
    await painel.getByRole('button', { name: 'Salvar minhas escolhas' }).click();
    await expect(banner).toBeHidden();
    const salvo = await page.evaluate(() => JSON.parse(localStorage.getItem('ducks.consentimento') || '{}'));
    expect(salvo.analiticos).toBe(false);

    await page.goto('/cookies');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/cookies/i);
    await page.getByRole('button', { name: 'Aceitar todos' }).click();
    expect((await page.evaluate(() => JSON.parse(localStorage.getItem('ducks.consentimento') || '{}'))).analiticos).toBe(true);
    await page.getByRole('button', { name: 'Rejeitar não essenciais' }).click();
    expect((await page.evaluate(() => JSON.parse(localStorage.getItem('ducks.consentimento') || '{}'))).analiticos).toBe(false);
    expect(await page.locator('script[src*="googletagmanager"]').count()).toBe(0);
  });

  for (const rota of ['/', '/sobre', '/privacidade', '/termos', '/cookies', '/login', '/login/equipe', '/cadastro', '/recuperar-senha', '/redefinir-senha']) {
    test(`acessibilidade e celular: ${rota}`, async ({ page }) => {
      const erros = vigiarConsole(page);
      await page.goto(rota);
      await aceitarCookies(page);
      await semViolacoesA11y(page, rota);
      await page.setViewportSize({ width: 360, height: 740 });
      await semRolagemHorizontal(page, `${rota} (celular)`);
      await page.emulateMedia({ colorScheme: 'dark' });
      await page.reload();
      await semViolacoesA11y(page, `${rota} (modo escuro)`);
      expect(erros).toEqual([]);
    });
  }

  test('pendências institucionais aparecem sinalizadas (nada inventado)', async ({ page }) => {
    await page.goto('/privacidade');
    await expect(page.locator('.nota-pendente').first()).toBeVisible();
  });

  test('erros 404 e 403 e área protegida sem login', async ({ page }) => {
    const r = await page.goto('/pagina-que-nao-existe');
    expect(r?.status()).toBe(404);
    await expect(page.getByText('404', { exact: true })).toBeVisible();
    await page.goto('/acesso-negado');
    await expect(page.getByText('403', { exact: true })).toBeVisible();
    await page.goto('/erro');
    await expect(page.getByText('500', { exact: true })).toBeVisible();
    await page.goto('/aluno');
    await expect(page).toHaveURL(/\/login\?proximo=%2Faluno/);
    await page.goto('/admin/usuarios');
    await expect(page).toHaveURL(/\/login\/equipe\?proximo=%2Fadmin%2Fusuarios/);
  });

  test('cabeçalhos de segurança', async ({ request }) => {
    const r = await request.get('/');
    const h = r.headers();
    expect(h['content-security-policy']).toContain("frame-ancestors 'none'");
    expect(h['x-content-type-options']).toBe('nosniff');
    expect(h['referrer-policy']).toBe('strict-origin-when-cross-origin');
  });
});
