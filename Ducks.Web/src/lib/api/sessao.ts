import type { AuthResposta, Papel } from '@/types/api';

/**
 * Estado da sessão em memória.
 * - O token de acesso (JWT, 15 min) fica SÓ na memória da aba: não vai para localStorage/sessionStorage,
 *   então um script injetado não o encontra guardado no navegador.
 * - O refresh token fica num cookie HttpOnly criado pela API (o JavaScript não consegue lê-lo).
 * - O token anti-CSRF é devolvido pela API no login e em GET /api/auth/csrf; ele é enviado no
 *   cabeçalho X-CSRF-Token para renovar ou encerrar a sessão.
 */

export interface UsuarioSessao {
  id: number;
  nome: string;
  email: string;
  papeis: Papel[];
}

interface EstadoSessao {
  token: string | null;
  expiraEm: number;
  csrf: string | null;
  usuario: UsuarioSessao | null;
}

const estado: EstadoSessao = { token: null, expiraEm: 0, csrf: null, usuario: null };
const ouvintes = new Set<(usuario: UsuarioSessao | null) => void>();

const CLAIMS = {
  id: ['nameid', 'sub', 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier'],
  nome: ['unique_name', 'name', 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'],
  email: ['email', 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress'],
  papel: ['role', 'roles', 'http://schemas.microsoft.com/ws/2008/06/identity/claims/role']
};

const PAPEIS_VALIDOS: Papel[] = ['Administrador', 'Curador', 'Moderador', 'Estudante'];

/** Lê o conteúdo (payload) do JWT. Não valida a assinatura: quem valida é a API, em toda requisição. */
export function lerPayload(token: string): Record<string, unknown> | null {
  try {
    const parte = token.split('.')[1];
    if (!parte) return null;
    const base64 = parte.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(parte.length / 4) * 4, '=');
    const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }
}

function claim(payload: Record<string, unknown>, chaves: string[]): unknown {
  for (const chave of chaves) if (payload[chave] !== undefined) return payload[chave];
  return undefined;
}

/** Papéis do token. "Aluno" (nome antigo) é tratado como "Estudante", igual à API. */
export function papeisDoToken(payload: Record<string, unknown>): Papel[] {
  const bruto = claim(payload, CLAIMS.papel);
  const lista = (Array.isArray(bruto) ? bruto : bruto ? [bruto] : []).map((p) => (String(p) === 'Aluno' ? 'Estudante' : String(p)));
  return PAPEIS_VALIDOS.filter((p) => lista.includes(p));
}

export function usuarioDoToken(token: string, resposta?: Partial<AuthResposta>): UsuarioSessao | null {
  const payload = lerPayload(token);
  if (!payload) return null;
  const id = Number(claim(payload, CLAIMS.id) ?? resposta?.usuarioID);
  if (!Number.isFinite(id)) return null;
  return {
    id,
    nome: String(resposta?.nomeUsuario || claim(payload, CLAIMS.nome) || ''),
    email: String(resposta?.email || claim(payload, CLAIMS.email) || ''),
    papeis: papeisDoToken(payload)
  };
}

export const sessao = {
  get token() {
    return estado.token;
  },
  get csrf() {
    return estado.csrf;
  },
  get usuario() {
    return estado.usuario;
  },
  /** true quando o token acaba em menos de 30 s (vale renovar antes de usar). */
  get expirando() {
    return !estado.token || Date.now() > estado.expiraEm - 30_000;
  },
  definirCsrf(valor: string | null | undefined) {
    if (valor) estado.csrf = valor;
  },
  /** Guarda a sessão vinda de login, cadastro ou renovação. */
  aplicar(resposta: AuthResposta): UsuarioSessao {
    const usuario = usuarioDoToken(resposta.token, resposta);
    if (!usuario) throw new Error('A API devolveu um token inválido.');
    const payload = lerPayload(resposta.token);
    const exp = typeof payload?.exp === 'number' ? payload.exp * 1000 : Date.parse(resposta.expiracao);
    estado.token = resposta.token;
    estado.expiraEm = Number.isFinite(exp) ? exp : Date.now() + 15 * 60_000;
    if (resposta.csrfToken) estado.csrf = resposta.csrfToken;
    estado.usuario = usuario;
    ouvintes.forEach((f) => f(usuario));
    return usuario;
  },
  atualizarNome(nome: string) {
    if (!estado.usuario) return;
    estado.usuario = { ...estado.usuario, nome };
    ouvintes.forEach((f) => f(estado.usuario));
  },
  limpar() {
    estado.token = null;
    estado.expiraEm = 0;
    estado.usuario = null;
    ouvintes.forEach((f) => f(null));
  },
  ouvir(f: (usuario: UsuarioSessao | null) => void) {
    ouvintes.add(f);
    return () => ouvintes.delete(f);
  }
};
