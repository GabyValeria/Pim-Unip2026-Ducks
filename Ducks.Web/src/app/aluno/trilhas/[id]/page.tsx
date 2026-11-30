'use client';

import Link from 'next/link';
import { notFound } from 'next/navigation';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { alunoApi } from '@/lib/api/endpoints';
import { chaves } from '@/lib/chaves';
import { percentual } from '@/lib/formatacao';
import { useIdRota } from '@/hooks/useIdRota';
import { useMutacao } from '@/hooks/useMutacao';
import { Consulta, Vazio } from '@/components/ui/Estado';
import { BarraProgresso } from '@/components/ui/Progresso';
import { Confirmacao } from '@/components/ui/Dialogo';
import { ApiError } from '@/lib/api/erros';
import { registrarEvento } from '@/lib/analytics';

/** Detalhe da trilha: módulos e aulas publicados, matrícula, progresso e simulados da trilha. */
export default function DetalheTrilha() {
  const id = useIdRota();
  const [confirmarCancelamento, setConfirmarCancelamento] = useState(false);
  const trilha = useQuery({ queryKey: chaves.aluno.trilha(id), queryFn: () => alunoApi.trilha(id), enabled: !Number.isNaN(id) });
  const matriculas = useQuery({ queryKey: [...chaves.aluno.matriculas, 'todas'], queryFn: () => alunoApi.matriculas({ pageSize: 100 }) });
  const matricula = matriculas.data?.items.find((m) => m.trilhaID === id && m.status !== 'CANCELADA');
  const progresso = useQuery({ queryKey: chaves.aluno.progresso(id), queryFn: () => alunoApi.progresso(id), enabled: !!matricula });
  const simulados = useQuery({ queryKey: [...chaves.aluno.simulados, 'trilha', id], queryFn: () => alunoApi.simulados({ trilhaID: id, pageSize: 50 }), enabled: !Number.isNaN(id) });

  const matricular = useMutacao(() => alunoApi.matricular(id), {
    sucesso: 'Matrícula feita! Bons estudos.',
    invalidar: [chaves.aluno.tudo],
    aoConcluir: () => registrarEvento('matricula_trilha')
  });
  const cancelar = useMutacao(() => alunoApi.cancelarMatricula(id), {
    sucesso: 'Matrícula cancelada. Seu progresso fica guardado se voltar.',
    invalidar: [chaves.aluno.tudo],
    aoConcluir: () => setConfirmarCancelamento(false)
  });

  if (Number.isNaN(id) || (trilha.error instanceof ApiError && trilha.error.status === 404)) notFound();

  const aulaConcluida = new Map(progresso.data?.modulos.flatMap((m) => m.aulas.map((a) => [a.aulaID, a.concluida] as const)) ?? []);
  const proxima = progresso.data?.modulos.flatMap((m) => m.aulas).find((a) => !a.concluida)?.aulaID;

  return (
    <div style={{ maxWidth: 900 }}>
      <Link href="/aluno/trilhas" className="voltar">
        <i className="ri-arrow-left-line" aria-hidden="true" /> Voltar para Cursos e Trilhas
      </Link>
      <Consulta consulta={trilha} textoCarregando="Carregando trilha...">
        {(t) => (
          <>
            <title>{`${t.nomeTrilha} | Ducks`}</title>
            <header className="trilha-header">
              <h1 style={{ fontSize: '1.8rem' }}>{t.nomeTrilha}</h1>
              <p style={{ marginTop: 10, lineHeight: 1.7 }}>{t.descricao}</p>
              <p className="muted" style={{ marginTop: 10 }}>
                {t.modulos.length} módulo(s) · {t.modulos.reduce((s, m) => s + m.aulas.length, 0)} aula(s)
              </p>
              {matricula ? (
                <div style={{ marginTop: 20 }}>
                  <p>
                    <strong>{matricula.status === 'CONCLUIDA' ? 'Trilha concluída! 🎉' : 'Você está matriculado.'}</strong> Progresso: {percentual(progresso.data?.percentual ?? matricula.progressoPercentual)}
                  </p>
                  <BarraProgresso valor={progresso.data?.percentual ?? matricula.progressoPercentual} rotulo="Progresso na trilha" amarela />
                  <div className="acoes-linha" style={{ marginTop: 12 }}>
                    {proxima && (
                      <Link className="btn btn-primary btn-pequeno" href={`/aluno/aulas/${proxima}`}>
                        Continuar de onde parei
                      </Link>
                    )}
                    {matricula.status !== 'CONCLUIDA' && (
                      <button type="button" className="botao-secundario" onClick={() => setConfirmarCancelamento(true)}>
                        Cancelar matrícula
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <button type="button" className="btn btn-primary" style={{ marginTop: 20 }} onClick={() => matricular.mutate()} disabled={matricular.isPending || matriculas.isPending} aria-busy={matricular.isPending}>
                  {matricular.isPending ? 'Matriculando...' : 'Matricular-se nesta trilha'}
                </button>
              )}
            </header>

            {t.modulos.length === 0 ? (
              <Vazio texto="Esta trilha ainda não tem módulos publicados." icone="ri-folder-open-line" />
            ) : (
              t.modulos.map((m) => {
                const pm = progresso.data?.modulos.find((x) => x.moduloID === m.moduloID);
                return (
                  <section key={m.moduloID} aria-labelledby={`modulo-${m.moduloID}`}>
                    <h2 className="modulo-titulo" id={`modulo-${m.moduloID}`}>
                      Módulo {m.indiceOrdem}: {m.titulo} {pm && <small className="muted">· {percentual(pm.percentual)}</small>}
                    </h2>
                    {m.descricao && <p style={{ marginBottom: 12 }}>{m.descricao}</p>}
                    <ol className="trilha-list" style={{ listStyle: 'none' }}>
                      {m.aulas.map((a) => {
                        const concluida = aulaConcluida.get(a.aulaID);
                        return (
                          <li key={a.aulaID} className={`aula-item${a.aulaID === proxima ? ' active-step' : ''}`}>
                            <i className={concluida ? 'ri-checkbox-circle-fill' : 'ri-play-circle-line'} style={{ fontSize: '1.6rem', color: concluida ? '#16a34a' : 'var(--primary)' }} aria-hidden="true" />
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <strong style={{ color: 'var(--dark)' }}>{a.titulo}</strong>
                              <br />
                              <small>STATUS: {concluida ? 'Concluída' : matricula ? 'Pendente' : 'Matricule-se para registrar'}</small>
                            </div>
                            <Link className="btn-acao" href={`/aluno/aulas/${a.aulaID}`} aria-label={`${concluida ? 'Rever aula' : 'Abrir aula'}: ${a.titulo}`}>
                              {concluida ? 'Rever aula' : 'Abrir aula'}
                            </Link>
                          </li>
                        );
                      })}
                      {m.aulas.length === 0 && <li className="muted">Sem aulas publicadas neste módulo.</li>}
                    </ol>
                  </section>
                );
              })
            )}

            <section aria-labelledby="simulados-trilha" style={{ marginTop: 30 }}>
              <h2 className="modulo-titulo" id="simulados-trilha">
                Simulados da trilha
              </h2>
              <Consulta consulta={simulados}>
                {(s) =>
                  s.items.length ? (
                    <div className="cursos-grid">
                      {s.items.map((p) => (
                        <article className="course-card" key={p.provaID}>
                          <h3 style={{ fontSize: '1.1rem' }}>{p.titulo}</h3>
                          <p className="muted">
                            {p.numeroQuestoes} questões · nota mínima {p.notaMinimaAprovacao}% {p.melhorNota != null && `· sua melhor nota ${percentual(p.melhorNota)}`}
                          </p>
                          <Link className="btn-acao" href={`/aluno/simulados/${p.provaID}`} style={{ alignSelf: 'flex-start' }} aria-label={`Ver simulado: ${p.titulo}`}>
                            Ver simulado
                          </Link>
                        </article>
                      ))}
                    </div>
                  ) : (
                    <p className="muted">Nenhum simulado publicado para esta trilha.</p>
                  )
                }
              </Consulta>
            </section>
          </>
        )}
      </Consulta>
      <Confirmacao
        aberto={confirmarCancelamento}
        titulo="Cancelar matrícula?"
        mensagem="Você deixa de acompanhar esta trilha. As aulas já concluídas continuam registradas e voltam se você se matricular de novo."
        textoConfirmar="Cancelar matrícula"
        perigo
        ocupado={cancelar.isPending}
        aoConfirmar={() => cancelar.mutate()}
        aoCancelar={() => setConfirmarCancelamento(false)}
      />
    </div>
  );
}
