import { api, requisitar } from './client';
import type * as T from '@/types/api';

/**
 * Funções tipadas para cada rota da Ducks.Api usada pelo site.
 * A lista completa, com papéis exigidos, está em docs/ENDPOINTS.md.
 */
const id = (valor: number | string) => encodeURIComponent(String(valor));
type Pag = { page?: number; pageSize?: number; ordenarPor?: string; ordem?: 'asc' | 'desc' };

/* ---------------- Autenticação (rotas públicas) ---------------- */
export const authApi = {
  login: (email: string, senha: string) =>
    requisitar<T.AuthResposta>('/api/auth/login', { metodo: 'POST', corpo: { email, senha }, autenticada: false }),
  registrar: (nomeUsuario: string, email: string, senha: string) =>
    requisitar<T.AuthResposta>('/api/auth/registrar', { metodo: 'POST', corpo: { nomeUsuario, email, senha }, autenticada: false }),
  logout: (csrf: string) =>
    requisitar<void>('/api/auth/logout', { metodo: 'POST', corpo: {}, autenticada: false, cabecalhos: { 'X-CSRF-Token': csrf } }),
  esqueciSenha: (email: string) =>
    requisitar<{ message?: string }>('/api/auth/esqueci-senha', { metodo: 'POST', corpo: { email }, autenticada: false }),
  redefinirSenha: (token: string, novaSenha: string) =>
    requisitar<{ message?: string }>('/api/auth/redefinir-senha', { metodo: 'POST', corpo: { token, novaSenha }, autenticada: false })
};

/* ---------------- Minha conta ---------------- */
export const contaApi = {
  obter: () => api.get<T.Conta>('/api/conta'),
  atualizarPerfil: (nomeUsuario: string) => api.put<{ nomeUsuario: string }>('/api/conta/perfil', { nomeUsuario }),
  trocarSenha: (senhaAtual: string, novaSenha: string) => api.put<void>('/api/conta/senha', { senhaAtual, novaSenha }),
  meusDados: () => api.get<unknown>('/api/conta/meus-dados'),
  conquistas: () => api.get<T.ConquistaAluno[]>('/api/conta/conquistas'),
  desativar: (senha: string) => api.post<void>('/api/conta/desativar', { senha })
};

/* ---------------- Aluno ---------------- */
export const alunoApi = {
  materias: () => api.get<T.Materia[]>('/api/educacional/materias'),
  trilhas: () => api.get<T.Trilha[]>('/api/educacional/trilhas'),
  trilha: (trilhaId: number) => api.get<T.TrilhaDetalhe>(`/api/educacional/trilhas/${id(trilhaId)}`),
  aula: (aulaId: number) => api.get<T.Aula>(`/api/educacional/aulas/${id(aulaId)}`),
  modulo: (moduloId: number) => api.get<T.ModuloDetalhe>(`/api/educacional/modulos/${id(moduloId)}`),
  matricular: (trilhaId: number) => api.post<T.ResultadoMatricula>(`/api/educacional/trilhas/${id(trilhaId)}/matricula`),
  cancelarMatricula: (trilhaId: number) => api.delete<void>(`/api/educacional/trilhas/${id(trilhaId)}/matricula`),
  matriculas: (filtro: Pag & { status?: string } = {}) => api.get<T.Paginado<T.Matricula>>('/api/educacional/matriculas', filtro),
  concluirAula: (aulaId: number) => api.post<T.ConclusaoAula>(`/api/educacional/aulas/${id(aulaId)}/concluir`),
  progresso: (trilhaId: number) => api.get<T.ProgressoTrilha>(`/api/educacional/trilhas/${id(trilhaId)}/progresso`),
  historico: (filtro: Pag & { tipo?: string; de?: string; ate?: string } = {}) =>
    api.get<T.Paginado<T.AtividadeHistorico>>('/api/educacional/historico', filtro),
  dashboard: () => api.get<T.DashboardEstudante>('/api/educacional/dashboard'),
  meuXp: () => api.get<T.XPUsuario>('/api/educacional/xp/meu'),
  simulados: (filtro: Pag & { trilhaID?: number; moduloID?: number; busca?: string } = {}) =>
    api.get<T.Paginado<T.SimuladoEstudante>>('/api/educacional/simulados', filtro),
  simulado: (provaId: number) => api.get<T.SimuladoEstudante>(`/api/educacional/simulados/${id(provaId)}`),
  iniciarTentativa: (provaId: number) => api.post<T.Tentativa>(`/api/educacional/simulados/${id(provaId)}/tentativas`),
  tentativas: (filtro: Pag & { provaID?: number; status?: string } = {}) =>
    api.get<T.Paginado<T.TentativaResumo>>('/api/educacional/tentativas', filtro),
  tentativa: (tentativaId: number) => api.get<T.Tentativa>(`/api/educacional/tentativas/${id(tentativaId)}`),
  responder: (tentativaId: number, respostas: { questaoID: number; alternativaID: number }[]) =>
    api.put<T.RespostaRegistrada>(`/api/educacional/tentativas/${id(tentativaId)}/respostas`, { respostas }),
  finalizar: (tentativaId: number) => api.post<T.Tentativa>(`/api/educacional/tentativas/${id(tentativaId)}/finalizar`),
  desafios: (filtro: Pag & { situacao?: string } = {}) => api.get<T.Paginado<T.DesafioEstudante>>('/api/educacional/desafios', filtro),
  participarDesafio: (desafioId: number) => api.post<T.ProgressoDesafio>(`/api/educacional/desafios/${id(desafioId)}/participar`),
  progressoDesafio: (desafioId: number) => api.get<T.ProgressoDesafio>(`/api/educacional/desafios/${id(desafioId)}/progresso`),
  concluirDesafio: (desafioId: number) => api.post<T.ConclusaoDesafio>(`/api/educacional/desafios/${id(desafioId)}/concluir`)
};

