import { API_URL, ESPERA_RETENTATIVA_MS, RETENTATIVAS, TEMPO_LIMITE_MS } from './config';
import { ApiError, erroDaResposta, mensagemPadrao } from './erros';
import { PapelNaoPermitidoError, sessaoEstado } from './sessaoEstado';
import type { AuthResposta } from './tipos';

/**
 * Cliente HTTP único do app: toda chamada à Ducks.Api passa por requisitar().
 * - Envia "X-Client-Platform: mobile" (a API então devolve o refresh token no JSON, sem cookies).
 * - Timeout de 15 s e até 2 novas tentativas (2 s de espera) em 500/502/503/504 e timeout:
 *   o banco serverless do Azure pode demorar a "acordar". Enquanto isso o app mostra
 *   "Acordando o servidor…".
 * - Em 401: renova o token uma vez (POST /api/auth/refresh), com trava para chamadas simultâneas,
 *   e repete a chamada. Se não renovar, faz logout local.
 * - Converte ProblemDetails, 403, 429, falta de rede e demora em ApiError com texto em português.
 */

type Metodo = 'GET' | 'POST' | 'PUT' | 'DELETE';
export type Consulta = Record<string, string | number | boolean | null | undefined>;

export interface OpcoesRequisicao {
  metodo?: Metodo;
  corpo?: unknown;
  consulta?: Consulta;
  /** false = rota pública (login, cadastro, esqueci a senha). */
  autenticada?: boolean;
  tempoLimiteMs?: number;
  /** false = não repete em erro de servidor (ex.: Duck Bot, que já demora). */
  repetir?: boolean;
}

/* ---------------- Avisos para a interface ---------------- */

type OuvinteAcordando = (acordando: boolean) => void;
const ouvintesAcordando = new Set<OuvinteAcordando>();
let tentativasEmEspera = 0;

/** A faixa "Acordando o servidor…" se inscreve aqui. */
export function aoAcordarServidor(f: OuvinteAcordando): () => void {
  ouvintesAcordando.add(f);
  return () => {
    ouvintesAcordando.delete(f);
  };
}

function marcarAcordando(delta: 1 | -1) {
  const antes = tentativasEmEspera > 0;
  tentativasEmEspera = Math.max(0, tentativasEmEspera + delta);
  const agora = tentativasEmEspera > 0;
  if (antes !== agora) ouvintesAcordando.forEach((f) => f(agora));
}

let aoExpirarSessao: (() => void) | null = null;
/** O provedor de sessão registra o que fazer quando a sessão não puder ser renovada. */
export function definirAoExpirarSessao(f: (() => void) | null) {
  aoExpirarSessao = f;
}

/* ---------------- Envio ---------------- */

export function montarUrl(caminho: string, consulta?: Consulta): string {
  const url = `${API_URL}${caminho}`;
  if (!consulta) return url;
  const partes: string[] = [];
  for (const [chave, valor] of Object.entries(consulta)) {
    if (valor === undefined || valor === null || valor === '') continue;
    partes.push(`${encodeURIComponent(chave)}=${encodeURIComponent(String(valor))}`);
  }
  return partes.length ? `${url}?${partes.join('&')}` : url;
}

const esperar = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

async function lerCorpo(resposta: Response): Promise<unknown> {
  const texto = await resposta.text();
  if (!texto) return null;
  try {
    return JSON.parse(texto);
  } catch {
    if (resposta.ok) throw new ApiError('Resposta inválida do servidor.', resposta.status);
    return texto.length < 300 ? texto : null;
  }
}

class TempoEsgotado extends Error {}

async function enviarUmaVez(caminho: string, opcoes: OpcoesRequisicao): Promise<Response> {
  const { metodo = 'GET', corpo, consulta, autenticada = true, tempoLimiteMs = TEMPO_LIMITE_MS } = opcoes;
  const headers: Record<string, string> = { Accept: 'application/json', 'X-Client-Platform': 'mobile' };
  if (corpo !== undefined) headers['Content-Type'] = 'application/json';
  if (autenticada && sessaoEstado.token) headers.Authorization = `Bearer ${sessaoEstado.token}`;

  const controle = new AbortController();
  let estourou = false;
  const limite = setTimeout(() => {
    estourou = true;
    controle.abort();
  }, tempoLimiteMs);
  try {
    return await fetch(montarUrl(caminho, consulta), {
      method: metodo,
      headers,
      body: corpo !== undefined ? JSON.stringify(corpo) : undefined,
      signal: controle.signal,
    });
  } catch {
    if (estourou) throw new TempoEsgotado();
    throw new ApiError(mensagemPadrao(0), 0);
  } finally {
    clearTimeout(limite);
  }
}

const STATUS_REPETIR = new Set([500, 502, 503, 504]);

