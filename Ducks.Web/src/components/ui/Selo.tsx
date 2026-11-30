import type { StatusConteudo, TipoConteudo } from '@/types/api';

const STATUS: Record<StatusConteudo, { texto: string; classe: string; icone: string }> = {
  RASCUNHO: { texto: 'Rascunho', classe: 'selo-rascunho', icone: 'ri-draft-line' },
  PENDENTE: { texto: 'Em revisão', classe: 'selo-pendente', icone: 'ri-time-line' },
  APROVADO: { texto: 'Publicado', classe: 'selo-aprovado', icone: 'ri-check-line' },
  REJEITADO: { texto: 'Correção pedida', classe: 'selo-rejeitado', icone: 'ri-close-line' },
  REMOVIDO: { texto: 'Removido', classe: 'selo-removido', icone: 'ri-delete-bin-line' }
};

/** Status do conteúdo com ícone e texto (a cor não é a única informação). */
export function SeloStatus({ status }: { status: StatusConteudo | string }) {
  const s = STATUS[status as StatusConteudo] ?? { texto: status, classe: 'selo-info', icone: 'ri-information-line' };
  return (
    <span className={`selo ${s.classe}`}>
      <i className={s.icone} aria-hidden="true" /> {s.texto}
    </span>
  );
}

export function Selo({ texto, tipo = 'info', icone }: { texto: string; tipo?: 'info' | 'aprovado' | 'pendente' | 'rejeitado' | 'rascunho'; icone?: string }) {
  return (
    <span className={`selo selo-${tipo}`}>
      {icone && <i className={icone} aria-hidden="true" />} {texto}
    </span>
  );
}

export const NOME_TIPO: Record<TipoConteudo, string> = {
  TRILHA: 'Trilha',
  MODULO: 'Módulo',
  AULA: 'Aula',
  QUESTAO: 'Questão',
  SIMULADO: 'Simulado'
};

export const NOME_ACAO: Record<string, string> = {
  ENVIADO_REVISAO: 'Enviado para revisão',
  APROVADO: 'Aprovado',
  REJEITADO: 'Correção pedida',
  REMOVIDO: 'Removido'
};

export const NOME_DIFICULDADE: Record<string, string> = { FACIL: 'Fácil', MEDIO: 'Médio', DIFICIL: 'Difícil' };
