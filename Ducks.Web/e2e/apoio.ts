import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { expect, type Page, type ConsoleMessage } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

export const API = process.env.E2E_API_URL || 'http://localhost:5058';
export const SENHA = 'SenhaTeste#2026';
export const sufixo = Date.now().toString(36);
export const contas = {
  admin: { nome: 'Admin E2E', email: `admin.${sufixo}@teste.ducks`, senha: SENHA },
  curador: { nome: 'Curadora E2E', email: `curador.${sufixo}@teste.ducks`, senha: SENHA },
  moderador: { nome: 'Moderador E2E', email: `moderador.${sufixo}@teste.ducks`, senha: SENHA },
  aluno: { nome: 'Aluna E2E', email: `aluno.${sufixo}@teste.ducks`, senha: SENHA }
};
export const nomes = {
  categoria: `Categoria E2E ${sufixo}`,
  trilha: `Trilha E2E ${sufixo}`,
  modulo: `Módulo de testes ${sufixo}`,
  aula: `Aula de introdução ${sufixo}`,
  simulado: `Simulado E2E ${sufixo}`,
  desafio: `Desafio E2E ${sufixo}`,
  conquista: `Conquista E2E ${sufixo}`
};

/** Executa SQL no banco de teste usando o comando de E2E_SQL (ex.: um script com sqlcmd). */
export function sql(comando: string) {
  const exe = process.env.E2E_SQL;
  if (!exe) throw new Error('Defina E2E_SQL com um comando que execute SQL no banco de teste (ver docs/TESTES.md).');
  return execFileSync(exe, [comando], { encoding: 'utf8' });
}

/** Cria a conta pela API e promove a Administrador no banco (o 1º admin sempre nasce assim; ver Database/04). */
export async function criarAdmin() {
  const r = await fetch(`${API}/api/auth/registrar`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Client-Platform': 'web' },
    body: JSON.stringify({ nomeUsuario: contas.admin.nome, email: contas.admin.email, senha: contas.admin.senha })
  });
  expect(r.status, await r.clone().text()).toBeLessThan(300);
  sql(
    `DECLARE @u INT = (SELECT UsuarioID FROM dbo.Usuarios WHERE Email = N'${contas.admin.email}'); DELETE FROM dbo.UsuarioPapeis WHERE UsuarioID = @u; INSERT INTO dbo.UsuarioPapeis (UsuarioID, PapelID, AtribuidoEm) SELECT @u, PapelID, SYSUTCDATETIME() FROM dbo.Papeis WHERE NomePapel = N'Administrador';`
  );
}

/** Token de acesso direto da API (para conferir que o back-end barra o que o site esconde). */
export async function tokenApi(email: string, senha: string) {
  const r = await fetch(`${API}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Client-Platform': 'web' }, body: JSON.stringify({ email, senha }) });
  expect(r.status).toBe(200);
  return ((await r.json()) as { token: string }).token;
}

export async function aceitarCookies(page: Page) {
  const banner = page.getByRole('region', { name: 'Aviso de cookies' });
  try {
    await banner.waitFor({ state: 'visible', timeout: 4000 });
    await banner.getByRole('button', { name: 'Rejeitar', exact: true }).click();
    await banner.waitFor({ state: 'hidden' });
  } catch {
    /* já havia escolha salva neste navegador */
  }
}

/** Preenche e envia o login, sem esperar o resultado (usado para testar recusas). */
export async function tentarEntrar(page: Page, conta: { email: string; senha: string }, equipe: boolean) {
  await page.goto(equipe ? '/login/equipe' : '/login');
  await aceitarCookies(page);
  await page.getByLabel('E-mail').fill(conta.email);
  await page.getByLabel('Senha', { exact: true }).fill(conta.senha);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
}

/** Faz login e espera sair da tela de login. */
export async function entrar(page: Page, conta: { email: string; senha: string }, equipe: boolean) {
  await tentarEntrar(page, conta, equipe);
  await expect(page).not.toHaveURL(/\/login/, { timeout: 15000 });
}

export async function sair(page: Page) {
  await page.getByRole('button', { name: 'Sair' }).click();
  await expect(page).toHaveURL(/\/$/);
}

/** Erros do console (ignora 401/403/404 esperados em testes de permissão). */
export function vigiarConsole(page: Page) {
  const erros: string[] = [];
  page.on('console', (m: ConsoleMessage) => {
    if (m.type() === 'error' && !/status of (401|403|404|409|503)/.test(m.text())) erros.push(m.text());
  });
  page.on('pageerror', (e) => erros.push(String(e)));
  return erros;
}

/** Verificação automática WCAG 2.x A/AA com axe-core. */
export async function semViolacoesA11y(page: Page, contexto: string) {
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).exclude('.avisos-rapidos').analyze();
  const graves = r.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`);
  expect(graves, `Acessibilidade em ${contexto}`).toEqual([]);
}

/** Link de redefinição do último e-mail simulado para o endereço (log da API em Development com Email__Provedor=Mock). */
export function linkRedefinicao(email: string): string | null {
  const arquivo = process.env.E2E_API_LOG;
  if (!arquivo) return null;
  const log = readFileSync(arquivo, 'utf8');
  const i = log.lastIndexOf(`Para: ${email}`);
  if (i < 0) return null;
  const m = log.slice(i).match(/https?:\/\/[^\s]+redefinir-senha\?token=[^\s]+/);
  return m ? m[0] : null;
}

export async function semRolagemHorizontal(page: Page, contexto: string) {
  const largura = await page.evaluate(() => [document.documentElement.scrollWidth, window.innerWidth]);
  expect(largura[0], `Rolagem horizontal em ${contexto}`).toBeLessThanOrEqual(largura[1] + 1);
}
