/** Texto legível para os códigos de ação gravados em LogsAuditoria (ex.: TRILHA_CRIADA → "Trilha criada"). */
const EXCECOES: Record<string, string> = {
  CONTA_DESATIVADA_PELO_USUARIO: 'Conta desativada pelo próprio usuário',
  CONTEUDO_ENVIADO_REVISAO: 'Conteúdo enviado para revisão',
  SENHA_RECUPERACAO_SOLICITADA: 'Recuperação de senha solicitada',
  XP_CONCLUSAO_AULA: 'XP por conclusão de aula',
  XP_CONCLUSAO_TRILHA: 'XP por conclusão de trilha',
  SIMULADO_QUESTOES_DEFINIDAS: 'Questões do simulado definidas',
  SIMULADO_QUESTOES_SORTEADAS: 'Questões do simulado sorteadas',
  DESAFIO_PARTICIPACAO: 'Participação em desafio',
  PAPEL_ATRIBUIDO: 'Perfil atribuído',
  MATERIA_CRIADA: 'Categoria criada',
  MATERIA_ATUALIZADA: 'Categoria atualizada',
  MATERIA_EXCLUIDA: 'Categoria excluída'
};
const ACENTOS: Record<string, string> = { conteudo: 'conteúdo', modulo: 'módulo', modulos: 'módulos', questao: 'questão', configuracao: 'configuração', materia: 'matéria', matricula: 'matrícula', excluida: 'excluída', excluido: 'excluído', usuario: 'usuário' };

export function nomeAcaoAuditoria(acao: string): string {
  if (EXCECOES[acao]) return EXCECOES[acao];
  const texto = acao.toLowerCase().split('_').map((p) => ACENTOS[p] ?? p).join(' ');
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}
