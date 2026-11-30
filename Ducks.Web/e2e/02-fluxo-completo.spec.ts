import { expect, test, type Page } from '@playwright/test';
import { API, contas, criarAdmin, entrar, tentarEntrar, linkRedefinicao, nomes, sair, sufixo, semRolagemHorizontal, semViolacoesA11y, tokenApi, vigiarConsole } from './apoio';

/**
 * Fluxo completo com os 4 perfis, contra a API e o SQL Server reais:
 * admin cria a equipe e a gamificação → curador cria conteúdo → moderador aprova/pede correção →
 * aluno se cadastra, estuda, faz simulado, cumpre desafio → permissões conferidas na API → redefinição de senha.
 */
test.describe.configure({ mode: 'serial' });

let errosConsole: string[] = [];
test.beforeEach(({ page }) => {
  errosConsole = vigiarConsole(page);
});
test.afterEach(() => {
  expect(errosConsole, 'Erros no console do navegador').toEqual([]);
});

/** Acessibilidade (claro e escuro) e celular sem rolagem lateral na página atual. */
async function checar(page: Page, contexto: string) {
  await page.waitForTimeout(500); // o menu lateral anima a troca do item ativo
  await semViolacoesA11y(page, contexto);
  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(page.locator('html')).toHaveClass(/tema-escuro/);
  await page.waitForTimeout(700); // espera as transições de cor do CSS terminarem
  await semViolacoesA11y(page, `${contexto} (escuro)`);
  const tamanho = page.viewportSize();
  await page.setViewportSize({ width: 360, height: 740 });
  await semRolagemHorizontal(page, `${contexto} (celular)`);
  await page.waitForTimeout(400);
  await semViolacoesA11y(page, `${contexto} (escuro, celular)`);
  await page.emulateMedia({ colorScheme: 'light' });
  if (tamanho) await page.setViewportSize(tamanho);
}

async function preencherDialogo(page: Page, titulo: string | RegExp) {
  const d = page.getByRole('dialog', { name: titulo });
  await expect(d).toBeVisible();
  return d;
}

async function aviso(page: Page, texto: string | RegExp) {
  await expect(page.locator('.avisos-rapidos').getByText(texto).first()).toBeVisible();
}

test('admin: entra pela área administrativa, cria a equipe e a gamificação', async ({ page }) => {
  await criarAdmin();
  await entrar(page, contas.admin, true);
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByRole('heading', { name: 'Painel Administrativo' })).toBeVisible();
  await expect(page.getByText('Total de usuários')).toBeVisible();
  await checar(page, '/admin');

  await page.locator('.sidebar').getByRole('link', { name: 'Usuários', exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/usuarios/);
  for (const [conta, perfil] of [
    [contas.curador, 'Curador'],
    [contas.moderador, 'Moderador']
  ] as const) {
    await page.getByRole('button', { name: 'Novo membro da equipe' }).click();
    const d = await preencherDialogo(page, 'Novo membro da equipe');
    await d.getByLabel('Nome').fill(conta.nome);
    await d.getByLabel('E-mail').fill(conta.email);
    await d.getByLabel('Senha provisória').fill(conta.senha);
    await d.getByLabel('Perfil').selectOption({ label: perfil });
    await d.getByRole('button', { name: 'Criar conta' }).click();
    await aviso(page, /Conta criada/);
    await expect(d).toBeHidden();
  }
  await page.getByLabel('Buscar por nome ou e-mail').fill(contas.curador.email);
  await expect(page.getByRole('row').filter({ hasText: contas.curador.email }).getByRole('cell', { name: 'Curador', exact: true })).toBeVisible();
  await checar(page, '/admin/usuarios');

  await page.locator('.sidebar').getByRole('link', { name: 'Gamificação', exact: true }).click();
  await page.getByRole('button', { name: 'Nova conquista' }).click();
  let d = await preencherDialogo(page, 'Nova conquista');
  await d.getByLabel('Nome').fill(nomes.conquista);
  await d.getByLabel('Descrição').fill('Concluiu o desafio de testes.');
  await d.getByLabel('XP necessário').fill('0');
  await d.getByRole('button', { name: 'Salvar' }).click();
  await aviso(page, 'Conquista criada.');

  await page.getByRole('button', { name: 'Novo desafio' }).click();
  d = await preencherDialogo(page, 'Novo desafio');
  await d.getByLabel('Nome').fill(nomes.desafio);
  await d.getByLabel('Descrição').fill('Conclua 1 aula.');
  await d.getByLabel('O aluno precisa de').selectOption('AULAS_CONCLUIDAS');
  await d.getByLabel('Meta (quantidade)').fill('1');
  await d.getByLabel('Recompensa (XP)').fill('20');
  await d.getByLabel('Conquista ao concluir (opcional)').selectOption({ label: nomes.conquista });
  await d.getByRole('button', { name: 'Salvar' }).click();
  await aviso(page, 'Desafio criado.');
  await expect(page.getByRole('cell', { name: new RegExp(nomes.desafio) })).toBeVisible();
  await checar(page, '/admin/gamificacao');

  for (const [link, titulo] of [
    ['Perfis e Permissões', 'Perfis e Permissões'],
    ['Configurações', 'Configurações do Sistema'],
    ['Auditoria', 'Auditoria'],
    ['Assistente de IA', 'Assistente de IA']
  ]) {
    await page.getByRole('link', { name: link, exact: true }).click();
    await expect(page.getByRole('heading', { level: 1, name: titulo })).toBeVisible();
    await expect(page.locator('.state-box.state-error')).toHaveCount(0);
    await checar(page, link);
  }
  await expect(page.getByRole('button', { name: 'Gerar com IA' })).toBeVisible();
  // A conta de admin não entra pelo login do aluno
  await sair(page);
  await tentarEntrar(page, contas.admin, false);
  await expect(page.getByText(/Use o Acesso administrativo/)).toBeVisible();
});

