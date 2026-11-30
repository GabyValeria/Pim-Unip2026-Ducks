/** Chaves das consultas do TanStack Query (usadas para atualizar as telas depois de cada gravação). */
export const chaves = {
  conta: ['conta'] as const,
  notificacoes: ['notificacoes'] as const,
  aluno: {
    tudo: ['aluno'] as const,
    dashboard: ['aluno', 'dashboard'] as const,
    materias: ['aluno', 'materias'] as const,
    trilhas: ['aluno', 'trilhas'] as const,
    trilha: (id: number) => ['aluno', 'trilha', id] as const,
    progresso: (id: number) => ['aluno', 'progresso', id] as const,
    aula: (id: number) => ['aluno', 'aula', id] as const,
    matriculas: ['aluno', 'matriculas'] as const,
    historico: ['aluno', 'historico'] as const,
    simulados: ['aluno', 'simulados'] as const,
    simulado: (id: number) => ['aluno', 'simulado', id] as const,
    tentativas: ['aluno', 'tentativas'] as const,
    tentativa: (id: number) => ['aluno', 'tentativa', id] as const,
    desafios: ['aluno', 'desafios'] as const,
    xp: ['aluno', 'xp'] as const,
    conquistas: ['aluno', 'conquistas'] as const
  },
  curadoria: {
    tudo: ['curadoria'] as const,
    materias: ['curadoria', 'materias'] as const,
    trilhas: ['curadoria', 'trilhas'] as const,
    trilha: (id: number) => ['curadoria', 'trilha', id] as const,
    questoes: ['curadoria', 'questoes'] as const,
    simulados: ['curadoria', 'simulados'] as const,
    simulado: (id: number) => ['curadoria', 'simulado', id] as const
  },
  moderacao: {
    tudo: ['moderacao'] as const,
    pendentes: ['moderacao', 'pendentes'] as const,
    historico: ['moderacao', 'historico'] as const,
    item: (tipo: string, id: number) => ['moderacao', 'item', tipo, id] as const
  },
  admin: {
    tudo: ['admin'] as const,
    metricas: ['admin', 'metricas'] as const,
    usuarios: ['admin', 'usuarios'] as const,
    papeis: ['admin', 'papeis'] as const,
    auditoria: ['admin', 'auditoria'] as const,
    configuracoes: ['admin', 'configuracoes'] as const,
    conquistas: ['admin', 'conquistas'] as const,
    desafios: ['admin', 'desafios'] as const
  }
};
