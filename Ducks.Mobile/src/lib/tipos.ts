/**
 * Contratos da Ducks.Api usados pelo app do Estudante.
 * Copiados de Ducks.Web/src/types/api.ts (mesmos nomes e campos, JSON em camelCase)
 * e conferidos contra o Swagger publicado no Azure em 30/11/2026. Não inventar campos aqui.
 */

export type Papel = 'Administrador' | 'Curador' | 'Moderador' | 'Estudante';
export type StatusConteudo = 'RASCUNHO' | 'PENDENTE' | 'APROVADO' | 'REJEITADO' | 'REMOVIDO';

/** ResultadoPaginado<T> */
export interface Paginado<T> {
  page: number;
  pageSize: number;
  total: number;
  items: T[];
}

/** AuthRespostaDto */
export interface AuthResposta {
  usuarioID: number;
  nomeUsuario: string;
  email: string;
  token: string;
  expiracao: string;
  refreshToken: string;
  refreshTokenExpiracao: string;
  csrfToken?: string | null;
}

/** GET /api/conta */
export interface Conta {
  usuarioID: number;
  nomeUsuario: string;
  email: string;
  papeis: Papel[];
  criadoEm: string;
  totalXP: number;
  nivelAtualID: number;
}

/** GET /api/conta/conquistas (conquistadaEm null = bloqueada) */
export interface ConquistaAluno {
  conquistaID: number;
  nome: string;
  descricao: string;
  xpNecessario: number;
  conquistadaEm?: string | null;
}

export interface Materia {
  materiaID: number;
  nomeMateria: string;
  descricao?: string | null;
  totalTrilhas: number;
}

export interface Trilha {
  trilhaID: number;
  nomeTrilha: string;
  descricao: string;
  materiaID: number;
  status: StatusConteudo;
  atualizadoEm: string;
}

export interface Aula {
  aulaID: number;
  moduloID: number;
  titulo: string;
  urlConteudo: string;
  conteudo?: string | null;
  indiceOrdem: number;
  status: StatusConteudo;
  atualizadoEm: string;
}

export interface ModuloDetalhe {
  moduloID: number;
  trilhaID: number;
  titulo: string;
  descricao?: string | null;
  indiceOrdem: number;
  status: StatusConteudo;
  atualizadoEm: string;
  aulas: Aula[];
}

export interface TrilhaDetalhe {
  trilhaID: number;
  nomeTrilha: string;
  descricao: string;
  materiaID: number;
  status: StatusConteudo;
  atualizadoEm: string;
  modulos: ModuloDetalhe[];
}

/** MatriculaDto */
export interface Matricula {
  usuarioTrilhaID: number;
  trilhaID: number;
  nomeTrilha: string;
  status: 'EM_ANDAMENTO' | 'CONCLUIDA' | 'CANCELADA';
  progressoPercentual: number;
  inscritoEm: string;
  concluidoEm?: string | null;
  canceladoEm?: string | null;
}

export interface AulaProgresso {
  aulaID: number;
  titulo: string;
  indiceOrdem: number;
  concluida: boolean;
  concluidaEm?: string | null;
}

export interface SimuladoProgresso {
  provaID: number;
  titulo: string;
  aprovado: boolean;
  melhorNota?: number | null;
}

export interface ModuloProgresso {
  moduloID: number;
  titulo: string;
  indiceOrdem: number;
  percentual: number;
  itensConcluidos: number;
  totalItens: number;
  aulas: AulaProgresso[];
  simulados: SimuladoProgresso[];
}

export interface ProgressoTrilha {
  trilhaID: number;
  nomeTrilha: string;
  statusMatricula: string;
  percentual: number;
  itensConcluidos: number;
  totalItens: number;
  concluidoEm?: string | null;
  modulos: ModuloProgresso[];
  simuladosDaTrilha: SimuladoProgresso[];
}

export interface ConclusaoAula {
  aulaID: number;
  jaConcluida: boolean;
  xpGanho: number;
  progressoModulo: number;
  progressoTrilha: number;
  trilhaConcluida: boolean;
  xpConclusaoTrilha: number;
}

export interface AtividadeHistorico {
  tipo: string;
  referenciaID: number;
  descricao: string;
  data: string;
  nota?: number | null;
}

export interface Recomendacao {
  tipo: string;
  referenciaID: number;
  titulo: string;
  motivo: string;
}

export interface ConquistaResumo {
  conquistaID: number;
  nome: string;
  descricao: string;
  conquistadaEm: string;
}

