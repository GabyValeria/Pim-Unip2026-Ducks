/**
 * Preferências de cookies (LGPD).
 * Guardadas no próprio navegador (localStorage), com a data e a versão da política aceita.
 * Se a política mudar (VERSAO_POLITICA), o banner volta a aparecer.
 */
export const VERSAO_POLITICA = '2026-11-27';
const CHAVE = 'ducks.consentimento';

export interface Consentimento {
  versao: string;
  /** Sempre true: sem eles o login não funciona (ver /cookies). */
  essenciais: true;
  analiticos: boolean;
  /** Data e hora (ISO) da escolha, para registro. */
  registradoEm: string;
}

export function lerConsentimento(): Consentimento | null {
  try {
    const bruto = window.localStorage.getItem(CHAVE);
    if (!bruto) return null;
    const dados = JSON.parse(bruto) as Partial<Consentimento>;
    if (dados.versao !== VERSAO_POLITICA || typeof dados.analiticos !== 'boolean') return null;
    return { versao: VERSAO_POLITICA, essenciais: true, analiticos: dados.analiticos, registradoEm: String(dados.registradoEm || '') };
  } catch {
    return null;
  }
}

export function salvarConsentimento(analiticos: boolean): Consentimento {
  const consentimento: Consentimento = { versao: VERSAO_POLITICA, essenciais: true, analiticos, registradoEm: new Date().toISOString() };
  try {
    window.localStorage.setItem(CHAVE, JSON.stringify(consentimento));
  } catch {
    // Navegação privada pode bloquear o armazenamento: a escolha vale só nesta visita.
  }
  return consentimento;
}

export function apagarConsentimento() {
  try {
    window.localStorage.removeItem(CHAVE);
  } catch {
    /* sem armazenamento */
  }
}