test('curador: categoria, trilha, módulo, aula e questões; envia para revisão', async ({ page }) => {
  await entrar(page, contas.curador, true);
  await expect(page).toHaveURL(/\/curador$/);
  await checar(page, '/curador');

  await page.locator('.sidebar').getByRole('link', { name: 'Categorias', exact: true }).click();
  await page.getByRole('button', { name: 'Nova categoria' }).click();
  let d = await preencherDialogo(page, 'Nova categoria');
  await d.getByLabel('Nome').fill(nomes.categoria);
  await d.getByRole('button', { name: 'Salvar' }).click();
  await aviso(page, 'Categoria criada.');

  await page.locator('.sidebar').getByRole('link', { name: 'Trilhas e Aulas', exact: true }).click();
  await page.getByRole('button', { name: 'Nova trilha' }).click();
  d = await preencherDialogo(page, 'Nova trilha');
  await d.getByLabel('Nome da trilha').fill(nomes.trilha);
  await d.getByLabel('Descrição').fill('Trilha criada pelo teste automático.');
  await d.getByLabel('Categoria').selectOption({ label: nomes.categoria });
  await d.getByRole('button', { name: 'Criar trilha' }).click();
  await expect(page).toHaveURL(/\/curador\/trilhas\/\d+$/);
  await expect(page.getByRole('heading', { level: 1, name: nomes.trilha })).toBeVisible();

  await page.getByRole('button', { name: 'Novo módulo' }).click();
  d = await preencherDialogo(page, 'Novo módulo');
  await d.getByLabel('Título do módulo').fill(nomes.modulo);
  await d.getByRole('button', { name: 'Salvar' }).click();
  await aviso(page, /Módulo criado/);

  await page.getByRole('button', { name: 'Nova aula' }).click();
  d = await preencherDialogo(page, 'Nova aula');
  await d.getByLabel('Título da aula').fill(nomes.aula);
  await d.getByLabel('Conteúdo da aula').fill('HTML estrutura a página. CSS define a aparência. JavaScript adiciona comportamento.');
  await d.getByRole('button', { name: 'Salvar' }).click();
  await aviso(page, /Aula criada/);

  for (let i = 0; i < 2; i++) {
    await page.getByRole('button', { name: 'Enviar para revisão' }).first().click();
    await aviso(page, 'Enviado para a moderação.');
    await page.locator('.avisos-rapidos .alert').first().waitFor({ state: 'detached', timeout: 8000 }).catch(() => undefined);
  }
  await expect(page.getByRole('button', { name: 'Enviar para revisão' })).toHaveCount(0);
  await checar(page, '/curador/trilhas/[id]');

  await page.locator('.sidebar').getByRole('link', { name: 'Banco de Questões', exact: true }).click();
  for (const [enunciado, certa] of [
    [`Qual linguagem define a aparência de uma página? (${sufixo})`, 'CSS'],
    [`Qual linguagem adiciona comportamento à página? (${sufixo})`, 'JavaScript']
  ]) {
    await page.getByRole('button', { name: 'Nova questão' }).click();
    d = await preencherDialogo(page, 'Nova questão');
    await d.getByLabel('Enunciado').fill(enunciado);
    await d.getByLabel('Trilha', { exact: true }).selectOption({ label: nomes.trilha });
    const opcoes = [certa, 'Python', 'SQL', 'C#'];
    for (let i = 0; i < 4; i++) await d.getByLabel(`Alternativa ${'ABCD'[i]}`, { exact: true }).fill(opcoes[i]);
    await d.getByLabel('Por que está certa ou errada (opcional)').first().fill(`${certa} é a resposta certa.`);
    await d.getByRole('button', { name: 'Salvar questão' }).click();
    await aviso(page, 'Questão criada como rascunho.');
    await expect(d).toBeHidden();
  }
  // Só as linhas desta trilha: o banco pode ter questões de execuções anteriores.
  const daTrilha = page.getByRole('row').filter({ hasText: nomes.trilha });
  for (let i = 0; i < 2; i++) {
    await daTrilha.getByRole('button', { name: 'Enviar para revisão' }).first().click();
    await aviso(page, 'Questão enviada para a moderação.');
    await expect(daTrilha.getByRole('button', { name: 'Enviar para revisão' })).toHaveCount(1 - i);
  }
  await checar(page, '/curador/questoes');
  await sair(page);
});

