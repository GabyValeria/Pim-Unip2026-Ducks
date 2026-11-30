import { config } from '@/lib/config';
import { ApiError, erroDaResposta, mensagemPadrao } from './erros';
import { sessao } from './sessao';
import type { AuthResposta } from '@/types/api';

/**
 * Cliente HTTP único do site: toda chamada à Ducks.Api passa por aqui.
 * - Envia o JWT no cabeçalho Authorization e "X-Client-Platform: web"
 *   (a API então guarda o refresh token em cookie HttpOnly em vez de devolvê-lo no JSON).
 * - Se a API responder 401, renova a sessão uma vez (POST /api/auth/refresh) e repete a chamada.
 * - Converte falhas de rede, demora, JSON inválido e ProblemDetails em ApiError com texto em português.
 */

type Metodo = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
type Consulta = Record<string, string | number | boolean | null | undefined>;

export interface OpcoesRequisicao {
  metodo?: Metodo;
  corpo?: unknown;
  consulta?: Consulta;
  /** false = rota pública (login, cadastro...). */
  autenticada?: boolean;
  sinal?: AbortSignal;
  /** Cabeçalhos extras (ex.: X-CSRF-Token). */
  cabecalhos?: Record<string, string>;
}

let aoExpirarSessao: (() => void) | null = null;
/** O AuthProvider registra aqui o que fazer quando a sessão não puder ser renovada. */
export function definirAoExpirarSessao(f: (() => void) | null) {
  aoExpirarSessao = f;
}

export function montarUrl(caminho: string, consulta?: Consulta): string {
  const url = `${config.apiUrl}${caminho}`;
  if (!consulta) return url;
  const params = new URLSearchParams();
  for (const [chave, valor] of Object.entries(consulta)) {
    if (valor === undefined || valor === null || valor === '') continue;
    params.set(chave, String(valor));
  }
  const texto = params.toString();
  return texto ? `${url}?${texto}` : url;
}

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

async function enviar(caminho: string, opcoes: OpcoesRequisicao): Promise<Response> {
  const { metodo = 'GET', corpo, consulta, autenticada = true, sinal, cabecalhos } = opcoes;
  const headers: Record<string, string> = { Accept: 'application/json', 'X-Client-Platform': 'web', ...cabecalhos };
  if (corpo !== undefined) headers['Content-Type'] = 'application/json';
  if (autenticada && sessao.token) headers.Authorization = `Bearer ${sessao.token}`;

  const controle = new AbortController();
  const limite = setTimeout(() => controle.abort(), config.tempoLimiteRequisicao);
  const cancelarExterno = () => controle.abort();
  sinal?.addEventListener('abort', cancelarExterno);
  try {
    return await fetch(montarUrl(caminho, consulta), {
      method: metodo,
      headers,
      body: corpo !== undefined ? JSON.stringify(corpo) : undefined,
      credentials: 'include',
      signal: controle.signal,
      cache: 'no-store'
    });
  } catch (erro) {
    if (sinal?.aborted) throw erro;
    const demorou = erro instanceof DOMException && erro.name === 'AbortError';
    throw new ApiError(demorou ? 'A API demorou demais para responder. Tente novamente.' : mensagemPadrao(0), 0);
  } finally {
    clearTimeout(limite);
    sinal?.removeEventListener('abort', cancelarExterno);
  }
}

/* ------------------------- Renovação da sessão ------------------------- */

let renovacaoEmAndamento: Promise<boolean> | null = null;

async function obterCsrf(): Promise<string | null> {
  if (sessao.csrf) return sessao.csrf;
  const resposta = await enviar('/api/auth/csrf', { autenticada: false });
  if (!resposta.ok) return null;
  const corpo = (await lerCorpo(resposta)) as { csrfToken?: string } | null;
  sessao.definirCsrf(corpo?.csrfToken);
  return sessao.csrf;
}

async function executarRenovacao(): Promise<boolean> {
  try {
    const csrf = await obterCsrf();
    if (!csrf) return false;
    const resposta = await enviar('/api/auth/refresh', { metodo: 'POST', corpo: {}, autenticada: false, cabecalhos: { 'X-CSRF-Token': csrf } });
    if (!resposta.ok) return false;
    sessao.aplicar((await lerCorpo(resposta)) as AuthResposta);
    return true;
  } catch {
    return false;
  }
}

/**
 * Renova o token usando o cookie HttpOnly. A API troca o refresh token a cada uso e
 * encerra a sessão se o mesmo token for usado duas vezes; por isso:
 * - dentro da aba, chamadas simultâneas compartilham uma única renovação;
 * - entre abas, o Web Locks API garante uma renovação por vez.
 */
export function renovarSessao(): Promise<boolean> {
  if (renovacaoEmAndamento) return renovacaoEmAndamento;
  const tokenAntes = sessao.token;
  const tarefa = async () => {
    // Outra aba pode ter renovado enquanto esta esperava: o cookie já é o novo, então renovar é seguro.
    if (sessao.token && sessao.token !== tokenAntes && !sessao.expirando) return true;
    return executarRenovacao();
  };
  const locks = typeof navigator !== 'undefined' ? navigator.locks : undefined;
  const promessa: Promise<boolean> = (locks ? (locks.request('ducks-renovar-sessao', tarefa) as unknown as Promise<boolean>) : tarefa()).finally(() => {
    renovacaoEmAndamento = null;
  });
  renovacaoEmAndamento = promessa;
  return promessa;
}

/* ------------------------- Requisição ------------------------- */

export async function requisitar<T>(caminho: string, opcoes: OpcoesRequisicao = {}): Promise<T> {
  const autenticada = opcoes.autenticada !== false;
  if (autenticada && sessao.expirando) await renovarSessao();

  let resposta = await enviar(caminho, opcoes);
  if (resposta.status === 401 && autenticada) {
    // 401 acontece antes de a API executar a ação, então repetir é seguro.
    if (await renovarSessao()) resposta = await enviar(caminho, opcoes);
    if (resposta.status === 401) {
      sessao.limpar();
      aoExpirarSessao?.();
      throw new ApiError(mensagemPadrao(401), 401);
    }
  }

  const corpo = await lerCorpo(resposta);
  if (!resposta.ok) throw erroDaResposta(resposta.status, corpo);
  return corpo as T;
}

export const api = {
  get: <T>(caminho: string, consulta?: Consulta, sinal?: AbortSignal) => requisitar<T>(caminho, { consulta, sinal }),
  post: <T>(caminho: string, corpo?: unknown) => requisitar<T>(caminho, { metodo: 'POST', corpo: corpo ?? {} }),
  put: <T>(caminho: string, corpo?: unknown, consulta?: Consulta) => requisitar<T>(caminho, { metodo: 'PUT', corpo: corpo ?? {}, consulta }),
  delete: <T>(caminho: string) => requisitar<T>(caminho, { metodo: 'DELETE' })
};
