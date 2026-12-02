import { api } from './client';

export type PapelSolicitavel = 'Estudante' | 'Curador' | 'Moderador' | 'Administrador';

export interface SolicitacaoPapel {
  solicitacaoID: number;
  usuarioID: number;
  nomeUsuario: string;
  email: string;
  papelSolicitado: PapelSolicitavel;
  mensagem: string | null;
  status: 'PENDENTE' | 'APROVADA' | 'REJEITADA';
  criadoEm: string;
  decididoEm: string | null;
}

/** Arquivo novo: não altera endpoints.ts. */
export const solicitacoesPapelApi = {
  minhas: () => api.get<SolicitacaoPapel[]>('/api/conta/solicitacoes-papel'),
  solicitar: (papel: PapelSolicitavel, mensagem?: string) =>
    api.post<{ message: string }>('/api/conta/solicitacoes-papel', { papel, mensagem: mensagem?.trim() || undefined }),
  pendentes: () => api.get<SolicitacaoPapel[]>('/api/admin/solicitacoes-papel', { status: 'PENDENTE' }),
  aprovar: (id: number) => api.post<void>(`/api/admin/solicitacoes-papel/${id}/aprovar`),
  rejeitar: (id: number) => api.post<void>(`/api/admin/solicitacoes-papel/${id}/rejeitar`)
};