test('moderador: aprova o conteúdo e pede correção de uma questão', async ({ page }) => {
  await entrar(page, contas.moderador, true);
  await expect(page).toHaveURL(/\/moderador$/);
  await checar(page, '/moderador');
  await page.locator('.sidebar').getByRole('link', { name: 'Validar Conteúdo', exact: true }).click();
  await page.getByLabel('Buscar pelo título').fill('');

  // Itens deste teste: trilha, módulo, aula e 2 questões
  let rejeitada = false;
  for (let i = 0; i < 5; i++) {
    const linha = page
      .getByRole('row')
      .filter({ hasText: new RegExp(`${nomes.trilha}|${nomes.modulo}|${nomes.aula}|Qual linguagem.*${sufixo}`) })
      .first();
    await linha.getByRole('link', { name: 'Revisar' }).click();
    await expect(page).toHaveURL(/\/moderador\/revisar\/\w+\/\d+/);
    if (i === 0) await checar(page, '/moderador/revisar');
    const titulo = (await page.getByRole('heading', { level: 1 }).textContent()) ?? '';
    if (!rejeitada && titulo.includes('comportamento')) {
      rejeitada = true;
      await page.getByRole('button', { name: 'Pedir correção' }).click();
      const d = await preencherDialogo(page, 'Pedir correção');
      await d.getByLabel('O que precisa ser corrigido').fill('Explique melhor por que as outras alternativas estão erradas.');
      await d.getByRole('button', { name: 'Pedir correção' }).click();
      await aviso(page, 'Correção pedida ao curador.');
    } else {
      await page.getByRole('button', { name: 'Aprovar e publicar' }).click();
      const d = await preencherDialogo(page, 'Aprovar conteúdo');
      await d.getByRole('button', { name: 'Aprovar' }).click();
      await aviso(page, 'Conteúdo aprovado e publicado.');
    }
    await expect(page).toHaveURL(/\/moderador\/fila$/);
  }
  expect(rejeitada).toBe(true);
  await page.locator('.sidebar').getByRole('link', { name: 'Histórico', exact: true }).click();
  await expect(page.getByRole('cell', { name: 'Correção pedida' }).first()).toBeVisible();
  await checar(page, '/moderador/historico');
  await sair(page);
});

