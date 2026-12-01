/** Formatação de datas e números no padrão brasileiro (mesma lógica do site). */
const fusoBrasilia = 'America/Sao_Paulo';

/** A API grava datas em UTC; algumas vêm sem o "Z" no final. */
export function paraData(valor: string | Date | null | undefined): Date | null {
  if (!valor) return null;
  if (valor instanceof Date) return valor;
  const texto = /[zZ]|[+-]\d\d:?\d\d$/.test(valor) ? valor : `${valor}Z`;
  const d = new Date(texto);
  return Number.isNaN(d.getTime()) ? null : d;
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

/** 125 -> "02:05"; 3725 -> "1:02:05". */
export function duracao(segundos: number): string {
  const s = Math.max(0, Math.floor(segundos));
  const m = Math.floor(s / 60);
  const h = Math.floor(m / 60);
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m % 60)}:${pad(s % 60)}` : `${pad(m)}:${pad(s % 60)}`;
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
  const v = url.trim();
  return /^https?:\/\/[^\s]+$/i.test(v) ? v : null;
}

/** ID do vídeo do YouTube (youtube.com/watch?v=, youtu.be/, /embed/, /shorts/). */
export function idYoutube(url: string | null | undefined): string | null {
  const v = urlSegura(url);
  if (!v) return null;
  const m = v.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/i);
  return m ? m[1] : null;
}

export function plural(n: number, singular: string, pluralTexto: string): string {
  return `${numero(n)} ${n === 1 ? singular : pluralTexto}`;
}
