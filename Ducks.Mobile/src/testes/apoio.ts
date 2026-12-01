/* Utilitários dos testes: respostas HTTP simuladas e tokens JWT de mentira (sem assinatura válida). */

export function base64Url(texto: string): string {
  const bytes = new TextEncoder().encode(texto);
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** JWT no formato da Ducks.Api (claim de role com a URI do .NET). */
export function criarToken(papeis: string | string[], usuarioId = 46, validadeSegundos = 900): string {
  const cabecalho = base64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const corpo = base64Url(
    JSON.stringify({
      sub: String(usuarioId),
      'http://schemas.microsoft.com/ws/2008/06/identity/claims/role': papeis,
      iat: Math.floor(Date.now() / 1000),
      nbf: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + validadeSegundos,
    })
  );
  return `${cabecalho}.${corpo}.assinatura`;
}

export function respostaAuth(papeis: string | string[] = 'Estudante', extra: Partial<Record<string, unknown>> = {}) {
  return {
    usuarioID: 46,
    nomeUsuario: 'Ana Teste',
    email: 'ana@teste.com',
    token: criarToken(papeis),
    expiracao: new Date(Date.now() + 900_000).toISOString(),
    refreshToken: 'refresh-1',
    refreshTokenExpiracao: new Date(Date.now() + 14 * 86_400_000).toISOString(),
    csrfToken: null,
    ...extra,
  };
}

export function json(status: number, corpo?: unknown): Response {
  const texto = corpo === undefined ? '' : JSON.stringify(corpo);
  return {
    ok: status >= 200 && status < 300,
    status,
    text: () => Promise.resolve(texto),
    json: () => Promise.resolve(corpo),
    headers: new Headers(),
  } as unknown as Response;
}

export type ChamadaFetch = { url: string; metodo: string; corpo: unknown; cabecalhos: Record<string, string> };

/** Substitui o fetch global por um roteador simples. Devolve a lista de chamadas feitas. */
export function simularFetch(rotear: (c: ChamadaFetch) => Response | Promise<Response>): ChamadaFetch[] {
  const chamadas: ChamadaFetch[] = [];
  globalThis.fetch = jest.fn(async (url: RequestInfo | URL, init?: RequestInit) => {
    const c: ChamadaFetch = {
      url: String(url),
      metodo: init?.method ?? 'GET',
      corpo: init?.body ? JSON.parse(String(init.body)) : undefined,
      cabecalhos: (init?.headers ?? {}) as Record<string, string>,
    };
    chamadas.push(c);
    return rotear(c);
  }) as typeof fetch;
  return chamadas;
}

export const semRede = () => Promise.reject(new TypeError('Network request failed'));