test('curador: vê a correção pedida e monta o simulado com a questão aprovada', async ({ page }) => {
  await entrar(page, contas.curador, true);
  await page.goto('/curador/questoes?status=REJEITADO');
  await expect(page.getByRole('row').filter({ hasText: 'comportamento' }).filter({ hasText: nomes.trilha }).getByText('Correção pedida')).toBeVisible();

  await page.locator('.sidebar').getByRole('link', { name: 'Simulados', exact: true }).click();
  await page.getByRole('button', { name: 'Novo simulado' }).click();
  const d = await preencherDialogo(page, 'Novo simulado');
  await d.getByLabel('Título').fill(nomes.simulado);
  await d.getByLabel('Trilha (opcional)').selectOption({ label: nomes.trilha });
  await d.getByLabel('Número de questões').fill('1');
  await d.getByLabel('Tempo (minutos)').fill('10');
  await d.getByRole('button', { name: 'Salvar' }).click();
  await expect(page).toHaveURL(/\/curador\/simulados\/\d+$/);

  await page.getByRole('button', { name: 'Escolher questões' }).click();
  const e = await preencherDialogo(page, 'Escolher questões');
  await e.getByRole('checkbox', { name: /aparência/ }).check();
  await e.getByRole('button', { name: /Adicionar 1/ }).click();
  await aviso(page, 'Questões adicionadas.');
  await expect(page.getByRole('cell', { name: /aparência/ })).toBeVisible();
  await page.getByRole('button', { name: 'Enviar para revisão' }).click();
  await aviso(page, 'Simulado enviado para a moderação.');
  await checar(page, '/curador/simulados/[id]');
  await sair(page);
});

test('moderador: aprova o simulado', async ({ page }) => {
  await entrar(page, contas.moderador, true);
  await page.goto('/moderador/fila');
  await page.getByRole('row').filter({ hasText: nomes.simulado }).getByRole('link', { name: 'Revisar' }).click();
  await expect(page.getByText(/aparência/)).toBeVisible();
  await page.getByRole('button', { name: 'Aprovar e publicar' }).click();
  await (await preencherDialogo(page, 'Aprovar conteúdo')).getByRole('button', { name: 'Aprovar' }).click();
  await aviso(page, 'Conteúdo aprovado e publicado.');
  await sair(page);
});

