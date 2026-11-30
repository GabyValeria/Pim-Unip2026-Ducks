'use client';

import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { curadoriaApi } from '@/lib/api/endpoints';
import { chaves } from '@/lib/chaves';
import { dataHora } from '@/lib/formatacao';
import { CabecalhoPagina } from '@/components/layout/CabecalhoPagina';
import { Consulta, Vazio } from '@/components/ui/Estado';
import { SeloStatus } from '@/components/ui/Selo';
import type { StatusConteudo } from '@/types/api';

const STATUS: StatusConteudo[] = ['RASCUNHO', 'PENDENTE', 'APROVADO', 'REJEITADO'];

/** Painel do Curador (curador.html): situação do conteúdo da equipe por status e últimas trilhas alteradas. */
export default function PainelCurador() {
  const trilhas = useQuery({ queryKey: chaves.curadoria.trilhas, queryFn: curadoriaApi.trilhas });
  const questoes = useQuery({
    queryKey: [...chaves.curadoria.questoes, 'contagem'],
    queryFn: async () => Object.fromEntries(await Promise.all(STATUS.map(async (s) => [s, (await curadoriaApi.questoes({ status: s, pageSize: 1 })).total] as const)))
  });
  const simulados = useQuery({
    queryKey: [...chaves.curadoria.simulados, 'contagem'],
    queryFn: async () => Object.fromEntries(await Promise.all(STATUS.map(async (s) => [s, (await curadoriaApi.simulados({ status: s, pageSize: 1 })).total] as const)))
  });

  const contar = (s: StatusConteudo) => trilhas.data?.filter((t) => t.status === s).length ?? 0;
  const rejeitados = contar('REJEITADO') + (questoes.data?.REJEITADO ?? 0) + (simulados.data?.REJEITADO ?? 0);

  return (
    <>
      <title>Painel do Curador | Ducks</title>
      <CabecalhoPagina
        titulo="Painel do Curador"
        descricao="Gerencie e crie novos materiais de aprendizado."
        acoes={
          <>
            <Link href="/curador/trilhas?nova=1" className="btn btn-pequeno">
              <i className="ri-add-line" aria-hidden="true" /> Nova trilha
            </Link>
            <Link href="/curador/questoes?nova=1" className="botao-secundario" style={{ textDecoration: 'none' }}>
              <i className="ri-add-line" aria-hidden="true" /> Nova questão
            </Link>
          </>
        }
      />

      <Consulta consulta={trilhas}>
        {() => (
          <section className="admin-grid" aria-label="Resumo">
            <div className="admin-card">
              <p>Trilhas publicadas</p>
              <h3>{contar('APROVADO')}</h3>
              <span className="stat-tag success">Visíveis para os alunos</span>
            </div>
            <div className="admin-card">
              <p>Trilhas em revisão</p>
              <h3>{contar('PENDENTE')}</h3>
              <span className="stat-tag warning">Com o moderador</span>
            </div>
            <div className="admin-card">
              <p>Rascunhos</p>
              <h3>{contar('RASCUNHO')}</h3>
              <span className="stat-tag primary">Ainda não enviados</span>
            </div>
            <div className="admin-card">
              <p>Correções pedidas</p>
              <h3>{rejeitados}</h3>
              <span className="stat-tag danger">Trilhas, questões e simulados</span>
            </div>
          </section>
        )}
      </Consulta>

      <div className="grade-2 secao">
        <section className="table-card">
          <h2 style={{ fontSize: '1.2rem' }}>Banco de questões</h2>
          <Consulta consulta={questoes}>
            {(q) => (
              <ul style={{ listStyle: 'none', padding: 0, marginTop: 12 }}>
                {STATUS.map((s) => (
                  <li key={s} className="activity-item">
                    <SeloStatus status={s} />
                    <Link href={`/curador/questoes?status=${s}`} style={{ fontWeight: 700 }}>
                      {q[s]} questão(ões)
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Consulta>
        </section>
        <section className="table-card">
          <h2 style={{ fontSize: '1.2rem' }}>Simulados</h2>
          <Consulta consulta={simulados}>
            {(q) => (
              <ul style={{ listStyle: 'none', padding: 0, marginTop: 12 }}>
                {STATUS.map((s) => (
                  <li key={s} className="activity-item">
                    <SeloStatus status={s} />
                    <Link href={`/curador/simulados?status=${s}`} style={{ fontWeight: 700 }}>
                      {q[s]} simulado(s)
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Consulta>
        </section>
      </div>

      <section className="table-card secao">
        <h2 style={{ fontSize: '1.2rem' }}>Trilhas alteradas recentemente</h2>
        <p className="muted">Conteúdo de toda a equipe de curadoria.</p>
        <Consulta consulta={trilhas}>
          {(lista) =>
            lista.length ? (
              <table className="modern-table tabela-rotulada">
                <thead>
                  <tr>
                    <th scope="col">Trilha</th>
                    <th scope="col">Última atualização</th>
                    <th scope="col">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {[...lista]
                    .sort((a, b) => b.atualizadoEm.localeCompare(a.atualizadoEm))
                    .slice(0, 8)
                    .map((t) => (
                      <tr key={t.trilhaID}>
                        <td data-label="Trilha">
                          <Link href={`/curador/trilhas/${t.trilhaID}`} style={{ fontWeight: 600 }}>
                            {t.nomeTrilha}
                          </Link>
                        </td>
                        <td data-label="Última atualização">{dataHora(t.atualizadoEm)}</td>
                        <td data-label="Status">
                          <SeloStatus status={t.status} />
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            ) : (
              <Vazio texto="Nenhuma trilha cadastrada ainda." icone="ri-book-open-line">
                <Link href="/curador/trilhas?nova=1" className="btn btn-pequeno">
                  Criar a primeira trilha
                </Link>
              </Vazio>
            )
          }
        </Consulta>
      </section>
    </>
  );
}
