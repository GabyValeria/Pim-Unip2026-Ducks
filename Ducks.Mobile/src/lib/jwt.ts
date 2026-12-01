/**
 * Leitura (sem validação de assinatura) do JWT emitido pela Ducks.Api.
 * A assinatura é conferida pela API em toda requisição; aqui só lemos o papel e a validade
 * para decidir o que mostrar. O token nunca é registrado em log.
 */

const URI_ROLE = 'http://schemas.microsoft.com/ws/2008/06/identity/claims/role';
const ALFABETO = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

/** Decodificador base64url próprio (não depende de atob/Buffer, que variam entre motores JS). */
function base64UrlParaTexto(entrada: string): string {
  const b64 = entrada.replace(/-/g, '+').replace(/_/g, '/');
  const bytes: number[] = [];
  let buffer = 0;
  let bits = 0;
  for (const c of b64) {
    if (c === '=') break;
    const valor = ALFABETO.indexOf(c);
    if (valor < 0) continue;
    buffer = (buffer << 6) | valor;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      bytes.push((buffer >> bits) & 0xff);
    }
  }
  // UTF-8 -> string
  let texto = '';
  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i];
    if (b < 0x80) texto += String.fromCharCode(b);
    else if (b >= 0xc0 && b < 0xe0) texto += String.fromCharCode(((b & 0x1f) << 6) | (bytes[++i] & 0x3f));
    else if (b >= 0xe0 && b < 0xf0) texto += String.fromCharCode(((b & 0x0f) << 12) | ((bytes[++i] & 0x3f) << 6) | (bytes[++i] & 0x3f));
    else {
      const cp = ((b & 0x07) << 18) | ((bytes[++i] & 0x3f) << 12) | ((bytes[++i] & 0x3f) << 6) | (bytes[++i] & 0x3f);
      texto += String.fromCodePoint(cp);
    }
  }
  return texto;
}

export type ClaimsJwt = Record<string, unknown>;

export function lerClaims(token: string): ClaimsJwt | null {
  const partes = token.split('.');
  if (partes.length !== 3) return null;
  try {
    const dados: unknown = JSON.parse(base64UrlParaTexto(partes[1]));
    return dados && typeof dados === 'object' ? (dados as ClaimsJwt) : null;
  } catch {
    return null;
  }
}

/** Papéis do token: claim "role" ou a URI de role do .NET, em string ou array. */
export function papeisDoToken(token: string): string[] {
  const claims = lerClaims(token);
  if (!claims) return [];
  const papeis = new Set<string>();
  for (const chave of ['role', 'roles', URI_ROLE]) {
    const valor = claims[chave];
    if (typeof valor === 'string') papeis.add(valor);
    else if (Array.isArray(valor)) valor.forEach((v) => typeof v === 'string' && papeis.add(v));
  }
  return [...papeis];
}

/**
 * O app é só do Estudante: aceita o token apenas se ele tiver o papel "Estudante"
 * (o banco antigo chamava de "Aluno"; a API já converte, mas aceitamos os dois).
 * Qualquer outro papel junto (Admin, Curador, Moderador) também é recusado:
 * contas da equipe usam o site.
 */
export function ehSomenteEstudante(token: string): boolean {
  const papeis = papeisDoToken(token);
  if (!papeis.length) return false;
  return papeis.every((p) => p === 'Estudante' || p === 'Aluno');
}

/** Momento (ms) em que o token vence, ou 0 se não der para ler. */
export function expiracaoDoToken(token: string): number {
  const exp = lerClaims(token)?.exp;
  return typeof exp === 'number' ? exp * 1000 : 0;
}

/**
 * Validade do token em ms (exp − iat/nbf), sem depender do relógio do aparelho.
 * Celular com hora errada não fica renovando a cada chamada: o prazo é contado a partir de agora.
 */
export function validadeDoToken(token: string): number {
  const c = lerClaims(token);
  const inicio = typeof c?.iat === 'number' ? c.iat : typeof c?.nbf === 'number' ? c.nbf : null;
  return typeof c?.exp === 'number' && inicio != null && c.exp > inicio ? (c.exp - inicio) * 1000 : 0;
}
