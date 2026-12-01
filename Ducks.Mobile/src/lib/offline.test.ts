import { json, respostaAuth, semRede, simularFetch } from '../testes/apoio';
import { alunoApi } from './endpoints';
import {
  aulasConcluidasPendentes,
  carregarFila,
  comCache,
  enfileirarConclusaoAula,
  enfileirarRespostas,
  limparDadosDoUsuario,
  pendentes,
  respostasPendentes,
  sincronizar,
} from './offline';
import { sessaoEstado } from './sessaoEstado';

jest.mock('./config', () => ({ ...jest.requireActual('./config'), ESPERA_RETENTATIVA_MS: 1 }));

async function entrarComo(id: number) {
  await sessaoEstado.aplicar(respostaAuth('Estudante', { usuarioID: id }));
  await carregarFila();
}

beforeEach(async () => {
  await sessaoEstado.limpar();
});

describe('cache offline', () => {
  it('sem conexão devolve a última cópia, separada por usuário', async () => {
    await entrarComo(1);
    simularFetch(() => json(200, [{ trilhaID: 1 }]));
    await comCache('trilhas', alunoApi.trilhas);

    simularFetch(() => semRede());
    await expect(comCache('trilhas', alunoApi.trilhas)).resolves.toEqual({ dados: [{ trilhaID: 1 }], doCache: true });

    // Outro aluno no mesmo aparelho não vê a cópia do primeiro.
    await entrarComo(2);
    await expect(comCache('trilhas', alunoApi.trilhas)).rejects.toMatchObject({ status: 0 });
  });

  it('logout apaga cache e fila do usuário', async () => {
    await entrarComo(3);
    simularFetch(() => json(200, { a: 1 }));
    await comCache('x', () => alunoApi.dashboard());
    await enfileirarConclusaoAula(10);
    await limparDadosDoUsuario(3);
    simularFetch(() => semRede());
    await expect(comCache('x', () => alunoApi.dashboard())).rejects.toMatchObject({ status: 0 });
    expect(await pendentes()).toEqual([]);
  });
});

describe('fila offline', () => {
  it('não duplica a mesma aula e envia quando a conexão volta', async () => {
    await entrarComo(4);
    await enfileirarConclusaoAula(7);
    await enfileirarConclusaoAula(7);
    await enfileirarConclusaoAula(8);
    expect(await aulasConcluidasPendentes()).toEqual([7, 8]);

    const chamadas = simularFetch(() => json(200, { aulaID: 7, jaConcluida: false, xpGanho: 10 }));
    expect(await sincronizar()).toBe(2);
    expect(chamadas.map((c) => c.url)).toEqual(['https://api.teste.ducks/api/educacional/aulas/7/concluir', 'https://api.teste.ducks/api/educacional/aulas/8/concluir']);
    expect(await pendentes()).toEqual([]);
  });

  it('409 ("já concluída") conta como sucesso e sai da fila', async () => {
    await entrarComo(5);
    await enfileirarConclusaoAula(9);
    simularFetch(() => json(409, { detail: 'Aula já concluída' }));
    expect(await sincronizar()).toBe(1);
    expect(await pendentes()).toEqual([]);
  });

  it('continua na fila se ainda estiver sem conexão', async () => {
    await entrarComo(6);
    await enfileirarConclusaoAula(11);
    simularFetch(() => semRede());
    expect(await sincronizar()).toBe(0);
    expect(await aulasConcluidasPendentes()).toEqual([11]);
  });

  it('respostas da mesma tentativa são juntadas (a última escolha vale)', async () => {
    await entrarComo(7);
    await enfileirarRespostas(50, { '1': 10, '2': 20 });
    await enfileirarRespostas(50, { '2': 21 });
    expect(await respostasPendentes(50)).toEqual({ '1': 10, '2': 21 });
    const chamadas = simularFetch(() => json(200, { provaUsuarioID: 50, respondidas: 2, totalQuestoes: 5 }));
    await sincronizar();
    expect(chamadas[0].metodo).toBe('PUT');
    expect(chamadas[0].corpo).toEqual({ respostas: [{ questaoID: 1, alternativaID: 10 }, { questaoID: 2, alternativaID: 21 }] });
  });
});
