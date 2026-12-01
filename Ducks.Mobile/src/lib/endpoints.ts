import { TEMPO_LIMITE_IA_MS } from './config';
import { api, requisitar } from './http';
import type * as T from './tipos';
import { ApiError } from './erros';

/**
 * Funções tipadas para cada rota da Ducks.Api usada pelo app do Estudante.
 * Mesmas rotas de Ducks.Web/src/lib/api/endpoints.ts (authApi, contaApi, alunoApi, chatApi),
 * conferidas no Swagger do Azure. Rotas antigas (minhas-trilhas, provas/iniciar, ia/perguntar...) não existem mais.
 */
const id = (valor: number | string) => encodeURIComponent(String(valor));
type Pag = { page?: number; pageSize?: number; ordenarPor?: string; ordem?: 'asc' | 'desc' };

/* ---------------- Autenticação (rotas públicas) ---------------- */
export const authApi = {
  login: (email: string, senha: string) =>
    requisitar<T.AuthResposta>('/api/auth/login', { metodo: 'POST', corpo: { email, senha }, autenticada: false }),
  registrar: (nomeUsuario: string, email: string, senha: string) =>
    requisitar<T.AuthResposta>('/api/auth/registrar', { metodo: 'POST', corpo: { nomeUsuario, email, senha }, autenticada: false }),
  /** No mobile o refresh token vai no corpo (sem cookie/CSRF, que são só do site). */
  logout: (refreshToken: string) =>
    requisitar<void>('/api/auth/logout', { metodo: 'POST', corpo: { refreshToken }, autenticada: false, repetir: false }),
  esqueciSenha: (email: string) =>
    requisitar<{ mensagem?: string }>('/api/auth/esqueci-senha', { metodo: 'POST', corpo: { email }, autenticada: false }),
  redefinirSenha: (token: string, novaSenha: string) =>
    requisitar<void>('/api/auth/redefinir-senha', { metodo: 'POST', corpo: { token, novaSenha }, autenticada: false }),
};

/* ---------------- Minha conta ---------------- */
export const contaApi = {
  obter: () => api.get<T.Conta>('/api/conta'),
  atualizarPerfil: (nomeUsuario: string) => api.put<{ nomeUsuario: string }>('/api/conta/perfil', { nomeUsuario }),
  trocarSenha: (senhaAtual: string, novaSenha: string) => api.put<void>('/api/conta/senha', { senhaAtual, novaSenha }),
  meusDados: () => api.get<unknown>('/api/conta/meus-dados'),
  conquistas: () => api.get<T.ConquistaAluno[]>('/api/conta/conquistas'),
  desativar: (senha: string) => api.post<void>('/api/conta/desativar', { senha }),
};

/* ---------------- Estudante ---------------- */
export const rotas = {
  materias: '/api/educacional/materias',
  trilhas: '/api/educacional/trilhas',
  trilha: (trilhaId: number) => `/api/educacional/trilhas/${id(trilhaId)}`,
  aula: (aulaId: number) => `/api/educacional/aulas/${id(aulaId)}`,
  matriculas: '/api/educacional/matriculas',
  progresso: (trilhaId: number) => `/api/educacional/trilhas/${id(trilhaId)}/progresso`,
  dashboard: '/api/educacional/dashboard',
  historico: '/api/educacional/historico',
  simulados: '/api/educacional/simulados',
  simulado: (provaId: number) => `/api/educacional/simulados/${id(provaId)}`,
  tentativas: '/api/educacional/tentativas',
  tentativa: (tentativaId: number) => `/api/educacional/tentativas/${id(tentativaId)}`,
  desafios: '/api/educacional/desafios',
  conta: '/api/conta',
  conquistas: '/api/conta/conquistas',
};