/* ---------------- Duck Bot ---------------- */
export const chatApi = {
  enviar: (mensagem: string, conversationId?: string | null, contexto?: { moduleId?: string; lessonId?: string }) =>
    api.post<T.RespostaChat>('/api/chat/messages', { message: mensagem, conversationId: conversationId || null, ...contexto }),
  mensagens: (conversationId: string, take = 50) =>
    api.get<T.MensagemChat[]>(`/api/chat/conversations/${id(conversationId)}/messages`, { take })
};

/* ---------------- Curadoria (Curador e Administrador) ---------------- */
export const curadoriaApi = {
  materias: () => api.get<T.Materia[]>('/api/admin/content/materias'),
  criarMateria: (dados: { nomeMateria: string; descricao?: string }) => api.post<T.Materia>('/api/admin/content/materias', dados),
  atualizarMateria: (materiaId: number, dados: { nomeMateria: string; descricao?: string }) =>
    api.put<T.Materia>(`/api/admin/content/materias/${id(materiaId)}`, dados),
  excluirMateria: (materiaId: number) => api.delete<void>(`/api/admin/content/materias/${id(materiaId)}`),

  trilhas: () => api.get<T.Trilha[]>('/api/admin/content/trilhas'),
  trilha: (trilhaId: number) => api.get<T.TrilhaDetalhe>(`/api/admin/content/trilhas/${id(trilhaId)}`),
  criarTrilha: (dados: { nomeTrilha: string; descricao: string; materiaID: number }) =>
    api.post<{ trilhaID: number }>('/api/admin/content/trilhas', dados),
  atualizarTrilha: (trilhaId: number, dados: { nomeTrilha: string; descricao: string; materiaID: number }) =>
    api.put<T.TrilhaDetalhe>(`/api/admin/content/trilhas/${id(trilhaId)}`, dados),
  excluirTrilha: (trilhaId: number) => api.delete<void>(`/api/admin/content/trilhas/${id(trilhaId)}`),

  criarModulo: (trilhaId: number, dados: { titulo: string; descricao?: string | null; indiceOrdem?: number | null }) =>
    api.post<T.Modulo>(`/api/admin/content/trilhas/${id(trilhaId)}/modulos`, dados),
  atualizarModulo: (moduloId: number, dados: { titulo: string; descricao?: string | null; indiceOrdem?: number | null }) =>
    api.put<T.Modulo>(`/api/admin/content/modulos/${id(moduloId)}`, dados),
  excluirModulo: (moduloId: number) => api.delete<void>(`/api/admin/content/modulos/${id(moduloId)}`),
  reordenarModulos: (trilhaId: number, ids: number[]) => api.put<void>(`/api/admin/content/trilhas/${id(trilhaId)}/modulos/ordem`, { ids }),

  criarAula: (moduloId: number, dados: { titulo: string; urlConteudo: string; conteudo?: string | null; indiceOrdem?: number | null }) =>
    api.post<T.Aula>(`/api/admin/content/modulos/${id(moduloId)}/aulas`, dados),
  atualizarAula: (aulaId: number, dados: { titulo: string; urlConteudo: string; conteudo?: string | null; indiceOrdem?: number | null }) =>
    api.put<T.Aula>(`/api/admin/content/aulas/${id(aulaId)}`, dados),
  excluirAula: (aulaId: number) => api.delete<void>(`/api/admin/content/aulas/${id(aulaId)}`),
  reordenarAulas: (moduloId: number, ids: number[]) => api.put<void>(`/api/admin/content/modulos/${id(moduloId)}/aulas/ordem`, { ids }),

  questoes: (filtro: Pag & { status?: string; dificuldade?: string; tipo?: string; tag?: string; assunto?: string; trilhaID?: number; busca?: string } = {}) =>
    api.get<T.Paginado<T.Questao>>('/api/admin/content/questoes', filtro),
  questao: (questaoId: number) => api.get<T.Questao>(`/api/admin/content/questoes/${id(questaoId)}`),
  criarQuestao: (dados: T.QuestaoRequest) => api.post<T.Questao>('/api/admin/content/questoes', dados),
  atualizarQuestao: (questaoId: number, dados: T.QuestaoRequest) => api.put<T.Questao>(`/api/admin/content/questoes/${id(questaoId)}`, dados),
  excluirQuestao: (questaoId: number) => api.delete<void>(`/api/admin/content/questoes/${id(questaoId)}`),

  simulados: (filtro: Pag & { status?: string; trilhaID?: number; busca?: string } = {}) =>
    api.get<T.Paginado<T.Simulado>>('/api/admin/content/simulados', filtro),
  simulado: (provaId: number) => api.get<T.Simulado>(`/api/admin/content/simulados/${id(provaId)}`),
  criarSimulado: (dados: T.SimuladoRequest) => api.post<T.Simulado>('/api/admin/content/simulados', dados),
  atualizarSimulado: (provaId: number, dados: T.SimuladoRequest) => api.put<T.Simulado>(`/api/admin/content/simulados/${id(provaId)}`, dados),
  excluirSimulado: (provaId: number) => api.delete<void>(`/api/admin/content/simulados/${id(provaId)}`),
  definirQuestoes: (provaId: number, questaoIds: number[]) =>
    api.put<T.Simulado>(`/api/admin/content/simulados/${id(provaId)}/questoes`, { questaoIds }),
  sortearQuestoes: (provaId: number, dados: { quantidade?: number | null; dificuldade?: string | null; assunto?: string | null; substituirAtuais: boolean }) =>
    api.post<T.Simulado>(`/api/admin/content/simulados/${id(provaId)}/questoes/sortear`, dados),

  /** tipo: trilha, modulo, aula, questao ou simulado */
  enviarParaRevisao: (tipo: 'trilhas' | 'modulos' | 'aulas' | 'questoes' | 'simulados', conteudoId: number) =>
    api.post<T.DecisaoRevisao>(`/api/admin/content/${tipo}/${id(conteudoId)}/enviar-revisao`)
};

