'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { curadoriaApi } from '@/lib/api/endpoints';
import { chaves } from '@/lib/chaves';
import { dataHora } from '@/lib/formatacao';
import { useDebounce } from '@/hooks/useDebounce';
import { CabecalhoPagina } from '@/components/layout/CabecalhoPagina';
import { Consulta, Vazio } from '@/components/ui/Estado';
import { Paginacao } from '@/components/ui/Paginacao';
import { SeloStatus } from '@/components/ui/Selo';
import { FormSimulado } from '@/components/curadoria/FormSimulado';

function ListaSimulados() {
  const params = useSearchParams();
  const router = useRouter();
  const [busca, setBusca] = useState('');
  const [status, setStatus] = useState(params.get('status') ?? '');
  const [trilha, setTrilha] = useState('');
  const [pagina, setPagina] = useState(1);
  const [novo, setNovo] = useState(false);
  const termo = useDebounce(busca.trim(), 350);
  const trilhas = useQuery({ queryKey: chaves.curadoria.trilhas, queryFn: curadoriaApi.trilhas });
  const filtro = { busca: termo || undefined, status: status || undefined, trilhaID: trilha ? Number(trilha) : undefined, page: pagina, pageSize: 15 };
  const simulados = useQuery({ queryKey: [...chaves.curadoria.simulados, filtro], queryFn: () => curadoriaApi.simulados(filtro), placeholderData: keepPreviousData });
  const nomeTrilha = (id?: number | null) => (id ? (trilhas.data?.find((t) => t.trilhaID === id)?.nomeTrilha ?? `Trilha ${id}`) : 'Geral');

  return (
    <>
      <title>Simulados | Curadoria | Ducks</title>
      <CabecalhoPagina
        titulo="Simulados e Provas"
        descricao="Monte simulados com questões aprovadas do banco e envie para a moderação."
        acoes={
          <button type="button" className="btn btn-pequeno" onClick={() => setNovo(true)}>
            <i className="ri-add-line" aria-hidden="true" /> Novo simulado
          </button>
        }
      />
      <div className="filtros" role="search">
        <div className="campo">
          <label htmlFor="busca-simulado">Buscar</label>
          <input id="busca-simulado" type="search" value={busca} onChange={(e) => { setBusca(e.target.value); setPagina(1); }} />
        </div>
        <div className="campo">
          <label htmlFor="status-simulado">Status</label>
          <select id="status-simulado" value={status} onChange={(e) => { setStatus(e.target.value); setPagina(1); }}>
            <option value="">Todos</option>
            <option value="RASCUNHO">Rascunho</option>
            <option value="PENDENTE">Em revisão</option>
            <option value="APROVADO">Publicado</option>
            <option value="REJEITADO">Correção pedida</option>
            <option value="REMOVIDO">Removido</option>
          </select>
        </div>
        <div className="campo">
          <label htmlFor="trilha-simulado">Trilha</label>
          <select id="trilha-simulado" value={trilha} onChange={(e) => { setTrilha(e.target.value); setPagina(1); }}>
            <option value="">Todas</option>
            {trilhas.data?.map((t) => (
              <option key={t.trilhaID} value={t.trilhaID}>
                {t.nomeTrilha}
              </option>
            ))}
          </select>
        </div>
      </div>
      <section className="table-card">
        <Consulta consulta={simulados}>
          {(r) =>
            r.items.length ? (
              <>
                <table className="modern-table tabela-rotulada">
                  <thead>
                    <tr>
                      <th scope="col">Simulado</th>
                      <th scope="col">Trilha</th>
                      <th scope="col">Questões</th>
                      <th scope="col">Tentativas</th>
                      <th scope="col">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {r.items.map((s) => (
                      <tr key={s.provaID}>
                        <td data-label="Simulado" className="texto-curto">
                          <Link href={`/curador/simulados/${s.provaID}`} style={{ fontWeight: 600 }}>
                            {s.titulo}
                          </Link>
                          <br />
                          <small className="muted">Atualizado em {dataHora(s.atualizadoEm)}</small>
                        </td>
                        <td data-label="Trilha">{nomeTrilha(s.trilhaID)}</td>
                        <td data-label="Questões">{s.questoes.length || s.numeroQuestoes}</td>
                        <td data-label="Tentativas">{s.totalTentativas}</td>
                        <td data-label="Status">
                          <SeloStatus status={s.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <Paginacao pagina={r.page} tamanho={r.pageSize} total={r.total} aoMudar={setPagina} />
              </>
            ) : (
              <Vazio texto={termo || status || trilha ? 'Nenhum simulado com esses filtros.' : 'Nenhum simulado cadastrado ainda.'} icone="ri-file-list-3-line" />
            )
          }
        </Consulta>
      </section>
      {novo && <FormSimulado aoFechar={() => setNovo(false)} aoSalvar={(s) => router.push(`/curador/simulados/${s.provaID}`)} />}
    </>
  );
}

export default function PaginaSimuladosCurador() {
  return (
    <Suspense>
      <ListaSimulados />
    </Suspense>
  );
}
