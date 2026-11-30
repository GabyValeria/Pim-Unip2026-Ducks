'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { alunoApi } from '@/lib/api/endpoints';
import { chaves } from '@/lib/chaves';
import { data, dataHora, numero, percentual } from '@/lib/formatacao';
import { CabecalhoPagina } from '@/components/layout/CabecalhoPagina';
import { Consulta, Vazio } from '@/components/ui/Estado';
import { Paginacao } from '@/components/ui/Paginacao';
import { BarraProgresso, GraficoBarras } from '@/components/ui/Progresso';
import type { TentativaResumo } from '@/types/api';

const NOME_ATIVIDADE: Record<string, string> = {
  AULA_CONCLUIDA: 'Aula concluída',
  TRILHA_CONCLUIDA: 'Trilha concluída',
  SIMULADO_FINALIZADO: 'Simulado finalizado',
  DESAFIO_CONCLUIDO: 'Desafio concluído'
};
const STATUS_MATRICULA: Record<string, string> = { EM_ANDAMENTO: 'Em andamento', CONCLUIDA: 'Concluída', CANCELADA: 'Cancelada' };

/** Notas das últimas provas finalizadas, da mais antiga para a mais recente. */
function evolucao(itens: TentativaResumo[]) {
  return itens
    .filter((t) => t.status === 'CONCLUIDA' && t.notaPercentual != null)
    .slice(0, 8)
    .reverse()
    .map((t, i) => ({ rotulo: `${i + 1}ª`, valor: Math.round(t.notaPercentual ?? 0), texto: `${Math.round(t.notaPercentual ?? 0)}%` }));
}