/* ---------------- Moderação (Moderador e Administrador) ---------------- */
export const moderacaoApi = {
  pendentes: (filtro: Pag & { tipo?: string; busca?: string } = {}) => api.get<T.Paginado<T.ItemPendente>>('/api/moderacao/pendentes', filtro),
  historico: (filtro: Pag & { tipo?: string; conteudoId?: number; acao?: string } = {}) =>
    api.get<T.Paginado<T.Revisao>>('/api/moderacao/historico', filtro),
  item: (tipo: string, conteudoId: number) => api.get<T.ItemRevisao>(`/api/moderacao/${id(tipo)}/${id(conteudoId)}`),
  aprovar: (tipo: string, conteudoId: number, comentario?: string) =>
    api.post<T.DecisaoRevisao>(`/api/moderacao/${id(tipo)}/${id(conteudoId)}/aprovar`, { comentario: comentario || null }),
  rejeitar: (tipo: string, conteudoId: number, justificativa: string) =>
    api.post<T.DecisaoRevisao>(`/api/moderacao/${id(tipo)}/${id(conteudoId)}/rejeitar`, { justificativa }),
  remover: (tipo: string, conteudoId: number, justificativa: string) =>
    api.post<T.DecisaoRevisao>(`/api/moderacao/${id(tipo)}/${id(conteudoId)}/remover`, { justificativa })
};