/** Envia com as retentativas do banco serverless. */
async function enviar(caminho: string, opcoes: OpcoesRequisicao): Promise<Response> {
  const maximo = opcoes.repetir === false ? 0 : RETENTATIVAS;
  let emEspera = false;
  try {
    for (let tentativa = 0; ; tentativa++) {
      try {
        const resposta = await enviarUmaVez(caminho, opcoes);
        if (STATUS_REPETIR.has(resposta.status) && tentativa < maximo) {
          if (!emEspera) {
            emEspera = true;
            marcarAcordando(1);
          }
          await esperar(ESPERA_RETENTATIVA_MS);
          continue;
        }
        return resposta;
      } catch (erro) {
        if (erro instanceof TempoEsgotado) {
          if (tentativa < maximo) {
            if (!emEspera) {
              emEspera = true;
              marcarAcordando(1);
            }
            await esperar(ESPERA_RETENTATIVA_MS);
            continue;
          }
          throw new ApiError('O servidor demorou demais para responder. Tente de novo.', 0);
        }
        throw erro;
      }
    }
  } finally {
    if (emEspera) marcarAcordando(-1);
  }
}

/* ---------------- Renovação da sessão ---------------- */

let renovacaoEmAndamento: Promise<boolean> | null = null;

async function executarRenovacao(): Promise<boolean> {
  const refreshToken = await sessaoEstado.lerRefresh();
  if (!refreshToken) return false;
  try {
    const resposta = await enviar('/api/auth/refresh', { metodo: 'POST', corpo: { refreshToken }, autenticada: false });
    if (!resposta.ok) {
      // 429: limite de tentativas da API (10/min por IP). O refresh continua válido: não encerra a sessão.
      if (resposta.status === 429) throw new ApiError(mensagemPadrao(429), 429);
      // 401/400: refresh vencido, revogado (troca de senha) ou reutilizado. Sessão encerrada.
      if (resposta.status < 500) await sessaoEstado.limpar();
      return false;
    }
    await sessaoEstado.aplicar((await lerCorpo(resposta)) as AuthResposta);
    return true;
  } catch (erro) {
    if (erro instanceof ApiError && erro.semConexao) return false;
    if (erro instanceof ApiError && erro.status === 429) throw erro;
    await sessaoEstado.limpar();
    // Papel diferente de Estudante: quem chamou mostra "Esta área é só para alunos".
    if (erro instanceof PapelNaoPermitidoError) throw erro;
    return false;
  }
}

/**
 * A API troca o refresh token a cada uso e encerra a sessão se o mesmo token for usado duas vezes.
 * Por isso chamadas simultâneas compartilham uma única renovação.
 */
export function renovarSessao(): Promise<boolean> {
  if (renovacaoEmAndamento) return renovacaoEmAndamento;
  renovacaoEmAndamento = executarRenovacao().finally(() => {
    renovacaoEmAndamento = null;
  });
  return renovacaoEmAndamento;
}

/* ---------------- Requisição ---------------- */

export async function requisitar<T>(caminho: string, opcoes: OpcoesRequisicao = {}): Promise<T> {
  const autenticada = opcoes.autenticada !== false;
  if (autenticada && (sessaoEstado.expirando || !sessaoEstado.token)) {
    try {
      await renovarSessao();
    } catch (erro) {
      // Limite de tentativas (429) com o token atual ainda válido: segue com ele e renova na próxima.
      const aindaValido = !!sessaoEstado.token && sessaoEstado.expiraEm > Date.now();
      if (!(erro instanceof ApiError && erro.status === 429 && aindaValido)) throw erro;
    }
  }

  let resposta = await enviar(caminho, opcoes);
  if (resposta.status === 401 && autenticada) {
    // 401 acontece antes de a API executar a ação, então repetir é seguro.
    if (await renovarSessao()) resposta = await enviar(caminho, opcoes);
    if (resposta.status === 401) {
      await sessaoEstado.limpar();
      aoExpirarSessao?.();
      throw new ApiError(mensagemPadrao(401), 401);
    }
  }

  const corpo = await lerCorpo(resposta);
  if (!resposta.ok) throw erroDaResposta(resposta.status, corpo);
  return corpo as T;
}

export const api = {
  get: <T>(caminho: string, consulta?: Consulta) => requisitar<T>(caminho, { consulta }),
  post: <T>(caminho: string, corpo?: unknown) => requisitar<T>(caminho, { metodo: 'POST', corpo: corpo ?? {} }),
  put: <T>(caminho: string, corpo?: unknown) => requisitar<T>(caminho, { metodo: 'PUT', corpo: corpo ?? {} }),
  delete: <T>(caminho: string) => requisitar<T>(caminho, { metodo: 'DELETE' }),
};