/** Resultados e desempenho: resumo, evolução das notas, tentativas, matrículas e histórico de atividades. */
export default function PaginaDesempenho() {
  const [pagTentativas, setPagTentativas] = useState(1);
  const [pagHistorico, setPagHistorico] = useState(1);
  const [tipo, setTipo] = useState('');
  const dashboard = useQuery({ queryKey: chaves.aluno.dashboard, queryFn: alunoApi.dashboard });
  const recentes = useQuery({ queryKey: [...chaves.aluno.tentativas, 'recentes'], queryFn: () => alunoApi.tentativas({ status: 'CONCLUIDA', pageSize: 8, ordem: 'desc' }) });
  const tentativas = useQuery({ queryKey: [...chaves.aluno.tentativas, 'lista', pagTentativas], queryFn: () => alunoApi.tentativas({ page: pagTentativas, pageSize: 10, ordem: 'desc' }) });
  const matriculas = useQuery({ queryKey: [...chaves.aluno.matriculas, 'todas'], queryFn: () => alunoApi.matriculas({ pageSize: 50 }) });
  const historico = useQuery({
    queryKey: [...chaves.aluno.historico, 'lista', tipo, pagHistorico],
    queryFn: () => alunoApi.historico({ tipo: tipo || undefined, page: pagHistorico, pageSize: 10 })
  });

  return (
    <>
      <title>Desempenho | Ducks</title>
      <CabecalhoPagina titulo="Resultados e Desempenho" descricao="Acompanhe suas notas, sua evolução e tudo o que você já concluiu." />

      <Consulta consulta={dashboard}>
        {(d) => (
          <section className="stats-grid" aria-label="Resumo do desempenho">
            <div className="stat-card">
              <p>Média nos simulados</p>
              <h2 style={{ fontSize: '2rem', marginTop: 14 }}>{d.mediaSimulados != null ? percentual(d.mediaSimulados) : '—'}</h2>
              <span className="stat-tag primary">{d.simuladosRealizados} realizado(s)</span>
            </div>
            <div className="stat-card">
              <p>Aulas concluídas</p>
              <h2 style={{ fontSize: '2rem', marginTop: 14 }}>{numero(d.aulasConcluidas)}</h2>
              <span className="stat-tag success">Estudo</span>
            </div>
            <div className="stat-card">
              <p>Trilhas concluídas</p>
              <h2 style={{ fontSize: '2rem', marginTop: 14 }}>{d.trilhasConcluidas}</h2>
              <span className="stat-tag warning">{d.trilhasEmAndamento} em andamento</span>
            </div>
            <div className="stat-card">
              <p>Desafios concluídos</p>
              <h2 style={{ fontSize: '2rem', marginTop: 14 }}>{d.desafiosConcluidos}</h2>
              <span className="stat-tag danger">{d.desafiosEmAndamento} em andamento</span>
            </div>
          </section>
        )}
      </Consulta>

      <div className="grade-2 secao">
        <section className="chart-card">
          <h2 style={{ fontSize: '1.3rem' }}>Evolução das notas</h2>
          <div style={{ marginTop: 15 }}>
            <Consulta consulta={recentes}>
              {(r) => {
                const itens = evolucao(r.items);
                return itens.length ? (
                  <>
                    <GraficoBarras titulo="Nota nas últimas provas finalizadas" itens={itens} />
                    <p className="grafico-nota">Últimas {itens.length} prova(s) finalizada(s), da mais antiga para a mais recente.</p>
                  </>
                ) : (
                  <Vazio texto="Finalize um simulado para ver sua evolução aqui." icone="ri-line-chart-line">
                    <Link className="btn btn-pequeno" href="/aluno/simulados">
                      Ver simulados
                    </Link>
                  </Vazio>
                );
              }}
            </Consulta>
          </div>
        </section>

        <section className="progress-card">
          <h2 style={{ fontSize: '1.3rem' }}>Progresso nas trilhas</h2>
          <Consulta consulta={matriculas}>
            {(m) =>
              m.items.length ? (
                <div className="progress-wrapper">
                  {m.items.map((x) => (
                    <div key={x.usuarioTrilhaID} style={{ marginTop: 14 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
                        <Link href={`/aluno/trilhas/${x.trilhaID}`} style={{ fontWeight: 600 }}>
                          {x.nomeTrilha}
                        </Link>
                        <span className="muted">
                          {STATUS_MATRICULA[x.status] ?? x.status} · {percentual(x.progressoPercentual)}
                        </span>
                      </div>
                      <BarraProgresso valor={x.progressoPercentual} rotulo={`Progresso em ${x.nomeTrilha}`} />
                    </div>
                  ))}
                </div>
              ) : (
                <Vazio texto="Você ainda não se matriculou em nenhuma trilha." icone="ri-book-open-line" />
              )
            }
          </Consulta>
        </section>
      </div>

      <section className="table-card secao">
        <h2 style={{ fontSize: '1.3rem' }}>Minhas provas e simulados</h2>
        <Consulta consulta={tentativas}>
          {(t) =>
            t.items.length ? (
              <>
                <table className="modern-table tabela-rotulada">
                  <thead>
                    <tr>
                      <th scope="col">Simulado</th>
                      <th scope="col">Data</th>
                      <th scope="col">Acertos</th>
                      <th scope="col">Nota</th>
                      <th scope="col">XP</th>
                      <th scope="col">Ação</th>
                    </tr>
                  </thead>
                  <tbody>
                    {t.items.map((x) => (
                      <tr key={x.provaUsuarioID}>
                        <td data-label="Simulado">
                          {x.titulo} <span className="muted">(nº {x.numeroTentativa})</span>
                        </td>
                        <td data-label="Data">{dataHora(x.concluidoEm ?? x.iniciadoEm)}</td>
                        <td data-label="Acertos">{x.status === 'CONCLUIDA' ? `${x.acertos ?? 0}/${x.totalQuestoes}` : '—'}</td>
                        <td data-label="Nota">
                          {x.status === 'CONCLUIDA' ? (
                            <span className={`selo ${x.aprovado ? 'selo-aprovado' : 'selo-rejeitado'}`}>
                              <i className={x.aprovado ? 'ri-check-line' : 'ri-close-line'} aria-hidden="true" /> {percentual(x.notaPercentual)}
                            </span>
                          ) : (
                            <span className="selo selo-pendente">
                              <i className="ri-time-line" aria-hidden="true" /> Em andamento
                            </span>
                          )}
                        </td>
                        <td data-label="XP">+{x.xpGanho}</td>
                        <td data-label="Ação">
                          <Link href={`/aluno/tentativas/${x.provaUsuarioID}`} style={{ fontWeight: 600 }}>
                            {x.status === 'EM_ANDAMENTO' ? 'Continuar' : 'Ver correção'}
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <Paginacao pagina={t.page} tamanho={t.pageSize} total={t.total} aoMudar={setPagTentativas} />
              </>
            ) : (
              <Vazio texto="Você ainda não fez nenhuma prova." icone="ri-file-list-3-line" />
            )
          }
        </Consulta>
      </section>

      <section className="table-card secao">
        <h2 style={{ fontSize: '1.3rem' }}>Histórico de atividades</h2>
        <div className="filtros" style={{ marginTop: 12 }}>
          <div className="campo" style={{ maxWidth: 260 }}>
            <label htmlFor="tipo-atividade">Tipo de atividade</label>
            <select
              id="tipo-atividade"
              value={tipo}
              onChange={(e) => {
                setTipo(e.target.value);
                setPagHistorico(1);
              }}
            >
              <option value="">Todas</option>
              {Object.entries(NOME_ATIVIDADE).map(([v, t]) => (
                <option key={v} value={v}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>
        <Consulta consulta={historico}>
          {(h) =>
            h.items.length ? (
              <>
                {h.items.map((a, i) => (
                  <div className="activity-item" key={`${a.tipo}-${a.referenciaID}-${i}`}>
                    <span>
                      <strong style={{ color: 'var(--dark)' }}>{NOME_ATIVIDADE[a.tipo] ?? a.tipo}</strong>
                      <br />
                      <small className="muted">
                        {a.descricao}
                        {a.nota != null && ` · nota ${percentual(a.nota)}`}
                      </small>
                    </span>
                    <strong>{data(a.data)}</strong>
                  </div>
                ))}
                <Paginacao pagina={h.page} tamanho={h.pageSize} total={h.total} aoMudar={setPagHistorico} />
              </>
            ) : (
              <Vazio texto="Nenhuma atividade registrada ainda." icone="ri-history-line" />
            )
          }
        </Consulta>
      </section>
    </>
  );
}
