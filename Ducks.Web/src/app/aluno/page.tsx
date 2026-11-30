'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useMemo, useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { alunoApi } from '@/lib/api/endpoints';
import { chaves } from '@/lib/chaves';
import { data, numero, percentual } from '@/lib/formatacao';
import { Consulta, Vazio } from '@/components/ui/Estado';
import { Alerta } from '@/components/ui/Alerta';
import { BarraProgresso, GraficoBarras } from '@/components/ui/Progresso';
import { useAuth } from '@/contexts/AuthContext';
import type { AtividadeHistorico } from '@/types/api';

const NOME_ATIVIDADE: Record<string, string> = {
  AULA_CONCLUIDA: 'Aula concluída',
  TRILHA_CONCLUIDA: 'Trilha concluída',
  SIMULADO_FINALIZADO: 'Simulado finalizado',
  DESAFIO_CONCLUIDO: 'Desafio concluído'
};

/** Atividades por dia nos últimos 7 dias, a partir do histórico real do aluno. */
function porDia(itens: AtividadeHistorico[]) {
  const dias: { rotulo: string; chave: string; valor: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    dias.push({ rotulo: d.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', ''), chave: d.toDateString(), valor: 0 });
  }
  for (const item of itens) {
    const chave = new Date(/Z|[+-]\d\d:?\d\d$/.test(item.data) ? item.data : `${item.data}Z`).toDateString();
    const dia = dias.find((d) => d.chave === chave);
    if (dia) dia.valor++;
  }
  return dias;
}

function Painel() {
  const { usuario } = useAuth();
  const router = useRouter();
  const params = useSearchParams();
  const [busca, setBusca] = useState('');
  const dashboard = useQuery({ queryKey: chaves.aluno.dashboard, queryFn: alunoApi.dashboard });
  const seteDias = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - 6);
    d.setHours(0, 0, 0, 0);
    return d.toISOString();
  }, []);
  const historico = useQuery({ queryKey: [...chaves.aluno.historico, 'semana', seteDias], queryFn: () => alunoApi.historico({ de: seteDias, pageSize: 100 }) });

  function pesquisar(e: FormEvent) {
    e.preventDefault();
    router.push(`/aluno/trilhas${busca.trim() ? `?q=${encodeURIComponent(busca.trim())}` : ''}`);
  }

  return (
    <>
      <title>Dashboard | Ducks</title>
      <div className="cabecalho-pagina">
        <div>
          <h1>Olá, {usuario?.nome} 👋</h1>
          <p>Boas-vindas ao seu painel de desempenho.</p>
        </div>
        <form className="search-box" role="search" onSubmit={pesquisar} style={{ background: 'var(--white)' }}>
          <label htmlFor="busca-dashboard" className="sr-only">
            Pesquisar trilhas
          </label>
          <input type="search" id="busca-dashboard" placeholder="Pesquisar trilhas..." value={busca} onChange={(e) => setBusca(e.target.value)} />
        </form>
      </div>
      {params.get('bemvindo') && <Alerta tipo="sucesso">Conta criada! Escolha uma trilha em “Cursos e Trilhas” para começar.</Alerta>}

      <Consulta consulta={dashboard} textoCarregando="Carregando seu painel...">
        {(d) => (
          <>
            <section className="stats-grid" aria-label="Resumo">
              <div className="stat-card">
                <p>Nível Atual</p>
                <h2 className="h3-stat" style={{ fontSize: '2rem', marginTop: 14 }}>
                  Nível {d.nivelAtualID}
                </h2>
                <span className="stat-tag primary">Gamificação</span>
              </div>
              <div className="stat-card">
                <p>XP Total</p>
                <h2 style={{ fontSize: '2rem', marginTop: 14 }}>{numero(d.totalXP)}</h2>
                <span className="stat-tag success">Pontos</span>
              </div>
              <div className="stat-card">
                <p>Conquistas</p>
                <h2 style={{ fontSize: '2rem', marginTop: 14 }}>{d.totalConquistas}</h2>
                <span className="stat-tag warning">Desbloqueadas</span>
              </div>
              <div className="stat-card">
                <p>Trilhas em andamento</p>
                <h2 style={{ fontSize: '2rem', marginTop: 14 }}>{d.trilhasEmAndamento}</h2>
                <span className="stat-tag danger">{d.trilhasConcluidas} concluída(s)</span>
              </div>
            </section>

            <div className="dashboard-grid">
              <div>
                <section className="chart-card">
                  <h2 style={{ fontSize: '1.4rem' }}>Desempenho Semanal</h2>
                  <div style={{ marginTop: 15 }}>
                    <Consulta consulta={historico}>
                      {(h) => (
                        <>
                          <GraficoBarras titulo="Atividades por dia nos últimos 7 dias" itens={porDia(h.items).map((x) => ({ rotulo: x.rotulo, valor: x.valor }))} />
                          <p className="grafico-nota">
                            {d.aulasConcluidas} aula(s) concluída(s) no total · {d.simuladosRealizados} simulado(s) realizado(s)
                            {d.mediaSimulados != null && ` · média ${percentual(d.mediaSimulados)}`}
                          </p>
                        </>
                      )}
                    </Consulta>
                  </div>
                </section>

                <section className="table-card" style={{ marginTop: 28 }}>
                  <h2 style={{ fontSize: '1.4rem' }}>Continuar estudando</h2>
                  {d.matriculas.length ? (
                    <table className="modern-table tabela-rotulada">
                      <thead>
                        <tr>
                          <th scope="col">Trilha</th>
                          <th scope="col">Progresso</th>
                          <th scope="col">Ação</th>
                        </tr>
                      </thead>
                      <tbody>
                        {d.matriculas.slice(0, 5).map((m) => (
                          <tr key={m.usuarioTrilhaID}>
                            <td data-label="Trilha">{m.nomeTrilha}</td>
                            <td data-label="Progresso" style={{ minWidth: 140 }}>
                              {percentual(m.progressoPercentual)}
                              <BarraProgresso valor={m.progressoPercentual} rotulo={`Progresso em ${m.nomeTrilha}`} />
                            </td>
                            <td data-label="Ação">
                              <Link href={`/aluno/trilhas/${m.trilhaID}`} style={{ fontWeight: 600 }}>
                                {m.status === 'CONCLUIDA' ? 'Revisar' : 'Continuar'}
                              </Link>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <Vazio texto="Você ainda não está matriculado em nenhuma trilha." icone="ri-book-open-line">
                      <Link className="btn btn-pequeno" href="/aluno/trilhas">
                        Ver trilhas
                      </Link>
                    </Vazio>
                  )}
                </section>
              </div>

              <div>
                <section className="activity-card">
                  <h2 style={{ fontSize: '1.4rem' }}>Conquistas Recentes</h2>
                  {d.ultimasConquistas.length ? (
                    d.ultimasConquistas.slice(0, 4).map((c) => (
                      <div className="activity-item" key={c.conquistaID}>
                        <span>
                          <i className="ri-medal-fill" aria-hidden="true" style={{ color: '#ca8a04' }} /> {c.nome}
                        </span>
                        <strong>{data(c.conquistadaEm)}</strong>
                      </div>
                    ))
                  ) : (
                    <Vazio texto="Nenhuma conquista ainda. Conclua aulas e desafios para ganhar medalhas." icone="ri-trophy-line" />
                  )}
                  <p style={{ marginTop: 12 }}>
                    <Link href="/aluno/conquistas" style={{ fontWeight: 600 }}>
                      Ver todas as conquistas
                    </Link>
                  </p>
                </section>

                <section className="progress-card" style={{ marginTop: 28 }}>
                  <h2 style={{ fontSize: '1.4rem' }}>Sugestões para você</h2>
                  {d.recomendacoes.length ? (
                    <div className="progress-wrapper">
                      {d.recomendacoes.map((r) => (
                        <div className="activity-item" key={`${r.tipo}-${r.referenciaID}`}>
                          <span>
                            <strong style={{ color: 'var(--dark)' }}>{r.titulo}</strong>
                            <br />
                            <small className="muted">{r.motivo}</small>
                          </span>
                          <Link href={r.tipo === 'SIMULADO' ? `/aluno/simulados/${r.referenciaID}` : r.tipo === 'AULA' ? `/aluno/aulas/${r.referenciaID}` : r.tipo === 'DESAFIO' ? '/aluno/desafios' : `/aluno/trilhas/${r.referenciaID}`} aria-label={`Abrir ${r.titulo}`}>
                            <i className="ri-arrow-right-line" aria-hidden="true" />
                          </Link>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <Vazio texto="Sem sugestões no momento." icone="ri-lightbulb-line" />
                  )}
                </section>

                <section className="activity-card" style={{ marginTop: 28 }}>
                  <h2 style={{ fontSize: '1.4rem' }}>Últimas atividades</h2>
                  {d.ultimasAtividades.length ? (
                    d.ultimasAtividades.slice(0, 5).map((a, i) => (
                      <div className="activity-item" key={`${a.tipo}-${a.referenciaID}-${i}`}>
                        <span>
                          <small className="muted">{NOME_ATIVIDADE[a.tipo] ?? a.tipo}</small>
                          <br />
                          {a.descricao}
                        </span>
                        <strong>{a.nota != null ? percentual(a.nota) : data(a.data)}</strong>
                      </div>
                    ))
                  ) : (
                    <Vazio texto="Suas atividades aparecerão aqui." icone="ri-history-line" />
                  )}
                </section>
              </div>
            </div>
          </>
        )}
      </Consulta>
    </>
  );
}

export default function PainelAluno() {
  return (
    <Suspense>
      <Painel />
    </Suspense>
  );
}
