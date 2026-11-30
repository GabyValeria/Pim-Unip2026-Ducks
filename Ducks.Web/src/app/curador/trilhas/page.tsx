'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { curadoriaApi } from '@/lib/api/endpoints';
import { chaves } from '@/lib/chaves';
import { dataHora, normalizar } from '@/lib/formatacao';
import { useMutacao } from '@/hooks/useMutacao';
import { CabecalhoPagina } from '@/components/layout/CabecalhoPagina';
import { Consulta, Vazio } from '@/components/ui/Estado';
import { Confirmacao } from '@/components/ui/Dialogo';
import { SeloStatus } from '@/components/ui/Selo';
import { FormTrilha, type DadosTrilha } from '@/components/curadoria/FormTrilha';
import type { Trilha } from '@/types/api';

function ListaTrilhas() {
  const params = useSearchParams();
  const router = useRouter();
  const trilhas = useQuery({ queryKey: chaves.curadoria.trilhas, queryFn: curadoriaApi.trilhas });
  const materias = useQuery({ queryKey: chaves.curadoria.materias, queryFn: curadoriaApi.materias });
  const [busca, setBusca] = useState('');
  const [status, setStatus] = useState(params.get('status') ?? '');
  const [materia, setMateria] = useState('');
  const [form, setForm] = useState<DadosTrilha | null | undefined>(params.get('nova') ? null : undefined);
  const [excluir, setExcluir] = useState<Trilha | null>(null);

  const nomeMateria = useMemo(() => new Map(materias.data?.map((m) => [m.materiaID, m.nomeMateria]) ?? []), [materias.data]);
  const enviar = useMutacao((id: number) => curadoriaApi.enviarParaRevisao('trilhas', id), {
    sucesso: 'Trilha enviada para a moderação.',
    invalidar: [chaves.curadoria.tudo, chaves.moderacao.tudo, chaves.notificacoes]
  });
  const remover = useMutacao((id: number) => curadoriaApi.excluirTrilha(id), {
    sucesso: 'Trilha excluída.',
    invalidar: [chaves.curadoria.tudo, chaves.aluno.tudo],
    aoConcluir: () => setExcluir(null)
  });

  function fecharForm() {
    setForm(undefined);
    if (params.get('nova')) router.replace('/curador/trilhas');
  }

  return (
    <>
      <title>Trilhas e Aulas | Ducks</title>
      <CabecalhoPagina
        titulo="Trilhas e Aulas"
        descricao="Crie trilhas, organize módulos e aulas e envie para a moderação."
        acoes={
          <button type="button" className="btn btn-pequeno" onClick={() => setForm(null)}>
            <i className="ri-add-line" aria-hidden="true" /> Nova trilha
          </button>
        }
      />
      <div className="filtros" role="search">
        <div className="campo">
          <label htmlFor="busca-trilha">Buscar</label>
          <input id="busca-trilha" type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Nome da trilha" />
        </div>
        <div className="campo">
          <label htmlFor="status-trilha">Status</label>
          <select id="status-trilha" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">Todos</option>
            <option value="RASCUNHO">Rascunho</option>
            <option value="PENDENTE">Em revisão</option>
            <option value="APROVADO">Publicado</option>
            <option value="REJEITADO">Correção pedida</option>
            <option value="REMOVIDO">Removido</option>
          </select>
        </div>
        <div className="campo">
          <label htmlFor="materia-trilha">Categoria</label>
          <select id="materia-trilha" value={materia} onChange={(e) => setMateria(e.target.value)}>
            <option value="">Todas</option>
            {materias.data?.map((m) => (
              <option key={m.materiaID} value={m.materiaID}>
                {m.nomeMateria}
              </option>
            ))}
          </select>
        </div>
      </div>

      <section className="table-card">
        <Consulta consulta={trilhas}>
          {(lista) => {
            const filtradas = lista.filter(
              (t) => (!status || t.status === status) && (!materia || String(t.materiaID) === materia) && (!busca.trim() || normalizar(t.nomeTrilha).includes(normalizar(busca)))
            );
            if (!lista.length)
              return (
                <Vazio texto="Nenhuma trilha cadastrada ainda." icone="ri-book-open-line">
                  <button type="button" className="btn btn-pequeno" onClick={() => setForm(null)}>
                    Criar a primeira trilha
                  </button>
                </Vazio>
              );
            if (!filtradas.length) return <Vazio texto="Nenhuma trilha encontrada com esses filtros." icone="ri-search-line" />;
            return (
              <>
                <table className="modern-table tabela-rotulada">
                  <thead>
                    <tr>
                      <th scope="col">Trilha</th>
                      <th scope="col">Categoria</th>
                      <th scope="col">Atualizada</th>
                      <th scope="col">Status</th>
                      <th scope="col">Ações</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtradas.map((t) => (
                      <tr key={t.trilhaID}>
                        <td data-label="Trilha" className="texto-curto">
                          <Link href={`/curador/trilhas/${t.trilhaID}`} style={{ fontWeight: 600 }}>
                            {t.nomeTrilha}
                          </Link>
                        </td>
                        <td data-label="Categoria">{nomeMateria.get(t.materiaID) ?? `Categoria ${t.materiaID}`}</td>
                        <td data-label="Atualizada">{dataHora(t.atualizadoEm)}</td>
                        <td data-label="Status">
                          <SeloStatus status={t.status} />
                        </td>
                        <td data-label="Ações">
                          <div className="acoes-linha">
                            <Link href={`/curador/trilhas/${t.trilhaID}`} className="btn-action btn-read" style={{ textDecoration: 'none' }}>
                              Módulos e aulas
                            </Link>
                            <button type="button" className="btn-action btn-edit" onClick={() => setForm(t)}>
                              Editar
                            </button>
                            {(t.status === 'RASCUNHO' || t.status === 'REJEITADO') && (
                              <button type="button" className="btn-action btn-approve" onClick={() => enviar.mutate(t.trilhaID)} disabled={enviar.isPending}>
                                Enviar para revisão
                              </button>
                            )}
                            <button type="button" className="btn-action btn-reject" onClick={() => setExcluir(t)}>
                              Excluir
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="muted" style={{ marginTop: 14 }}>
                  {filtradas.length} de {lista.length} trilha(s).
                </p>
              </>
            );
          }}
        </Consulta>
      </section>

      <FormTrilha aberto={form !== undefined} inicial={form} aoFechar={fecharForm} aoSalvar={(id) => !form && router.push(`/curador/trilhas/${id}`)} />
      <Confirmacao
        aberto={!!excluir}
        titulo="Excluir trilha?"
        mensagem={
          <p>
            A trilha <strong>{excluir?.nomeTrilha}</strong> será apagada. Se já houver alunos matriculados ou módulos ligados a ela, a API pode recusar a exclusão.
          </p>
        }
        textoConfirmar="Excluir"
        perigo
        ocupado={remover.isPending}
        aoConfirmar={() => excluir && remover.mutate(excluir.trilhaID)}
        aoCancelar={() => setExcluir(null)}
      />
    </>
  );
}

export default function PaginaTrilhasCurador() {
  return (
    <Suspense>
      <ListaTrilhas />
    </Suspense>
  );
}
