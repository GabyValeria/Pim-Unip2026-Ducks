/** Formatação de datas e números no padrão brasileiro. */
const fusoBrasilia = 'America/Sao_Paulo';

/** A API grava datas em UTC; algumas vêm sem o "Z" no final. */
function paraData(valor: string | Date | null | undefined): Date | null {
  if (!valor) return null;
  if (valor instanceof Date) return valor;
  const texto = /[zZ]|[+-]\d\d:?\d\d$/.test(valor) ? valor : `${valor}Z`;
  const data = new Date(texto);
  return Number.isNaN(data.getTime()) ? null : data;
}

export function data(valor: string | Date | null | undefined): string {
  const d = paraData(valor);
  return d ? d.toLocaleDateString('pt-BR', { timeZone: fusoBrasilia }) : '—';
}

export function dataHora(valor: string | Date | null | undefined): string {
  const d = paraData(valor);
  return d ? d.toLocaleString('pt-BR', { timeZone: fusoBrasilia, dateStyle: 'short', timeStyle: 'short' }) : '—';
}

export function numero(valor: number | null | undefined, casas = 0): string {
  if (valor === null || valor === undefined || Number.isNaN(valor)) return '—';
  return Number(valor).toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });
}

export function percentual(valor: number | null | undefined): string {
  if (valor === null || valor === undefined) return '—';
  return `${numero(valor, Number.isInteger(Number(valor)) ? 0 : 1)}%`;
}

export function duracao(segundos: number): string {
  const s = Math.max(0, Math.floor(segundos));
  const m = Math.floor(s / 60);
  const h = Math.floor(m / 60);
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m % 60)}:${pad(s % 60)}` : `${pad(m)}:${pad(s % 60)}`;
}

/** Valor de <input type="datetime-local"> (horário local) para ISO UTC, e o contrário. */
export function localParaIso(valor: string): string | null {
  if (!valor) return null;
  const d = new Date(valor);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export function isoParaLocal(valor: string | null | undefined): string {
  const d = paraData(valor ?? null);
  if (!d) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Busca sem diferenciar acentos e maiúsculas. */
export function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

export function iniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  if (!partes.length) return '?';
  return (partes[0][0] + (partes.length > 1 ? partes[partes.length - 1][0] : '')).toUpperCase();
}

/** Só aceita links http(s) (evita javascript: e outros esquemas em links de aulas). */
export function urlSegura(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.toString() : null;
  } catch {
    return null;
  }
}
