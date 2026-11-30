'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { moderacaoApi } from '@/lib/api/endpoints';
import { chaves } from '@/lib/chaves';
import { dataHora, percentual } from '@/lib/formatacao';
import { CabecalhoPagina } from '@/components/layout/CabecalhoPagina';
import { Consulta, Vazio } from '@/components/ui/Estado';
import { NOME_ACAO, NOME_TIPO } from '@/components/ui/Selo';
import { rotaRevisao } from '@/components/moderacao/rotas';

/** Painel do Moderador (moderador.html): fila, aprovações, índice de qualidade e últimas ações. */
export default function PainelModerador() {
  const pendentes = useQuery({ queryKey: [...chaves.moderacao.pendentes, 'resumo'], queryFn: () => moderacaoApi.pendentes({ pageSize: 5 }) });
  const totais = useQuery({
    queryKey: [...chaves.moderacao.historico, 'totais'],
    queryFn: async () => {
      const [aprovados, rejeitados, removidos] = await Promise.all(['APROVADO', 'REJEITADO', 'REMOVIDO'].map((acao) => moderacaoApi.historico({ acao, pageSize: 1 }).then((r) => r.total)));
      return { aprovados, rejeitados, removidos };
    }
  });
  const ultimas = useQuery({ queryKey: [...chaves.moderacao.historico, 'ultimas'], queryFn: () => moderacaoApi.historico({ pageSize: 8 }) });
  const decididos = totais.data ? totais.data.aprovados + totais.data.rejeitados : 0;

  return (
    <>
      <title>Painel do Moderador | Ducks</title>
      <CabecalhoPagina
        titulo="Painel do Moderador"
        descricao="Gestão de qualidade e validação de conteúdos."
        acoes={
          <Link href="/moderador/fila" className="btn btn-pequeno">
            <i className="ri-check-double-line" aria-hidden="true" /> Validar conteúdo
          </Link>
        }
      />
      <section className="admin-grid" aria-label="Resumo">
        <div className="admin-card">
          <p>Pendentes de revisão</p>
          <h3>{pendentes.data?.total ?? '—'}</h3>
          <span className="stat-tag warning">Aguardando você</span>
        </div>
        <div className="admin-card">
          <p>Conteúdos aprovados</p>
          <h3>{totais.data?.aprovados ?? '—'}</h3>
          <span className="stat-tag success">Total de aprovações</span>
        </div>
        <div className="admin-card">
          <p>Índice de qualidade</p>
          <h3>{totais.data ? (decididos ? percentual((totais.data.aprovados / decididos) * 100) : '—') : '—'}</h3>
          <span className="stat-tag primary">Aprovados sem correção pedida</span>
        </div>
      </section>
      {(pendentes.isError || totais.isError) && <p className="muted">Parte dos números não pôde ser carregada.</p>}

      <div className="grade-2 secao">
        <section className="table-card">
          <h2 style={{ fontSize: '1.2rem' }}>Próximos da fila</h2>
          <Consulta consulta={pendentes}>
            {(r) =>
              r.items.length ? (
                <ul style={{ listStyle: 'none', padding: 0, marginTop: 10 }}>
                  {r.items.map((i) => (
                    <li key={`${i.tipo}-${i.conteudoID}`} className="activity-item">
                      <span>
                        <strong style={{ color: 'var(--dark)' }}>{i.titulo}</strong>
                        <br />
                        <small className="muted">
                          {NOME_TIPO[i.tipo]} · enviado em {dataHora(i.enviadoEm)}
                        </small>
                      </span>
                      <Link href={rotaRevisao(i.tipo, i.conteudoID)} className="btn-action btn-read" style={{ textDecoration: 'none' }}>
                        Revisar
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <Vazio texto="Fila vazia. Nenhum conteúdo aguardando revisão." icone="ri-check-double-line" />
              )
            }
          </Consulta>
        </section>
        <section className="table-card">
          <h2 style={{ fontSize: '1.2rem' }}>Últimas ações de moderação</h2>
          <Consulta consulta={ultimas}>
            {(r) =>
              r.items.length ? (
                <table className="modern-table tabela-rotulada">
                  <thead>
                    <tr>
                      <th scope="col">Conteúdo</th>
                      <th scope="col">Ação</th>
                      <th scope="col">Data</th>
                    </tr>
                  </thead>
                  <tbody>
                    {r.items.map((h) => (
                      <tr key={h.revisaoID}>
                        <td data-label="Conteúdo">
                          {NOME_TIPO[h.tipo]} nº {h.conteudoID}
                        </td>
                        <td data-label="Ação">
                          {NOME_ACAO[h.acao] ?? h.acao}
                          {h.nomeUsuario && <small className="muted"> · {h.nomeUsuario}</small>}
                        </td>
                        <td data-label="Data">{dataHora(h.criadoEm)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <Vazio texto="Nenhuma ação registrada ainda." icone="ri-history-line" />
              )
            }
          </Consulta>
        </section>
      </div>
    </>
  );
}