test('aluno: cadastro, desafio, trilha, aula, simulado com correção, conquista e Duck Bot', async ({ page }) => {
  await page.goto('/cadastro');
  await page.getByRole('region', { name: 'Aviso de cookies' }).getByRole('button', { name: 'Rejeitar', exact: true }).click();
  await page.getByLabel('Nome').fill(contas.aluno.nome);
  await page.getByLabel('E-mail').fill(contas.aluno.email);
  await page.getByLabel('Senha', { exact: true }).fill(contas.aluno.senha);
  await page.getByLabel('Confirmar senha').fill(contas.aluno.senha);
  await page.getByRole('button', { name: 'Criar conta' }).click();
  await expect(page.getByText(/aceite os Termos de Uso/i)).toBeVisible();
  await page.getByRole('checkbox', { name: /Termos de Uso/ }).check();
  await page.getByRole('button', { name: 'Criar conta' }).click();
  await expect(page).toHaveURL(/\/aluno/);
  await expect(page.getByRole('heading', { level: 1, name: /Olá/ })).toBeVisible();
  await checar(page, '/aluno');

  // Entra no desafio antes de estudar (o progresso conta a partir da inscrição)
  await page.locator('.sidebar').getByRole('link', { name: 'Metas e Desafios', exact: true }).click();
  const cartao = page.locator('.meta-card').filter({ hasText: nomes.desafio });
  // A lista é paginada (10 por página): avança até achar o desafio criado neste teste.
  await expect(page.locator('.meta-card').first()).toBeVisible();
  while (!(await cartao.count())) {
    const proxima = page.getByRole('button', { name: 'Próxima página' });
    await expect(proxima).toBeEnabled();
    await proxima.click();
    await page.waitForTimeout(500);
  }
  await cartao.getByRole('button', { name: 'Participar' }).click();
  await aviso(page, /Você entrou no desafio/);
  await expect(cartao.getByRole('button', { name: 'Resgatar recompensa' })).toBeDisabled();
  await checar(page, '/aluno/desafios');

  await page.locator('.sidebar').getByRole('link', { name: 'Cursos e Trilhas', exact: true }).click();
  await page.getByRole('searchbox').first().fill(nomes.trilha);
  await page.getByRole('link', { name: new RegExp(nomes.trilha) }).first().click();
  await expect(page.getByRole('heading', { level: 1, name: nomes.trilha })).toBeVisible();
  await page.getByRole('button', { name: 'Matricular-se nesta trilha' }).click();
  await aviso(page, /matr/i);
  await checar(page, '/aluno/trilhas/[id]');
  await page.locator('a.btn-acao[href^="/aluno/aulas/"]').first().click();
  await expect(page.getByRole('heading', { level: 1, name: nomes.aula })).toBeVisible();
  await page.getByRole('button', { name: 'Marcar como concluída' }).click();
  await aviso(page, /XP/);
  await checar(page, '/aluno/aulas/[id]');

  await page.locator('.sidebar').getByRole('link', { name: 'Provas e Simulados', exact: true }).click();
  await page.getByRole('link', { name: new RegExp(nomes.simulado) }).first().click();
  await page.getByRole('button', { name: 'Iniciar simulado' }).click();
  await expect(page).toHaveURL(/\/aluno\/tentativas\/\d+$/);
  await expect(page.getByRole('timer')).toBeVisible();
  await checar(page, '/aluno/tentativas/[id]');
  await page.locator('label.option').filter({ hasText: /\) CSS$/ }).click();
  await expect(page.getByText('Resposta salva.')).toBeVisible();
  await page.getByRole('button', { name: 'Finalizar prova' }).click();
  await (await preencherDialogo(page, 'Finalizar a prova?')).getByRole('button', { name: 'Finalizar e ver resultado' }).click();
  await expect(page.getByText('100%').first()).toBeVisible();
  await expect(page.getByText('Aprovado! Parabéns.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Correção comentada' })).toBeVisible();
  await expect(page.getByText('CSS é a resposta certa.')).toBeVisible();
  await checar(page, 'resultado do simulado');

  await page.locator('.sidebar').getByRole('link', { name: 'Desempenho', exact: true }).click();
  await expect(page.getByRole('cell', { name: new RegExp(nomes.simulado) })).toBeVisible();
  await checar(page, '/aluno/desempenho');

  await page.locator('.sidebar').getByRole('link', { name: 'Metas e Desafios', exact: true }).click();
  await page.getByLabel('Situação').selectOption('participando');
  await cartao.getByRole('button', { name: 'Resgatar recompensa' }).click();
  await aviso(page, /Desafio concluído/);
  await page.locator('.sidebar').getByRole('link', { name: 'Conquistas', exact: true }).click();
  await expect(page.locator('.badge-card.conquistada').filter({ hasText: nomes.conquista })).toBeVisible();
  await checar(page, '/aluno/conquistas');

  await page.locator('.sidebar').getByRole('link', { name: 'Duck Bot', exact: true }).click();
  await page.getByLabel('Sua pergunta').fill('O que o CSS faz?');
  await page.getByRole('button', { name: 'Enviar pergunta' }).click();
  await expect(page.locator('.msg-usuario')).toContainText('O que o CSS faz?');
  // A saudação some quando a conversa começa; sobra a resposta do Duck Bot (IA ou modo reserva)
  await expect(page.locator('.msg-bot')).toHaveCount(1, { timeout: 30_000 });
  await expect(page.locator('.msg-bot')).not.toBeEmpty();
  await checar(page, '/aluno/duckbot');

  await page.locator('.sidebar').getByRole('link', { name: /^Notificações/ }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Notificações' })).toBeVisible();
  await checar(page, '/notificacoes');

  await page.locator('.sidebar').getByRole('link', { name: 'Perfil e Configurações', exact: true }).click();
  await page.getByLabel('Nome exibido').fill('Aluna E2E Renomeada');
  await page.getByRole('button', { name: 'Salvar nome' }).click();
  await aviso(page, 'Nome atualizado.');
  await page.getByRole('radio', { name: 'Escuro' }).check();
  await expect(page.locator('html')).toHaveClass(/tema-escuro/);
  await page.getByRole('radio', { name: 'Claro' }).check();
  await expect(page.locator('html')).not.toHaveClass(/tema-escuro/);
  await page.getByRole('radio', { name: 'Igual ao aparelho' }).check();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Baixar meus dados' }).click();
  expect((await download).suggestedFilename()).toMatch(/^meus-dados-ducks-.*\.json$/);
  await checar(page, '/perfil');

  // Recarregar mantém a sessão (refresh token no cookie HttpOnly), sem token no armazenamento do navegador
  await page.reload();
  await expect(page.getByRole('heading', { level: 1, name: 'Perfil e Configurações' })).toBeVisible();
  const guardado = await page.evaluate(() => JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage }));
  expect(guardado).not.toMatch(/eyJ[\w-]+\.[\w-]+\./);

  // Aluno não entra na área administrativa
  await page.goto('/admin/usuarios');
  await expect(page).toHaveURL(/\/acesso-negado$/);
  await page.goto('/curador');
  await expect(page).toHaveURL(/\/acesso-negado$/);
});

