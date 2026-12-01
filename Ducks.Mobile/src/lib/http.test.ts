import * as SecureStore from 'expo-secure-store';
import { criarToken, json, respostaAuth, semRede, simularFetch } from '../testes/apoio';
import { ApiError } from './erros';
import { aoAcordarServidor, api, definirAoExpirarSessao } from './http';
import { CHAVE_REFRESH, sessaoEstado } from './sessaoEstado';

// Esperas curtas para o teste não demorar (os valores reais são 2 s e 15 s).
jest.mock('./config', () => ({ ...jest.requireActual('./config'), ESPERA_RETENTATIVA_MS: 1, TEMPO_LIMITE_MS: 80 }));

async function logar(papel = 'Estudante') {
  await sessaoEstado.aplicar(respostaAuth(papel));
}

beforeEach(async () => {
  await sessaoEstado.limpar();
  definirAoExpirarSessao(null);
});

describe('cliente HTTP (requisitar)', () => {
  it('envia X-Client-Platform: mobile e o Bearer token', async () => {
    await logar();
    const chamadas = simularFetch(() => json(200, { ok: true }));
    await api.get('/api/educacional/dashboard');
    expect(chamadas[0].url).toBe('https://api.teste.ducks/api/educacional/dashboard');
    expect(chamadas[0].cabecalhos['X-Client-Platform']).toBe('mobile');
    expect(chamadas[0].cabecalhos.Authorization).toMatch(/^Bearer /);
  });

  it('repete até 2 vezes em 503 (banco acordando) e avisa a interface', async () => {
    await logar();
    const avisos: boolean[] = [];
    const parar = aoAcordarServidor((v) => avisos.push(v));
    let n = 0;
    const chamadas = simularFetch(() => (++n < 3 ? json(503, {}) : json(200, { ok: 1 })));
    await expect(api.get('/api/educacional/trilhas')).resolves.toEqual({ ok: 1 });
    expect(chamadas).toHaveLength(3);
    expect(avisos).toEqual([true, false]);
    parar();
  });

  it('desiste depois de 3 tentativas com 500 e devolve erro com traceId', async () => {
    await logar();
    const chamadas = simularFetch(() => json(500, { detail: 'interno', traceId: 't-1' }));
    const erro = await api.get('/x').catch((e: unknown) => e);
    expect(chamadas).toHaveLength(3);
    expect(erro).toBeInstanceOf(ApiError);
    expect((erro as ApiError).traceId).toBe('t-1');
  });

  it('timeout também é repetido e vira erro amigável', async () => {
    await logar();
    simularFetch(
      (c) =>
        new Promise((_, rejeitar) => {
          // Simula o AbortController do timeout
          const sinal = (globalThis.fetch as jest.Mock).mock.calls.at(-1)?.[1]?.signal as AbortSignal;
          sinal.addEventListener('abort', () => rejeitar(new Error('aborted')));
          void c;
        })
    );
    const erro = (await api.get('/lento').catch((e: unknown) => e)) as ApiError;
    expect(erro.message).toMatch(/demorou/);
    expect((globalThis.fetch as jest.Mock).mock.calls).toHaveLength(3);
  });

  it('sem rede: ApiError com status 0 (sem repetir)', async () => {
    await logar();
    simularFetch(() => semRede());
    const erro = (await api.get('/x').catch((e: unknown) => e)) as ApiError;
    expect(erro.semConexao).toBe(true);
    expect((globalThis.fetch as jest.Mock).mock.calls).toHaveLength(1);
  });

  it('em 401 renova UMA vez para chamadas simultâneas e repete as chamadas', async () => {
    await logar();
    const tokenAntigo = sessaoEstado.token;
    let renovacoes = 0;
    const chamadas = simularFetch((c) => {
      if (c.url.endsWith('/api/auth/refresh')) {
        renovacoes++;
        expect(c.corpo).toEqual({ refreshToken: 'refresh-1' });
        return json(200, respostaAuth('Estudante', { refreshToken: 'refresh-2', token: criarToken('Estudante', 46, 1200) }));
      }
      return c.cabecalhos.Authorization === `Bearer ${tokenAntigo}` ? json(401) : json(200, { url: c.url });
    });
    const [a, b] = await Promise.all([api.get('/a'), api.get('/b')]);
    expect(renovacoes).toBe(1);
    expect(a).toEqual({ url: 'https://api.teste.ducks/a' });
    expect(b).toEqual({ url: 'https://api.teste.ducks/b' });
    expect(await SecureStore.getItemAsync(CHAVE_REFRESH)).toBe('refresh-2');
    expect(chamadas.filter((c) => !c.url.includes('refresh'))).toHaveLength(4);
  });

  it('refresh com 429 (limite da API): mantém a sessão e informa o limite', async () => {
    await logar();
    sessaoEstado.expiraEm = Date.now() + 10_000; // vencendo: renova antes da chamada
    const expirou = jest.fn();
    definirAoExpirarSessao(expirou);
    simularFetch((c) => (c.url.endsWith('/refresh') ? json(429) : json(200, { ok: true })));
    // Token atual ainda vale 10 s: a chamada segue com ele.
    expect(await api.get('/x')).toEqual({ ok: true });
    // Sem token em memória (app recém-aberto): a chamada falha com a mensagem de limite, sem sair da conta.
    sessaoEstado.token = null;
    const erro = (await api.get('/x').catch((e: unknown) => e)) as ApiError;
    expect(erro.status).toBe(429);
    expect(await SecureStore.getItemAsync(CHAVE_REFRESH)).toBe('refresh-1');
    expect(expirou).not.toHaveBeenCalled();
  });

  it('refresh recusado: faz logout local e avisa (sessão expirada)', async () => {
    await logar();
    const expirou = jest.fn();
    definirAoExpirarSessao(expirou);
    simularFetch((c) => (c.url.endsWith('/refresh') ? json(401) : json(401)));
    const erro = (await api.get('/x').catch((e: unknown) => e)) as ApiError;
    expect(erro.status).toBe(401);
    expect(expirou).toHaveBeenCalled();
    expect(sessaoEstado.token).toBeNull();
    expect(await SecureStore.getItemAsync(CHAVE_REFRESH)).toBeNull();
  });

  it('refresh que devolve token de outro papel encerra a sessão', async () => {
    await logar();
    sessaoEstado.expiraEm = Date.now() + 1000; // "expirando": renova antes de chamar
    simularFetch((c) => (c.url.endsWith('/refresh') ? json(200, respostaAuth('Administrador')) : json(200, {})));
    await expect(api.get('/x')).rejects.toThrow('Esta área é só para alunos');
    expect(sessaoEstado.token).toBeNull();
  });

  it('não aceita login de papel diferente de Estudante', async () => {
    await expect(sessaoEstado.aplicar(respostaAuth('Curador'))).rejects.toThrow('Esta área é só para alunos. Use o site para a equipe.');
    expect(await SecureStore.getItemAsync(CHAVE_REFRESH)).toBeNull();
  });
});
