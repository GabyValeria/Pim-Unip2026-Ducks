'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { adminApi } from '@/lib/api/endpoints';
import { chaves } from '@/lib/chaves';
import { dataHora, numero, percentual } from '@/lib/formatacao';
import { CabecalhoPagina } from '@/components/layout/CabecalhoPagina';
import { Consulta, Vazio } from '@/components/ui/Estado';
import { nomeAcaoAuditoria } from '@/components/admin/auditoria';

/** Painel administrativo (admin.html): métricas reais, últimos cadastros e últimas ações auditadas. */
export default function PainelAdmin() {
  const router = useRouter();
  const [busca, setBusca] = useState('');
  const metricas = useQuery({ queryKey: chaves.admin.metricas, queryFn: adminApi.metricas });
  const usuarios = useQuery({ queryKey: [...chaves.admin.usuarios, 'painel'], queryFn: () => adminApi.usuarios({ pageSize: 100 }) });
  const auditoria = useQuery({ queryKey: chaves.admin.auditoria, queryFn: adminApi.auditoria });

  function pesquisar(e: FormEvent) {
    e.preventDefault();
    router.push(`/admin/usuarios${busca.trim() ? `?q=${encodeURIComponent(busca.trim())}` : ''}`);
  }

  // Cadastros por mês (últimos 6 meses) a partir das datas reais de criação das contas
  const meses = Array.from({ length: 6 }, (_, i) => {
    const d = new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() - (5 - i));
    return { chave: `${d.getFullYear()}-${d.getMonth()}`, rotulo: d.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', ''), valor: 0 };
  });
  for (const u of usuarios.data?.items ?? []) {
    const d = new Date(/Z|[+-]\d\d:?\d\d$/.test(u.criadoEm) ? u.criadoEm : `${u.criadoEm}Z`);
    const m = meses.find((x) => x.chave === `${d.getFullYear()}-${d.getMonth()}`);
    if (m) m.valor++;
  }
  const maior = Math.max(1, ...meses.map((m) => m.valor));
  const recentes = [...(usuarios.data?.items ?? [])].sort((a, b) => b.criadoEm.localeCompare(a.criadoEm)).slice(0, 5);

  return (
    <>
      <title>Painel Administrativo | Ducks</title>
      <CabecalhoPagina
        titulo="Painel Administrativo"
        descricao="Gerencie usuários, métricas e configurações da plataforma."
        acoes={
          <form className="search-box" role="search" onSubmit={pesquisar} style={{ background: 'var(--white)' }}>
            <label htmlFor="busca-usuario" className="sr-only">
              Pesquisar usuário
            </label>
            <input type="search" id="busca-usuario" placeholder="Pesquisar usuário..." value={busca} onChange={(e) => setBusca(e.target.value)} />
          </form>
        }
      />
      <Consulta consulta={metricas}>
        {(m) => (
          <section className="admin-grid" aria-label="Resumo">
            <div className="admin-card">
              <p>Total de usuários</p>
              <h3>{numero(m.totalUsuarios)}</h3>
              <span className="stat-tag success">{numero(m.totalUsuariosAtivos)} ativos</span>
            </div>
            <div className="admin-card">
              <p>Trilhas cadastradas</p>
              <h3>{numero(m.totalTrilhas)}</h3>
              <span className="stat-tag primary">{numero(m.totalAulasCadastradas)} aulas</span>
            </div>
            <div className="admin-card">
              <p>XP distribuído</p>
              <h3>{numero(m.totalXpDistribuido)}</h3>
              <span className="stat-tag warning">Gamificação</span>
            </div>
            <div className="admin-card">
              <p>Fila de moderação</p>
              <h3>{numero(m.itensPendentesModeracao)}</h3>
              <span className="stat-tag danger">
                <Link href="/moderador/fila" style={{ color: 'inherit' }}>
                  Ver fila
                </Link>
              </span>
            </div>
          </section>
        )}
      </Consulta>

      <div className="dashboard-grid">
        <div>
          <section className="chart-card">
            <h2 style={{ fontSize: '1.3rem' }}>Novos cadastros por mês</h2>
            <Consulta consulta={usuarios}>
              {(u) => (
                <div style={{ marginTop: 14 }}>
                  {meses.map((m) => (
                    <div className="barra-h" key={m.chave}>
                      <span style={{ textTransform: 'capitalize' }}>{m.rotulo}</span>
                      <div className="trilho" aria-hidden="true">
                        <span style={{ width: `${(m.valor / maior) * 100}%` }} />
                      </div>
                      <strong>{m.valor}</strong>
                    </div>
                  ))}
                  {u.total > u.items.length && <p className="muted">Baseado nos {u.items.length} primeiros cadastros de {u.total}.</p>}
                  {metricas.data && (
                    <p className="grafico-nota">
                      Contas ativas: {percentual((metricas.data.totalUsuariosAtivos / Math.max(1, metricas.data.totalUsuarios)) * 100)} do total.
                    </p>
                  )}
                </div>
              )}
            </Consulta>
          </section>
          <section className="table-card" style={{ marginTop: 28 }}>
            <h2 style={{ fontSize: '1.3rem' }}>Últimos cadastros</h2>
            <Consulta consulta={usuarios}>
              {() =>
                recentes.length ? (
                  <table className="modern-table tabela-rotulada">
                    <thead>
                      <tr>
                        <th scope="col">Nome</th>
                        <th scope="col">Perfil</th>
                        <th scope="col">Cadastro</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentes.map((u) => (
                        <tr key={u.usuarioID}>
                          <td data-label="Nome" className="texto-curto">
                            {u.nomeUsuario}
                            <br />
                            <small className="muted">{u.email}</small>
                          </td>
                          <td data-label="Perfil">{u.roles.join(', ') || '—'}</td>
                          <td data-label="Cadastro">{dataHora(u.criadoEm)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <Vazio texto="Nenhum usuário cadastrado." />
                )
              }
            </Consulta>
            <p style={{ marginTop: 12 }}>
              <Link href="/admin/usuarios" style={{ fontWeight: 600 }}>
                Gerenciar usuários
              </Link>
            </p>
          </section>
        </div>
        <section className="activity-card">
          <h2 style={{ fontSize: '1.3rem' }}>Atividade recente</h2>
          <Consulta consulta={auditoria}>
            {(logs) =>
              logs.length ? (
                <>
                  {logs.slice(0, 8).map((l) => (
                    <div className="activity-item" key={l.logID}>
                      <span>
                        <strong style={{ color: 'var(--dark)' }}>{nomeAcaoAuditoria(l.acao)}</strong>
                        <br />
                        <small className="muted">Usuário nº {l.usuario}</small>
                      </span>
                      <small>{dataHora(l.dataHora)}</small>
                    </div>
                  ))}
                  <p style={{ marginTop: 12 }}>
                    <Link href="/admin/auditoria" style={{ fontWeight: 600 }}>
                      Ver auditoria completa
                    </Link>
                  </p>
                </>
              ) : (
                <Vazio texto="Nenhuma ação registrada ainda." icone="ri-file-shield-2-line" />
              )
            }
          </Consulta>
        </section>
      </div>
    </>
  );
}