export const alunoApi = {
  materias: () => api.get<T.Materia[]>(rotas.materias),
  trilhas: () => api.get<T.Trilha[]>(rotas.trilhas),
  trilha: (trilhaId: number) => api.get<T.TrilhaDetalhe>(rotas.trilha(trilhaId)),
  aula: (aulaId: number) => api.get<T.Aula>(rotas.aula(aulaId)),
  modulo: (moduloId: number) => api.get<T.ModuloDetalhe>(`/api/educacional/modulos/${id(moduloId)}`),
  matricular: (trilhaId: number) => api.post<T.Matricula>(`/api/educacional/trilhas/${id(trilhaId)}/matricula`),
  cancelarMatricula: (trilhaId: number) => api.delete<void>(`/api/educacional/trilhas/${id(trilhaId)}/matricula`),
  matriculas: (filtro: Pag & { status?: string } = {}) => api.get<T.Paginado<T.Matricula>>(rotas.matriculas, filtro),
  concluirAula: (aulaId: number) => api.post<T.ConclusaoAula>(`/api/educacional/aulas/${id(aulaId)}/concluir`),
  progresso: (trilhaId: number) => api.get<T.ProgressoTrilha>(rotas.progresso(trilhaId)),
  historico: (filtro: Pag & { tipo?: string } = {}) => api.get<T.Paginado<T.AtividadeHistorico>>(rotas.historico, filtro),
  dashboard: () => api.get<T.DashboardEstudante>(rotas.dashboard),
  /** 404 = o aluno ainda não ganhou XP (a API só cria o registro no primeiro ganho): vale 0. */
  meuXp: () =>
    api.get<T.XPUsuario>('/api/educacional/xp/meu').catch((e: unknown) => {
      if (e instanceof ApiError && e.status === 404) return { usuarioID: 0, totalXP: 0, nivelAtualID: 0, atualizadoEm: '' } satisfies T.XPUsuario;
      throw e;
    }),
  simulados: (filtro: Pag & { trilhaID?: number; moduloID?: number; busca?: string } = {}) =>
    api.get<T.Paginado<T.SimuladoEstudante>>(rotas.simulados, filtro),
  simulado: (provaId: number) => api.get<T.SimuladoEstudante>(rotas.simulado(provaId)),
  /** 201 cria; 200 devolve a tentativa em andamento. O corpo é a Tentativa nos dois casos. */
  iniciarTentativa: (provaId: number) => api.post<T.Tentativa>(`/api/educacional/simulados/${id(provaId)}/tentativas`),
  tentativas: (filtro: Pag & { provaID?: number; status?: string } = {}) => api.get<T.Paginado<T.TentativaResumo>>(rotas.tentativas, filtro),
  tentativa: (tentativaId: number) => api.get<T.Tentativa>(rotas.tentativa(tentativaId)),
  responder: (tentativaId: number, respostas: { questaoID: number; alternativaID: number }[]) =>
    api.put<T.RespostaRegistrada>(`/api/educacional/tentativas/${id(tentativaId)}/respostas`, { respostas }),
  finalizar: (tentativaId: number) => api.post<T.Tentativa>(`/api/educacional/tentativas/${id(tentativaId)}/finalizar`),
  desafios: (filtro: Pag & { situacao?: string } = {}) => api.get<T.Paginado<T.DesafioEstudante>>(rotas.desafios, filtro),
  participarDesafio: (desafioId: number) => api.post<T.ProgressoDesafio>(`/api/educacional/desafios/${id(desafioId)}/participar`),
  progressoDesafio: (desafioId: number) => api.get<T.ProgressoDesafio>(`/api/educacional/desafios/${id(desafioId)}/progresso`),
  concluirDesafio: (desafioId: number) => api.post<T.ConclusaoDesafio>(`/api/educacional/desafios/${id(desafioId)}/concluir`),
};

/* ---------------- Duck Bot ---------------- */
export const chatApi = {
  enviar: (mensagem: string, conversationId?: string | null, contexto?: { moduleId?: string; lessonId?: string }) =>
    requisitar<T.RespostaChat>('/api/chat/messages', {
      metodo: 'POST',
      corpo: { message: mensagem, conversationId: conversationId || null, ...contexto },
      tempoLimiteMs: TEMPO_LIMITE_IA_MS,
      repetir: false,
    }),
  mensagens: (conversationId: string, take = 50) =>
    api.get<T.MensagemChat[]>(`/api/chat/conversations/${id(conversationId)}/messages`, { take }),
};
