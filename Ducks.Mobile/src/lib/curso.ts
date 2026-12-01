import { alunoApi } from './endpoints';
import { ApiError } from './erros';
import type { Matricula, ProgressoTrilha, TrilhaDetalhe } from './tipos';

/** Dados do detalhe do curso e do mapa: trilha aprovada, matrícula ativa e progresso (se matriculado). */
export interface DadosCurso {
  trilha: TrilhaDetalhe;
  matricula: Matricula | null;
  progresso: ProgressoTrilha | null;
}

export async function carregarCurso(trilhaId: number): Promise<DadosCurso> {
  const [trilha, matriculas] = await Promise.all([alunoApi.trilha(trilhaId), alunoApi.matriculas({ pageSize: 100 })]);
  const matricula = matriculas.items.find((m) => m.trilhaID === trilhaId && m.status !== 'CANCELADA') ?? null;
  let progresso: ProgressoTrilha | null = null;
  if (matricula) {
    try {
      progresso = await alunoApi.progresso(trilhaId);
    } catch (erro) {
      if (!(erro instanceof ApiError && erro.status === 404)) throw erro;
    }
  }
  return { trilha, matricula, progresso };
}