/** DashboardEstudanteDto */
export interface DashboardEstudante {
  totalXP: number;
  nivelAtualID: number;
  trilhasEmAndamento: number;
  trilhasConcluidas: number;
  aulasConcluidas: number;
  simuladosRealizados: number;
  mediaSimulados?: number | null;
  desafiosEmAndamento: number;
  desafiosConcluidos: number;
  totalConquistas: number;
  ultimasConquistas: ConquistaResumo[];
  matriculas: Matricula[];
  ultimasAtividades: AtividadeHistorico[];
  recomendacoes: Recomendacao[];
}

/** SimuladoEstudanteDto */
export interface SimuladoEstudante {
  provaID: number;
  titulo: string;
  descricao?: string | null;
  trilhaID?: number | null;
  moduloID?: number | null;
  numeroQuestoes: number;
  tempoLimiteMinutos?: number | null;
  maxTentativas?: number | null;
  notaMinimaAprovacao: number;
  recompensaXP: number;
  tentativasRealizadas: number;
  tentativasRestantes?: number | null;
  melhorNota?: number | null;
  tentativaEmAndamentoID?: number | null;
}

export interface AlternativaTentativa {
  alternativaID: number;
  texto: string;
}

export interface QuestaoTentativa {
  questaoID: number;
  ordem: number;
  enunciado: string;
  tipo: string;
  alternativas: AlternativaTentativa[];
  alternativaSelecionadaID?: number | null;
}

export interface FeedbackQuestao {
  questaoID: number;
  ordem: number;
  enunciado: string;
  alternativaSelecionadaID?: number | null;
  alternativaCorretaID: number;
  textoAlternativaCorreta: string;
  correta: boolean;
  explicacaoQuestao?: string | null;
  explicacaoAlternativaSelecionada?: string | null;
  explicacaoAlternativaCorreta?: string | null;
}

export interface ResultadoTentativa {
  acertos: number;
  erros: number;
  emBranco: number;
  notaPercentual: number;
  aprovado: boolean;
  xpGanho: number;
  tempoEsgotado: boolean;
  feedback: FeedbackQuestao[];
}

/** TentativaDto */
export interface Tentativa {
  provaUsuarioID: number;
  provaID: number;
  titulo: string;
  status: 'EM_ANDAMENTO' | 'CONCLUIDA';
  numeroTentativa: number;
  iniciadoEm: string;
  prazoEm?: string | null;
  concluidoEm?: string | null;
  tempoRestanteSegundos?: number | null;
  totalQuestoes: number;
  respondidas: number;
  questoes: QuestaoTentativa[];
  resultado?: ResultadoTentativa | null;
}

export interface RespostaRegistrada {
  provaUsuarioID: number;
  respondidas: number;
  totalQuestoes: number;
  tempoRestanteSegundos?: number | null;
}

export interface TentativaResumo {
  provaUsuarioID: number;
  provaID: number;
  titulo: string;
  numeroTentativa: number;
  status: 'EM_ANDAMENTO' | 'CONCLUIDA';
  iniciadoEm: string;
  concluidoEm?: string | null;
  totalQuestoes: number;
  acertos?: number | null;
  notaPercentual?: number | null;
  aprovado?: boolean | null;
  xpGanho: number;
}

export type TipoRequisito = 'NENHUM' | 'AULAS_CONCLUIDAS' | 'SIMULADOS_APROVADOS' | 'TRILHAS_CONCLUIDAS' | 'XP_TOTAL';

/** DesafioEstudanteDto */
export interface DesafioEstudante {
  desafioID: number;
  nome: string;
  descricao: string;
  recompensaXP: number;
  inicioEm?: string | null;
  fimEm?: string | null;
  tipoRequisito: TipoRequisito;
  metaRequisito: number;
  trilhaID?: number | null;
  conquistaID?: number | null;
  nomeConquista?: string | null;
  vigente: boolean;
  statusParticipacao?: 'EM_ANDAMENTO' | 'CONCLUIDO' | null;
  inscritoEm?: string | null;
  concluidoEm?: string | null;
}

export interface ProgressoDesafio {
  desafioID: number;
  status: string;
  tipoRequisito: TipoRequisito;
  meta: number;
  atual: number;
  percentual: number;
  podeConcluir: boolean;
  inscritoEm: string;
  concluidoEm?: string | null;
  fimEm?: string | null;
}

export interface ConclusaoDesafio {
  desafioID: number;
  xpGanho: number;
  conquistaID?: number | null;
  nomeConquista?: string | null;
  concluidoEm: string;
}

export interface XPUsuario {
  usuarioID: number;
  totalXP: number;
  nivelAtualID: number;
  atualizadoEm: string;
}

/** Duck Bot (ChatMessageResponseDto) */
export interface RespostaChat {
  conversationId: string;
  messageId: string;
  answer: string;
  source: string;
  fallback: boolean;
  createdAt: string;
}

export interface MensagemChat {
  messageId: string;
  role: 'user' | 'assistant' | string;
  content: string;
  createdAt: string;
}
