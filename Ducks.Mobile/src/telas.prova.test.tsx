import AsyncStorage from '@react-native-async-storage/async-storage';
import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import Prova from './app/prova/[id]';
import { carregarFila, respostasPendentes } from './lib/offline';
import { sessaoEstado } from './lib/sessaoEstado';
import type { Tentativa } from './lib/tipos';
import { json, respostaAuth, semRede, simularFetch, type ChamadaFetch } from './testes/apoio';
import { renderizar } from './testes/renderizar';
import { limparRouterFalso, parametros, router } from './testes/routerFalso';

jest.mock('expo-router', () => jest.requireActual('./testes/routerFalso'));

const tentativa: Tentativa = {
  provaUsuarioID: 77,
  provaID: 5,
  titulo: 'Simulado de Lógica',
  status: 'EM_ANDAMENTO',
  numeroTentativa: 1,
  iniciadoEm: new Date().toISOString(),
  tempoRestanteSegundos: 600,
  totalQuestoes: 2,
  respondidas: 0,
  questoes: [
    { questaoID: 1, ordem: 1, enunciado: 'Quanto é 2 + 2?', tipo: 'MULTIPLA_ESCOLHA', alternativas: [{ alternativaID: 11, texto: '3' }, { alternativaID: 12, texto: '4' }] },
    { questaoID: 2, ordem: 2, enunciado: 'Qual é a cor do céu?', tipo: 'MULTIPLA_ESCOLHA', alternativas: [{ alternativaID: 21, texto: 'Azul' }, { alternativaID: 22, texto: 'Verde' }] },
  ],
};

/** Rotas comuns: refresh, tentativa e o resto (conquistas etc.). `extra` decide PUT/POST da prova. */
function api(extra: (c: ChamadaFetch) => Response | Promise<Response> | undefined): ChamadaFetch[] {
  return simularFetch((c) => {
    if (c.url.endsWith('/api/auth/refresh')) return json(200, respostaAuth('Estudante'));
    const r = extra(c);
    if (r) return r;
    if (c.url.endsWith('/api/educacional/tentativas/77') && c.metodo === 'GET') return json(200, tentativa);
    return json(200, []);
  });
}

const respostasEnviadas = (chamadas: ChamadaFetch[]) => chamadas.filter((c) => c.metodo === 'PUT' && c.url.endsWith('/tentativas/77/respostas'));

beforeEach(async () => {
  limparRouterFalso();
  parametros.id = '77';
  await AsyncStorage.clear();
  await sessaoEstado.aplicar(respostaAuth('Estudante'));
  await carregarFila();
});

describe('Tela da prova', () => {
  it('salva as respostas com espera (debounce): troca rápida gera um único PUT', async () => {
    const chamadas = api((c) => (c.metodo === 'PUT' ? json(200, { provaUsuarioID: 77, respondidas: 1, totalQuestoes: 2, tempoRestanteSegundos: 590 }) : undefined));
    await renderizar(<Prova />);
    expect(await screen.findByText('Quanto é 2 + 2?')).toBeTruthy();
    expect(screen.getByTestId('cronometro')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('alternativa-0'));
    await fireEvent.press(screen.getByTestId('alternativa-1'));
    expect(respostasEnviadas(chamadas)).toHaveLength(0);
    await waitFor(() => expect(respostasEnviadas(chamadas)).toHaveLength(1), { timeout: 3000 });
    expect(respostasEnviadas(chamadas)[0].corpo).toEqual({ respostas: [{ questaoID: 1, alternativaID: 12 }] });
    expect(await screen.findByText(/salvo$/)).toBeTruthy();
  });

  it('sem conexão: a resposta fica na fila do aparelho', async () => {
    api((c) => (c.metodo === 'PUT' ? semRede() : undefined));
    await renderizar(<Prova />);
    await screen.findByText('Quanto é 2 + 2?');
    await fireEvent.press(screen.getByTestId('alternativa-1'));
    expect(await screen.findByText(/salvo no aparelho/, {}, { timeout: 3000 })).toBeTruthy();
    expect(await respostasPendentes(77)).toEqual({ '1': 12 });
  });

  it('finalizar com questão em branco: confirma, envia tudo, finaliza e abre o resultado', async () => {
    const chamadas = api((c) => {
      if (c.metodo === 'PUT') return json(200, { provaUsuarioID: 77, respondidas: 1, totalQuestoes: 2 });
      if (c.metodo === 'POST' && c.url.endsWith('/tentativas/77/finalizar')) return json(200, { ...tentativa, status: 'CONCLUIDA' });
      return undefined;
    });
    await renderizar(<Prova />);
    await screen.findByText('Quanto é 2 + 2?');
    await fireEvent.press(screen.getByTestId('alternativa-1'));
    await fireEvent.press(screen.getByTestId('proxima-questao'));
    expect(screen.getByText('Qual é a cor do céu?')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('finalizar-prova'));
    expect(screen.getByText(/1 questão em branco/)).toBeTruthy();
    await fireEvent.press(screen.getByText('Finalizar mesmo assim'));
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith({ pathname: '/resultado/[id]', params: { id: '77' } }));
    const ordem = chamadas.filter((c) => c.url.includes('/tentativas/77/')).map((c) => `${c.metodo} ${c.url.split('/77/')[1]}`);
    expect(ordem).toEqual(['PUT respostas', 'POST finalizar']);
    expect(respostasEnviadas(chamadas)[0].corpo).toEqual({ respostas: [{ questaoID: 1, alternativaID: 12 }] });
  });
});