/* ---------------- Administração (Administrador) ---------------- */
export const adminApi = {
  metricas: () => api.get<T.MetricasAdmin>('/api/admin/metrics/summary'),
  usuarios: (filtro: { search?: string; page?: number; pageSize?: number } = {}) => api.get<T.Paginado<T.UsuarioAdmin>>('/api/admin/users', filtro),
  criarUsuario: (dados: { nomeUsuario: string; email: string; senha: string; papelID: number }) =>
    api.post<{ usuarioID: number }>('/api/admin/users', dados),
  bloquear: (usuarioId: number, bloquear: boolean) => api.put<void>(`/api/admin/users/${id(usuarioId)}/block`, undefined, { block: bloquear }),
  papeis: () => api.get<T.PapelSistema[]>('/api/admin/roles'),
  atribuirPapel: (usuarioID: number, papelID: number) => api.post<void>('/api/admin/roles/assign', { usuarioID, papelID }),
  auditoria: () => api.get<T.LogAuditoria[]>('/api/admin/audit/logs'),
  configuracoes: () => api.get<T.Configuracao[]>('/api/admin/settings'),
  salvarConfiguracao: (chave: string, valor: string) => api.put<void>('/api/admin/settings', { chave, valor }),
  conquistas: () => api.get<T.ConquistaAdmin[]>('/api/admin/gamification/badges'),
  criarConquista: (dados: Omit<T.ConquistaAdmin, 'conquistaID' | 'totalConcedidas'>) => api.post<T.ConquistaAdmin>('/api/admin/gamification/badges', dados),
  atualizarConquista: (conquistaId: number, dados: Omit<T.ConquistaAdmin, 'conquistaID' | 'totalConcedidas'>) =>
    api.put<void>(`/api/admin/gamification/badges/${id(conquistaId)}`, dados),
  excluirConquista: (conquistaId: number) => api.delete<void>(`/api/admin/gamification/badges/${id(conquistaId)}`),
  desafios: () => api.get<T.DesafioAdmin[]>('/api/admin/gamification/challenges'),
  criarDesafio: (dados: Omit<T.DesafioAdmin, 'desafioID' | 'criadoEm'>) => api.post<T.DesafioAdmin>('/api/admin/gamification/challenges', dados),
  atualizarDesafio: (desafioId: number, dados: Omit<T.DesafioAdmin, 'desafioID' | 'criadoEm'>) =>
    api.put<void>(`/api/admin/gamification/challenges/${id(desafioId)}`, dados),
  excluirDesafio: (desafioId: number) => api.delete<void>(`/api/admin/gamification/challenges/${id(desafioId)}`),
  assistenteIA: (tarefaAdmin: string, contexto: string) => api.post<T.RespostaIA>('/api/admin/ai/automate', { tarefaAdmin, contexto }),
  xpUsuario: (usuarioId: number) => api.get<T.XPUsuario>(`/api/educacional/xp/${id(usuarioId)}`),
  adicionarXp: (usuarioID: number, quantidadeXP: number, motivo: string) => api.post<void>('/api/educacional/xp/adicionar', { usuarioID, quantidadeXP, motivo })
};
