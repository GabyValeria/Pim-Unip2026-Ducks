/*
 * Teste ponta a ponta do Ducks.Mobile (versão web do mesmo código) contra a Ducks.Api real.
 *
 *   E2E_EMAIL=aluno@exemplo.com E2E_SENHA=... npm run test:e2e-web
 *
 * Variáveis: E2E_EMAIL / E2E_SENHA (conta de ESTUDANTE, obrigatórias), API_DESTINO (padrão: API do Azure),
 * E2E_PORTA (padrão 8099), E2E_TRILHA (padrão 1). Use --sem-build para reaproveitar o build anterior.
 *
 * Fluxo: login → sessão renovada sozinha (relógio adiantado 16 min) → recarregar a página mantém o login →
 * matricular → concluir aula → simulado (responder e finalizar) → resultado → Duck Bot → sem conexão →
 * capturas de todas as telas em 360 px no tema claro e no escuro (pasta testes/e2e-web/relatorio).
 * Precisa do Playwright com Chromium (npx playwright install chromium, se ainda não tiver).
 */
const { execSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { iniciarServidor } = require('./servidor');

const RAIZ = path.resolve(__dirname, '..', '..');
const DIST = path.join(__dirname, 'dist');
const RELATORIO = path.join(__dirname, 'relatorio');
const PORTA = Number(process.env.E2E_PORTA ?? 8099);
const BASE = `http://localhost:${PORTA}`;
const API_DESTINO = process.env.API_DESTINO ?? 'https://ducks-api-cxcjgnd2b0hnhnas.brazilsouth-01.azurewebsites.net';
const TRILHA = process.env.E2E_TRILHA ?? '1';
const { E2E_EMAIL, E2E_SENHA } = process.env;

if (!E2E_EMAIL || !E2E_SENHA) {
  console.error('Defina E2E_EMAIL e E2E_SENHA (conta de estudante).');
  process.exit(2);
}

const resultados = [];
let navegacoesComRecarga = 0;
async function etapa(nome, fn) {
  const inicio = Date.now();
  try {
    await fn();
    resultados.push({ nome, ok: true, ms: Date.now() - inicio });
    console.log(`  ✓ ${nome} (${((Date.now() - inicio) / 1000).toFixed(1)} s)`);
  } catch (e) {
    resultados.push({ nome, ok: false, erro: String(e.message ?? e).split('\n')[0] });
    console.log(`  ✗ ${nome}\n    ${String(e.message ?? e).split('\n').slice(0, 4).join('\n    ')}`);
    throw e;
  }
}

async function principal() {
  if (!process.argv.includes('--sem-build')) {
    console.log('Gerando a versão web…');
    execSync(`npx expo export --platform web --output-dir ${JSON.stringify(DIST)}`, {
      cwd: RAIZ,
      stdio: 'inherit',
      env: { ...process.env, EXPO_PUBLIC_API_URL: BASE, EXPO_PUBLIC_TESTE_E2E: '1' },
    });
  }
  fs.rmSync(RELATORIO, { recursive: true, force: true });
  fs.mkdirSync(RELATORIO, { recursive: true });
  const servidor = await iniciarServidor({ porta: PORTA, pasta: DIST, apiDestino: API_DESTINO });
  const { chromium } = require('playwright');
  const navegador = await chromium.launch();
  const contexto = await navegador.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, locale: 'pt-BR' });
  const p = await contexto.newPage();
  const chamadas = [];
  const errosJs = [];
  p.on('request', (r) => r.url().includes('/api/') && chamadas.push({ metodo: r.method(), url: r.url().replace(BASE, ''), cabecalhos: r.headers() }));
  const respostas = [];
  p.on('response', (r) => r.url().includes('/api/') && respostas.push(`${r.status()} ${r.request().method()} ${r.url().replace(BASE, '').split('?')[0]}`));
  p.on('pageerror', (e) => errosJs.push(e.message));
  const tela = (id, ms = 45000) => p.getByTestId(id).first().waitFor({ timeout: ms });
  const foto = async (nome) => {
    // Espera os esqueletos de carregamento sumirem da tela visível.
    await p.waitForFunction(() => ![...document.querySelectorAll('[data-testid="esqueleto"]')].some((e) => e.offsetParent !== null), null, { timeout: 20000 }).catch(() => undefined);
    await p.waitForTimeout(300);
    await p.screenshot({ path: path.join(RELATORIO, `${nome}.png`), fullPage: true });
  };
  const esperarRede = () => p.waitForLoadState('networkidle', { timeout: 30000 }).catch(() => undefined);
  // Navega dentro do app (sem recarregar a página): recarregar refaz o refresh e a API limita 10/min por IP.
  const ir = async (rota, id) => {
    await p.evaluate((r) => {
      window.history.pushState(null, '', r);
      window.dispatchEvent(new PopStateEvent('popstate', { state: null }));
    }, rota);
    const ok = await p.getByTestId(id).first().waitFor({ timeout: 8000 }).then(() => true, () => false);
    if (!ok) {
      navegacoesComRecarga++;
      await p.goto(BASE + rota);
      await tela(id);
    }
    await esperarRede();
  };

  try {
    console.log(`Testando ${BASE} → ${API_DESTINO}`);
    await p.clock.install();

    await etapa('Splash e tela de login', async () => {
      await p.goto(BASE + '/');
      await tela('splash', 15000).then(() => p.screenshot({ path: path.join(RELATORIO, '01-splash.png') })).catch(() => undefined);
      await tela('login-email');
      await foto('02-login');
    });

    await etapa('Esqueci a senha e cadastro (passos 1 e 2, sem enviar)', async () => {
      await p.getByTestId('link-esqueci').click();
      await tela('esqueci-email');
      await foto('03-esqueci-senha');
      await p.goBack();
      await tela('login-email');
      await p.getByTestId('link-cadastro').click();
      await tela('cadastro-nome');
      await p.getByTestId('cadastro-nome').fill('Pessoa de Teste');
      await p.getByTestId('cadastro-email').fill('nao.enviar@exemplo.com');
      await p.getByTestId('cadastro-senha').fill('SenhaForte@2026');
      await p.getByTestId('cadastro-confirmacao').fill('SenhaForte@2026');
      await foto('04-cadastro');
      await p.getByTestId('cadastro-continuar').click();
      await tela('cadastro-aceite');
      await esperarRede();
      await foto('05-cadastro-interesses');
      await p.getByTestId('cadastro-criar').click();
      await tela('erro-aceite'); // sem aceite não envia
      if (chamadas.some((c) => c.url === '/api/auth/registrar')) throw new Error('Cadastro enviado sem aceite');
      await p.goto(BASE + '/login');
      await tela('login-email');
    });

    await etapa('Login de estudante (X-Client-Platform: mobile, refresh no corpo)', async () => {
      await p.getByTestId('login-email').fill(E2E_EMAIL);
      await p.getByTestId('login-senha').fill(E2E_SENHA);
      await p.getByTestId('login-entrar').click();
      await tela('tela-inicio', 90000);
      await esperarRede();
      const login = chamadas.find((c) => c.url === '/api/auth/login');
      if (login?.cabecalhos['x-client-platform'] !== 'mobile') throw new Error('Login sem X-Client-Platform: mobile');
      await foto('07-inicio');
    });

    await etapa('Sessão passa de 15 min: renova o token sozinha', async () => {
      const antes = chamadas.filter((c) => c.url === '/api/auth/refresh').length;
      await p.clock.fastForward('16:00');
      const renovou = p.waitForResponse((r) => r.url().endsWith('/api/auth/refresh'), { timeout: 30000 });
      await p.getByRole('tab', { name: /Desafios/ }).click();
      const r = await renovou;
      if (r.status() !== 200) throw new Error(`refresh respondeu ${r.status()}`);
      await tela('tela-desafios');
      await esperarRede();
      await p.waitForTimeout(1500);
      const depois = chamadas.filter((c) => c.url === '/api/auth/refresh').length;
      if (depois <= antes) throw new Error('Nenhum POST /api/auth/refresh depois de 16 minutos');
      if (await p.getByTestId('login-email').count()) throw new Error('Voltou para o login');
    });

    await etapa('Recarregar o app mantém a sessão (refresh guardado)', async () => {
      await p.reload();
      await tela('tela-desafios', 60000);
      await esperarRede();
      await foto('14-desafios');
    });

    await etapa(`Curso ${TRILHA}: detalhe e matrícula`, async () => {
      await ir(`/curso/${TRILHA}`, 'tela-curso');
      const matricular = p.getByTestId('curso-matricular');
      await matricular.or(p.getByTestId('curso-continuar')).first().waitFor({ timeout: 30000 });
      if (await matricular.count()) await matricular.click();
      await tela('curso-continuar');
      await foto('09-curso');
    });

    await etapa('Mapa da trilha', async () => {
      await p.getByTestId('curso-continuar').click();
      await tela('tela-mapa');
      await esperarRede();
      await foto('10-mapa');
    });

    let aulaUrl = '';
    await etapa('Concluir aula', async () => {
      await ir(`/curso/${TRILHA}`, 'tela-curso');
      await p.locator('[data-testid^="aula-"]').first().click();
      await tela('tela-aula');
      await esperarRede();
      aulaUrl = new URL(p.url()).pathname + new URL(p.url()).search;
      await foto('11-aula');
      // Pula aulas já concluídas em execuções anteriores (a conta de teste é reaproveitada).
      const botao = p.getByTestId('concluir-aula').locator('visible=true');
      const proxima = p.getByTestId('proxima-aula').locator('visible=true');
      for (let i = 0; i < 30; i++) {
        await botao.or(proxima).or(p.getByText('Voltar ao mapa').locator('visible=true')).first().waitFor({ timeout: 30000 });
        if (await botao.count()) break;
        if (!(await proxima.count())) throw new Error(`Todas as aulas da trilha ${TRILHA} já foram concluídas por esta conta. Rode com E2E_TRILHA=<outra trilha>.`);
        await proxima.click();
        await p.waitForTimeout(800);
        await esperarRede();
      }
      await botao.click();
      await p.getByTestId('aula-concluida').locator('visible=true').waitFor({ timeout: 30000 });
      const fechar = p.getByTestId('fechar-conquista');
      if (await fechar.isVisible().catch(() => false)) {
        await foto('16-modal-conquista');
        await fechar.click();
      }
    });

    await etapa('Simulado: iniciar, responder tudo e finalizar', async () => {
      await ir('/simulados', 'tela-simulados');
      await foto('extra-simulados');
      await p.locator('[data-testid^="simulado-"]').first().click();
      await tela('tela-simulado');
      await esperarRede();
      await p.getByTestId('iniciar-prova').click();
      await tela('enunciado');
      await esperarRede();
      await foto('12-prova');
      for (let i = 0; i < 60; i++) {
        await p.getByTestId('alternativa-0').click();
        if (await p.getByTestId('proxima-questao').count()) await p.getByTestId('proxima-questao').click();
        else break;
      }
      await p.getByTestId('finalizar-prova').click();
      if (await p.getByTestId('modal-confirmar-sim').isVisible().catch(() => false)) await p.getByTestId('modal-confirmar-sim').click();
      await tela('tela-resultado', 60000);
      await esperarRede();
      const fechar = p.getByTestId('fechar-conquista');
      if (await fechar.isVisible().catch(() => false)) await fechar.click();
      await foto('extra-resultado');
    });

    await etapa('Modal "Sair da atividade?" ao voltar no meio da prova', async () => {
      await ir('/simulados', 'tela-simulados');
      await p.locator('[data-testid^="simulado-"]').first().click();
      await tela('tela-simulado');
      await p.getByTestId('iniciar-prova').click();
      await tela('enunciado');
      await p.goBack();
      await p.getByText('Sair da atividade?').waitFor({ timeout: 10000 });
      await p.waitForTimeout(600); // fim da animação do modal
      await foto('13-modal-sair');
      await p.getByTestId('modal-confirmar-sim').click(); // "Continuar a atividade"
      await tela('enunciado');
    });

    await etapa('Duck Bot responde (IA real da API)', async () => {
      await ir('/duckbot', 'tela-duckbot');
      await p.getByTestId('duckbot-campo').fill('Em uma frase: o que é hardware?');
      await p.getByTestId('duckbot-enviar').click();
      await p.waitForResponse((r) => r.url().includes('/api/chat'), { timeout: 60000 });
      await p.waitForTimeout(1500);
      if (await p.getByTestId('duckbot-erro').count()) throw new Error('Duck Bot mostrou erro: ' + (await p.getByTestId('duckbot-erro').innerText()));
      await foto('extra-duckbot');
    });

    await etapa('Telas restantes (claro)', async () => {
      for (const [rota, id, nome] of [
        ['/cursos', 'tela-cursos', '08-cursos'],
        ['/gerar-prova', 'tela-gerar-prova', 'extra-gerar-prova'],
        ['/perfil', 'tela-perfil', '15-perfil'],
        ['/conquistas', 'tela-conquistas', '16-conquistas'],
        ['/desempenho', 'tela-desempenho', 'extra-desempenho'],
        ['/notificacoes', 'tela-notificacoes', 'extra-notificacoes'],
        ['/privacidade', 'tela-privacidade', 'extra-privacidade'],
        ['/editar-perfil', 'tela-editar-perfil', 'extra-editar-perfil'],
      ]) {
        await ir(rota, id);
        await foto(nome);
      }
    });

    await etapa('Tema escuro em 360 px', async () => {
      // Usa a escolha de tema do próprio app (Perfil → Aparência → Escuro).
      await ir('/perfil', 'tela-perfil');
      await p.getByTestId('segmento-escuro').locator('visible=true').click();
      for (const [rota, id, nome] of [
        ['/inicio', 'tela-inicio', 'escuro-inicio'],
        ['/cursos', 'tela-cursos', 'escuro-cursos'],
        [`/curso/${TRILHA}`, 'tela-curso', 'escuro-curso'],
        [`/mapa/${TRILHA}`, 'tela-mapa', 'escuro-mapa'],
        [aulaUrl, 'tela-aula', 'escuro-aula'],
        ['/desafios', 'tela-desafios', 'escuro-desafios'],
        ['/perfil', 'tela-perfil', 'escuro-perfil'],
        ['/duckbot', 'tela-duckbot', 'escuro-duckbot'],
      ]) {
        await ir(rota, id);
        await p.waitForTimeout(500);
        await foto(nome);
      }
      await ir('/perfil', 'tela-perfil');
      await p.getByTestId('segmento-sistema').locator('visible=true').click();
    });

    await etapa('Sem conexão: faixa offline e cópia guardada', async () => {
      // No celular o código já está todo no aparelho; na web cada tela é baixada na 1ª visita, então visita antes.
      await ir('/cursos', 'tela-cursos');
      await ir('/inicio', 'tela-inicio');
      await contexto.setOffline(true);
      await tela('faixa-offline', 15000);
      await p.getByRole('tab', { name: /Cursos/ }).click();
      await tela('tela-cursos');
      await p.waitForTimeout(1500);
      await foto('offline-cursos');
      await contexto.setOffline(false);
    });

    await etapa('Sair da conta', async () => {
      await ir('/perfil', 'tela-perfil');
      await p.getByTestId('sair').click();
      await p.getByTestId('modal-confirmar-sim').click();
      await tela('login-email');
      if (!chamadas.some((c) => c.url === '/api/auth/logout')) throw new Error('Não chamou POST /api/auth/logout');
    });
  } catch {
    await foto('falha').catch(() => undefined);
  } finally {
    const resumo = {
      quando: new Date().toISOString(),
      api: API_DESTINO,
      etapas: resultados,
      navegacoesComRecarga,
      errosJavaScript: errosJs,
      respostasApi: respostas,
      chamadasApi: [...new Set(chamadas.map((c) => `${c.metodo} ${c.url.split('?')[0].replace(/\/\d+/g, '/{id}')}`))].sort(),
    };
    fs.writeFileSync(path.join(RELATORIO, 'resultado.json'), JSON.stringify(resumo, null, 2));
    await navegador.close();
    servidor.close();
    const falhas = resultados.filter((r) => !r.ok).length;
    console.log(`\n${resultados.length - falhas} de ${resultados.length} etapas ok. Capturas em ${RELATORIO}`);
    process.exitCode = falhas ? 1 : 0;
  }
}

principal().catch((e) => {
  console.error(e);
  process.exit(1);
});
