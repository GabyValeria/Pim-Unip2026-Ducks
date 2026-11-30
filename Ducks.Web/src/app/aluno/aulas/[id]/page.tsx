'use client';

import Link from 'next/link';
import { notFound } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { alunoApi } from '@/lib/api/endpoints';
import { chaves } from '@/lib/chaves';
import { percentual, urlSegura } from '@/lib/formatacao';
import { useIdRota } from '@/hooks/useIdRota';
import { useMutacao } from '@/hooks/useMutacao';
import { Consulta } from '@/components/ui/Estado';
import { Alerta } from '@/components/ui/Alerta';
import { ApiError } from '@/lib/api/erros';
import { registrarEvento } from '@/lib/analytics';

/** Aula: conteúdo, link do material, conclusão (com XP) e navegação entre as aulas do módulo. */
export default function PaginaAula() {
  const id = useIdRota();
  const aula = useQuery({ queryKey: chaves.aluno.aula(id), queryFn: () => alunoApi.aula(id), enabled: !Number.isNaN(id) });
  const modulo = useQuery({ queryKey: ['aluno', 'modulo', aula.data?.moduloID], queryFn: () => alunoApi.modulo(aula.data!.moduloID), enabled: !!aula.data });
  const trilhaId = modulo.data?.trilhaID;
  const progresso = useQuery({ queryKey: chaves.aluno.progresso(trilhaId ?? 0), queryFn: () => alunoApi.progresso(trilhaId!), enabled: !!trilhaId, retry: false });
  const concluida = progresso.data?.modulos.flatMap((m) => m.aulas).find((a) => a.aulaID === id)?.concluida;
  const matriculado = progresso.isSuccess;

  const concluir = useMutacao(() => alunoApi.concluirAula(id), {
    sucesso: (r) =>
      r.jaConcluida
        ? 'Esta aula já estava concluída.'
        : `Aula concluída! +${r.xpGanho} XP. Progresso da trilha: ${percentual(r.progressoTrilha)}.${r.trilhaConcluida ? ` Trilha concluída! +${r.xpConclusaoTrilha} XP 🎉` : ''}`,
    invalidar: [chaves.aluno.tudo, chaves.notificacoes],
    aoConcluir: () => registrarEvento('aula_concluida')
  });

  if (Number.isNaN(id) || (aula.error instanceof ApiError && aula.error.status === 404)) notFound();

  const aulas = modulo.data?.aulas ?? [];
  const posicao = aulas.findIndex((a) => a.aulaID === id);
  const anterior = posicao > 0 ? aulas[posicao - 1] : null;
  const seguinte = posicao >= 0 && posicao < aulas.length - 1 ? aulas[posicao + 1] : null;

  return (
    <div style={{ maxWidth: 860 }}>
      {trilhaId && (
        <Link href={`/aluno/trilhas/${trilhaId}`} className="voltar">
          <i className="ri-arrow-left-line" aria-hidden="true" /> Voltar para a trilha
        </Link>
      )}
      <Consulta consulta={aula} textoCarregando="Carregando aula...">
        {(a) => {
          const link = urlSegura(a.urlConteudo);
          return (
            <article className="quiz-container" style={{ maxWidth: 'none', margin: 0 }}>
              <title>{`${a.titulo} | Ducks`}</title>
              <p className="muted">{modulo.data ? `Módulo ${modulo.data.indiceOrdem}: ${modulo.data.titulo}` : 'Aula'}</p>
              <h1 style={{ fontSize: '1.7rem', margin: '6px 0 18px' }}>{a.titulo}</h1>
              {concluida && (
                <p className="selo selo-aprovado" style={{ marginBottom: 16 }}>
                  <i className="ri-check-line" aria-hidden="true" /> Aula concluída
                </p>
              )}
              {a.conteudo ? <div className="conteudo-aula">{a.conteudo}</div> : !link && <p className="muted">Esta aula não tem texto.</p>}
              {link && (
                <p style={{ marginTop: 22 }}>
                  <a className="botao-primario" href={link} target="_blank" rel="noopener noreferrer">
                    <i className="ri-external-link-line" aria-hidden="true" /> Abrir material da aula
                    <span className="sr-only"> (abre em nova aba)</span>
                  </a>
                </p>
              )}

              {!matriculado && progresso.isError && (
                <Alerta tipo="info">
                  Para registrar a conclusão e ganhar XP, matricule-se na trilha. <Link href={`/aluno/trilhas/${trilhaId}`}>Ir para a trilha</Link>
                </Alerta>
              )}

              <div className="nav-buttons">
                {anterior ? (
                  <Link className="btn-nav btn-nav-secundario" href={`/aluno/aulas/${anterior.aulaID}`} style={{ textDecoration: 'none' }}>
                    <i className="ri-arrow-left-line" aria-hidden="true" /> Anterior
                  </Link>
                ) : (
                  <span />
                )}
                <div className="acoes-linha">
                  <Link className="btn-nav btn-nav-secundario" href={`/aluno/duckbot?aula=${a.aulaID}&modulo=${a.moduloID}`} style={{ textDecoration: 'none' }}>
                    <i className="ri-robot-2-line" aria-hidden="true" /> Perguntar ao Duck Bot
                  </Link>
                  {matriculado && !concluida && (
                    <button type="button" className="btn-nav btn-nav-primario" onClick={() => concluir.mutate()} disabled={concluir.isPending} aria-busy={concluir.isPending}>
                      {concluir.isPending ? 'Salvando...' : 'Marcar como concluída'}
                    </button>
                  )}
                  {seguinte && (
                    <Link className="btn-nav btn-nav-primario" href={`/aluno/aulas/${seguinte.aulaID}`} style={{ textDecoration: 'none' }}>
                      Próxima <i className="ri-arrow-right-line" aria-hidden="true" />
                    </Link>
                  )}
                </div>
              </div>
            </article>
          );
        }}
      </Consulta>
    </div>
  );
}
