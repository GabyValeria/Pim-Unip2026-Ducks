'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { curadoriaApi } from '@/lib/api/endpoints';
import { chaves } from '@/lib/chaves';
import { dataHora } from '@/lib/formatacao';
import { useDebounce } from '@/hooks/useDebounce';
import { useMutacao } from '@/hooks/useMutacao';
import { CabecalhoPagina } from '@/components/layout/CabecalhoPagina';
import { Consulta, Vazio } from '@/components/ui/Estado';
import { Confirmacao } from '@/components/ui/Dialogo';
import { Paginacao } from '@/components/ui/Paginacao';
import { NOME_DIFICULDADE, SeloStatus } from '@/components/ui/Selo';
import { FormQuestao } from '@/components/curadoria/FormQuestao';
import type { Questao } from '@/types/api';

function BancoQuestoes() {
  const params = useSearchParams();
  const router = useRouter();
  const [busca, setBusca] = useState('');
  const [status, setStatus] = useState(params.get('status') ?? '');
  const [dificuldade, setDificuldade] = useState('');
  const [trilha, setTrilha] = useState('');
  const [pagina, setPagina] = useState(1);
  const [form, setForm] = useState<Questao | null | undefined>(params.get('nova') ? null : undefined);
  const [excluir, setExcluir] = useState<Questao | null>(null);
  const termo = useDebounce(busca.trim(), 350);
  const trilhas = useQuery({ queryKey: chaves.curadoria.trilhas, queryFn: curadoriaApi.trilhas });
  const filtro = { busca: termo || undefined, status: status || undefined, dificuldade: dificuldade || undefined, trilhaID: trilha ? Number(trilha) : undefined, page: pagina, pageSize: 15 };
  const questoes = useQuery({ queryKey: [...chaves.curadoria.questoes, filtro], queryFn: () => curadoriaApi.questoes(filtro), placeholderData: keepPreviousData });
  const nomeTrilha = (id?: number | null) => trilhas.data?.find((t) => t.trilhaID === id)?.nomeTrilha ?? '—';

  const enviar = useMutacao((id: number) => curadoriaApi.enviarParaRevisao('questoes', id), {
    sucesso: 'Questão enviada para a moderação.',
    invalidar: [chaves.curadoria.tudo, chaves.moderacao.tudo, chaves.notificacoes]
  });
  const remover = useMutacao((id: number) => curadoriaApi.excluirQuestao(id), {
    sucesso: 'Questão excluída.',
    invalidar: [chaves.curadoria.tudo],
    aoConcluir: () => setExcluir(null)
  });
  const abrirEdicao = useMutacao((id: number) => curadoriaApi.questao(id), { aoConcluir: (q) => setForm(q) });
  const filtrar = (f: () => void) => {
    f();
    setPagina(1);
  };

  return (
    <>
      <title>Banco de Questões | Ducks</title>
      <CabecalhoPagina
        titulo="Banco de Questões"
        descricao="Questões com gabarito comentado, usadas nos simulados e provas."
        acoes={
          <button type="button" className="btn btn-pequeno" onClick={() => setForm(null)}>
            <i className="ri-add-line" aria-hidden="true" /> Nova questão
          </button>
        }
      />
      <div className="filtros" role="search">
        <div className="campo">
          <label htmlFor="busca-questao">Buscar no enunciado</label>
          <input id="busca-questao" type="search" value={busca} onChange={(e) => filtrar(() => setBusca(e.target.value))} />
        </div>
        <div className="campo">
          <label htmlFor="status-questao">Status</label>
          <select id="status-questao" value={status} onChange={(e) => filtrar(() => setStatus(e.target.value))}>
            <option value="">Todos</option>
            <option value="RASCUNHO">Rascunho</option>
            <option value="PENDENTE">Em revisão</option>
            <option value="APROVADO">Publicada</option>
            <option value="REJEITADO">Correção pedida</option>
            <option value="REMOVIDO">Removida</option>
          </select>
        </div>
        <div className="campo">
          <label htmlFor="dificuldade-questao">Dificuldade</label>
          <select id="dificuldade-questao" value={dificuldade} onChange={(e) => filtrar(() => setDificuldade(e.target.value))}>
            <option value="">Todas</option>
            <option value="FACIL">Fácil</option>
            <option value="MEDIO">Médio</option>
            <option value="DIFICIL">Difícil</option>
          </select>
        </div>
        <div className="campo">
          <label htmlFor="trilha-questao">Trilha</label>
          <select id="trilha-questao" value={trilha} onChange={(e) => filtrar(() => setTrilha(e.target.value))}>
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
        <Consulta consulta={questoes}>
          {(r) =>
            r.items.length ? (
              <>
                <table className="modern-table tabela-rotulada">
                  <thead>
                    <tr>
                      <th scope="col">Enunciado</th>
                      <th scope="col">Trilha</th>
                      <th scope="col">Dificuldade</th>
                      <th scope="col">Status</th>
                      <th scope="col">Ações</th>
                    </tr>
                  </thead>
                  <tbody>
                    {r.items.map((q) => (
                      <tr key={q.questaoID}>
                        <td data-label="Enunciado" className="texto-curto">
                          {q.enunciado.length > 140 ? `${q.enunciado.slice(0, 140)}…` : q.enunciado}
                          <br />
                          <small className="muted">
                            Atualizada em {dataHora(q.atualizadoEm)}
                            {q.tags.length > 0 && ` · ${q.tags.join(', ')}`}
                          </small>
                        </td>
                        <td data-label="Trilha">{nomeTrilha(q.trilhaID)}</td>
                        <td data-label="Dificuldade">{NOME_DIFICULDADE[q.dificuldade] ?? q.dificuldade}</td>
                        <td data-label="Status">
                          <SeloStatus status={q.status} />
                        </td>
                        <td data-label="Ações">
                          <div className="acoes-linha">
                            <button type="button" className="btn-action btn-edit" onClick={() => abrirEdicao.mutate(q.questaoID)} disabled={abrirEdicao.isPending}>
                              Editar
                            </button>
                            {(q.status === 'RASCUNHO' || q.status === 'REJEITADO') && (
                              <button type="button" className="btn-action btn-approve" onClick={() => enviar.mutate(q.questaoID)} disabled={enviar.isPending}>
                                Enviar para revisão
                              </button>
                            )}
                            <button type="button" className="btn-action btn-reject" onClick={() => setExcluir(q)}>
                              Excluir
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <Paginacao pagina={r.page} tamanho={r.pageSize} total={r.total} aoMudar={setPagina} />
              </>
            ) : (
              <Vazio texto={termo || status || dificuldade || trilha ? 'Nenhuma questão encontrada com esses filtros.' : 'Nenhuma questão cadastrada ainda.'} icone="ri-question-answer-line" />
            )
          }
        </Consulta>
      </section>

      {form !== undefined && (
        <FormQuestao
          questao={form}
          aoFechar={() => {
            setForm(undefined);
            if (params.get('nova')) router.replace('/curador/questoes');
          }}
        />
      )}
      <Confirmacao
        aberto={!!excluir}
        titulo="Excluir questão?"
        mensagem={<p>A questão será apagada. Se ela já foi respondida por alunos, a API recusa e é preciso pedir a remoção à moderação.</p>}
        textoConfirmar="Excluir"
        perigo
        ocupado={remover.isPending}
        aoConfirmar={() => excluir && remover.mutate(excluir.questaoID)}
        aoCancelar={() => setExcluir(null)}
      />
    </>
  );
}

export default function PaginaQuestoes() {
  return (
    <Suspense>
      <BancoQuestoes />
    </Suspense>
  );
}