test('API barra quem não tem permissão (não depende do site esconder botões)', async () => {
  const aluno = await tokenApi(contas.aluno.email, contas.aluno.senha);
  const curador = await tokenApi(contas.curador.email, contas.curador.senha);
  const moderador = await tokenApi(contas.moderador.email, contas.moderador.senha);
  const chamar = (token: string, metodo: string, rota: string, corpo?: object) =>
    fetch(`${API}${rota}`, { method: metodo, headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'X-Client-Platform': 'web' }, body: corpo ? JSON.stringify(corpo) : undefined }).then((r) => r.status);

  expect(await chamar(aluno, 'GET', '/api/admin/users')).toBe(403);
  expect(await chamar(aluno, 'POST', '/api/admin/roles/assign', { usuarioID: 1, papelID: 1 })).toBe(403);
  expect(await chamar(aluno, 'GET', '/api/moderacao/pendentes')).toBe(403);
  expect(await chamar(aluno, 'POST', '/api/admin/content/trilhas', { nomeTrilha: 'x', descricao: '', materiaID: 1 })).toBe(403);
  expect(await chamar(curador, 'GET', '/api/admin/users')).toBe(403);
  expect(await chamar(curador, 'POST', '/api/moderacao/trilha/1/aprovar', {})).toBe(403);
  expect(await chamar(moderador, 'POST', '/api/admin/content/trilhas', { nomeTrilha: 'x', descricao: '', materiaID: 1 })).toBe(403);
  expect(await chamar(moderador, 'POST', '/api/admin/users', { nomeUsuario: 'x', email: 'x@x.com', senha: '12345678', papelID: 1 })).toBe(403);
  expect(await chamar('', 'GET', '/api/conta')).toBe(401);
});

test('recuperação e redefinição de senha pelo e-mail', async ({ page }) => {
  test.skip(!process.env.E2E_API_LOG, 'Defina E2E_API_LOG (log da API com Email__Provedor=Mock) para ler o link do e-mail.');
  await page.goto('/recuperar-senha');
  await page.getByRole('region', { name: 'Aviso de cookies' }).getByRole('button', { name: 'Rejeitar', exact: true }).click();
  await page.getByLabel('E-mail').fill(contas.aluno.email);
  await page.getByRole('button', { name: /Enviar/ }).click();
  await expect(page.getByRole('status').filter({ hasText: /Se existir uma conta com/ })).toBeVisible();

  let link: string | null = null;
  await expect.poll(() => (link = linkRedefinicao(contas.aluno.email)), { timeout: 15_000 }).not.toBeNull();
  await page.goto(link!.replace(/^https?:\/\/[^/]+/, ''));
  await expect(page).not.toHaveURL(/token=/); // o token sai da barra de endereço
  const nova = 'NovaSenha#2026';
  await page.getByLabel('Nova senha', { exact: true }).fill(nova);
  await page.getByLabel('Confirmar nova senha').fill(nova);
  await page.getByRole('button', { name: 'Salvar nova senha' }).click();
  await expect(page).toHaveURL(/\/login\?senha=redefinida/);
  await page.getByLabel('E-mail').fill(contas.aluno.email);
  await page.getByLabel('Senha', { exact: true }).fill(nova);
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();
  await expect(page).toHaveURL(/\/aluno$/);
  await sair(page);
});
