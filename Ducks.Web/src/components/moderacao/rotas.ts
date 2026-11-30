import type { TipoConteudo } from '@/types/api';

/** Endereço da tela de revisão: /moderador/revisar/trilha/12 (a API aceita o tipo em minúsculas). */
export const rotaRevisao = (tipo: TipoConteudo | string, id: number) => `/moderador/revisar/${tipo.toLowerCase()}/${id}`;
