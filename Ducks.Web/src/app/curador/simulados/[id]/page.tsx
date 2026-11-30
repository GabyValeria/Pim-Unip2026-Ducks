'use client';

import { notFound, useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { curadoriaApi } from '@/lib/api/endpoints';
import { chaves } from '@/lib/chaves';
import { dataHora } from '@/lib/formatacao';
import { regras } from '@/lib/validacao';
import { useIdRota } from '@/hooks/useIdRota';
import { useDebounce } from '@/hooks/useDebounce';
import { useMutacao } from '@/hooks/useMutacao';
import { CabecalhoPagina } from '@/components/layout/CabecalhoPagina';
import { Consulta, Vazio } from '@/components/ui/Estado';
import { Confirmacao, Dialogo } from '@/components/ui/Dialogo';
import { CampoSelecao, CampoTexto } from '@/components/ui/Campo';
import { Paginacao } from '@/components/ui/Paginacao';
import { NOME_DIFICULDADE, SeloStatus } from '@/components/ui/Selo';
import { FormSimulado } from '@/components/curadoria/FormSimulado';
import { ApiError } from '@/lib/api/erros';
import type { Simulado } from '@/types/api';

/** Editor do simulado: regras, questões (escolher, ordenar, sortear) e envio para revisão. */
export default function EditorSimulado() {
  const id = useIdRota();
  const router = useRouter();
  const simulado = useQuery({ queryKey: chaves.curadoria.simulado(id), queryFn: () => curadoriaApi.simulado(id), enabled: !Number.isNaN(id) });
  const [editar, setEditar] = useState(false);
  const [adicionar, setAdicionar] = useState(false);
  const [sortear, setSortear] = useState(false);
  const [excluir, setExcluir] = useState(false);
  const invalidar = [chaves.curadoria.tudo, chaves.aluno.simulados, chaves.moderacao.tudo, chaves.notificacoes];

  const definir = useMutacao((ids: number[]) => curadoriaApi.definirQuestoes(id, ids), { sucesso: 'Questões do simulado atualizadas.', invalidar });
  const enviar = useMutacao(() => curadoriaApi.enviarParaRevisao('simulados', id), { sucesso: 'Simulado enviado para a moderação.', invalidar });
  const remover = useMutacao(() => curadoriaApi.excluirSimulado(id), { sucesso: 'Simulado excluído.', invalidar, aoConcluir: () => router.replace('/curador/simulados') });

  if (Number.isNaN(id) || (simulado.error instanceof ApiError && simulado.error.status === 404)) notFound();

  return (
    <Consulta consulta={simulado}>
      {(s) => {
        const questoes = [...s.questoes].sort((a, b) => a.ordem - b.ordem);
        const ids = questoes.map((q) => q.questaoID);
        const mover = (i: number, d: -1 | 1) => {
          const c = [...ids];
          [c[i], c[i + d]] = [c[i + d], c[i]];
          definir.mutate(c);
        };
        return (
          <>
            <title>{`${s.titulo} | Curadoria | Ducks`}</title>
            <CabecalhoPagina
              voltar={{ href: '/curador/simulados', texto: 'Voltar para Simulados' }}
              titulo={s.titulo}
              descricao={s.descricao || 'Sem descrição.'}
              acoes={
                <>
                  <SeloStatus status={s.status} />
                  <button type="button" className="botao-secundario" onClick={() => setEditar(true)}>
                    <i className="ri-edit-line" aria-hidden="true" /> Editar regras
                  </button>
                  {(s.status === 'RASCUNHO' || s.status === 'REJEITADO') && (
                    <button type="button" className="botao-primario" onClick={() => enviar.mutate()} disabled={enviar.isPending || !questoes.length} title={!questoes.length ? 'Adicione questões antes de enviar' : undefined}>
                      Enviar para revisão
                    </button>
                  )}
                  <button type="button" className="botao-perigo" onClick={() => setExcluir(true)}>
                    Excluir
                  </button>
                </>
              }
            />
            <section className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))' }} aria-label="Regras do simulado">
              <div className="stat-card"><p>Questões</p><h2 style={{ fontSize: '1.5rem' }}>{questoes.length} / {s.numeroQuestoes}</h2></div>
              <div className="stat-card"><p>Tempo</p><h2 style={{ fontSize: '1.5rem' }}>{s.tempoLimiteMinutos ? `${s.tempoLimiteMinutos} min` : 'Livre'}</h2></div>
              <div className="stat-card"><p>Tentativas</p><h2 style={{ fontSize: '1.5rem' }}>{s.maxTentativas ?? 'Ilimitadas'}</h2></div>
              <div className="stat-card"><p>Aprovação</p><h2 style={{ fontSize: '1.5rem' }}>{s.notaMinimaAprovacao}%</h2></div>
              <div className="stat-card"><p>Recompensa</p><h2 style={{ fontSize: '1.5rem' }}>{s.recompensaXP} XP</h2></div>
            </section>
            <p className="muted">
              {s.totalTentativas} tentativa(s) de alunos · atualizado em {dataHora(s.atualizadoEm)}
            </p>

            <section className="table-card secao">
              <div className="cabecalho-pagina" style={{ marginBottom: 8 }}>
                <h2 style={{ fontSize: '1.2rem' }}>Questões do simulado</h2>
                <div className="acoes-linha">
                  <button type="button" className="btn-action btn-add" onClick={() => setAdicionar(true)}>
                    <i className="ri-add-line" aria-hidden="true" /> Escolher questões
                  </button>
                  <button type="button" className="btn-action btn-edit" onClick={() => setSortear(true)}>
                    <i className="ri-shuffle-line" aria-hidden="true" /> Sortear do banco
                  </button>
                </div>
              </div>
              {questoes.length ? (
                <table className="modern-table tabela-rotulada">
                  <thead>
                    <tr>
                      <th scope="col">Nº</th>
                      <th scope="col">Enunciado</th>
                      <th scope="col">Dificuldade</th>
                      <th scope="col">Status</th>
                      <th scope="col">Ações</th>
                    </tr>
                  </thead>
                  <tbody>
                    {questoes.map((q, i) => (
                      <tr key={q.questaoID}>
                        <td data-label="Nº">{i + 1}</td>
                        <td data-label="Enunciado" className="texto-curto">
                          {q.enunciado.length > 140 ? `${q.enunciado.slice(0, 140)}…` : q.enunciado}
                        </td>
                        <td data-label="Dificuldade">{NOME_DIFICULDADE[q.dificuldade] ?? q.dificuldade}</td>
                        <td data-label="Status">
                          <SeloStatus status={q.status} />
                        </td>
                        <td data-label="Ações">
                          <div className="acoes-linha">
                            <button type="button" className="btn-action btn-read" aria-label={`Subir questão ${i + 1}`} disabled={i === 0 || definir.isPending} onClick={() => mover(i, -1)}>
                              <i className="ri-arrow-up-line" aria-hidden="true" />
                            </button>
                            <button type="button" className="btn-action btn-read" aria-label={`Descer questão ${i + 1}`} disabled={i === questoes.length - 1 || definir.isPending} onClick={() => mover(i, 1)}>
                              <i className="ri-arrow-down-line" aria-hidden="true" />
                            </button>
                            <button type="button" className="btn-action btn-reject" disabled={definir.isPending || questoes.length === 1} title={questoes.length === 1 ? 'O simulado precisa de pelo menos uma questão' : undefined} onClick={() => definir.mutate(ids.filter((x) => x !== q.questaoID))}>
                              Retirar
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <Vazio texto="Este simulado ainda não tem questões. Escolha no banco ou sorteie." icone="ri-question-answer-line" />
              )}
            </section>

            {editar && <FormSimulado simulado={s} aoFechar={() => setEditar(false)} />}
            {adicionar && <EscolherQuestoes simulado={s} atuais={ids} aoFechar={() => setAdicionar(false)} />}
            {sortear && <SortearQuestoes simulado={s} aoFechar={() => setSortear(false)} />}
            <Confirmacao
              aberto={excluir}
              titulo="Excluir simulado?"
              mensagem={<p>Se já houver tentativas de alunos, a API recusa e é preciso pedir a remoção à moderação.</p>}
              textoConfirmar="Excluir"
              perigo
              ocupado={remover.isPending}
              aoConfirmar={() => remover.mutate()}
              aoCancelar={() => setExcluir(false)}
            />
          </>
        );
      }}
    </Consulta>
  );
}

function EscolherQuestoes({ simulado, atuais, aoFechar }: { simulado: Simulado; atuais: number[]; aoFechar: () => void }) {
  const [busca, setBusca] = useState('');
  const [pagina, setPagina] = useState(1);
  const [soTrilha, setSoTrilha] = useState(!!simulado.trilhaID);
  const [marcadas, setMarcadas] = useState<number[]>([]);
  const termo = useDebounce(busca.trim(), 350);
  const filtro = { status: 'APROVADO', busca: termo || undefined, trilhaID: soTrilha && simulado.trilhaID ? simulado.trilhaID : undefined, page: pagina, pageSize: 10 };
  const lista = useQuery({ queryKey: [...chaves.curadoria.questoes, 'escolher', filtro], queryFn: () => curadoriaApi.questoes(filtro), placeholderData: keepPreviousData });
  const definir = useMutacao(() => curadoriaApi.definirQuestoes(simulado.provaID, [...atuais, ...marcadas]), {
    sucesso: 'Questões adicionadas.',
    invalidar: [chaves.curadoria.tudo, chaves.aluno.simulados],
    aoConcluir: aoFechar
  });
  const alternar = (id: number) => setMarcadas((m) => (m.includes(id) ? m.filter((x) => x !== id) : [...m, id]));

  return (
    <Dialogo aberto largo aoFechar={aoFechar} titulo="Escolher questões" descricao="Só questões aprovadas pela moderação podem entrar no simulado.">
      <div className="filtros">
        <div className="campo">
          <label htmlFor="busca-escolher">Buscar no enunciado</label>
          <input id="busca-escolher" type="search" value={busca} onChange={(e) => { setBusca(e.target.value); setPagina(1); }} />
        </div>
        {simulado.trilhaID && (
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 600 }}>
            <input type="checkbox" checked={soTrilha} onChange={(e) => { setSoTrilha(e.target.checked); setPagina(1); }} /> Só da trilha do simulado
          </label>
        )}
      </div>
      <Consulta consulta={lista}>
        {(r) =>
          r.items.length ? (
            <>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                {r.items.map((q) => {
                  const ja = atuais.includes(q.questaoID);
                  return (
                    <li key={q.questaoID} className="alt-card" style={{ marginBottom: 8 }}>
                      <label style={{ display: 'flex', gap: 10, alignItems: 'flex-start', cursor: ja ? 'default' : 'pointer' }}>
                        <input type="checkbox" checked={ja || marcadas.includes(q.questaoID)} disabled={ja} onChange={() => alternar(q.questaoID)} style={{ marginTop: 4 }} />
                        <span>
                          {q.enunciado.length > 200 ? `${q.enunciado.slice(0, 200)}…` : q.enunciado}
                          <br />
                          <small className="muted">
                            {NOME_DIFICULDADE[q.dificuldade]}
                            {q.assunto && ` · ${q.assunto}`}
                            {ja && ' · já está no simulado'}
                          </small>
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
              <Paginacao pagina={r.page} tamanho={r.pageSize} total={r.total} aoMudar={setPagina} />
            </>
          ) : (
            <Vazio texto="Nenhuma questão aprovada encontrada. Crie questões e envie para a moderação." icone="ri-question-answer-line" />
          )
        }
      </Consulta>
      <div className="dialogo-acoes">
        <button type="button" className="botao-secundario" onClick={aoFechar} disabled={definir.isPending}>
          Cancelar
        </button>
        <button type="button" className="botao-primario" onClick={() => definir.mutate()} disabled={!marcadas.length || definir.isPending} aria-busy={definir.isPending}>
          {definir.isPending ? 'Salvando...' : `Adicionar ${marcadas.length || ''} questão(ões)`}
        </button>
      </div>
    </Dialogo>
  );
}

function SortearQuestoes({ simulado, aoFechar }: { simulado: Simulado; aoFechar: () => void }) {
  const [quantidade, setQuantidade] = useState(String(simulado.numeroQuestoes));
  const [dificuldade, setDificuldade] = useState('');
  const [assunto, setAssunto] = useState('');
  const [substituir, setSubstituir] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const sortear = useMutacao(
    () => curadoriaApi.sortearQuestoes(simulado.provaID, { quantidade: Number(quantidade), dificuldade: dificuldade || null, assunto: assunto.trim() || null, substituirAtuais: substituir }),
    { sucesso: (s) => `${s.questoes.length} questão(ões) no simulado.`, invalidar: [chaves.curadoria.tudo, chaves.aluno.simulados], aoConcluir: aoFechar }
  );
  function enviar(e: FormEvent) {
    e.preventDefault();
    const msg = regras.inteiro(quantidade, 1, 200);
    setErro(msg);
    if (!msg) sortear.mutate();
  }
  return (
    <Dialogo aberto aoFechar={aoFechar} titulo="Sortear questões" descricao={`Sorteia questões aprovadas${simulado.trilhaID ? ' da trilha do simulado' : ''}.`}>
      <form onSubmit={enviar} noValidate>
        <CampoTexto rotulo="Quantidade" type="number" min={1} max={200} value={quantidade} onChange={(e) => setQuantidade(e.target.value)} erro={erro} />
        <CampoSelecao rotulo="Dificuldade" value={dificuldade} onChange={(e) => setDificuldade(e.target.value)}>
          <option value="">Qualquer</option>
          <option value="FACIL">Fácil</option>
          <option value="MEDIO">Médio</option>
          <option value="DIFICIL">Difícil</option>
        </CampoSelecao>
        <CampoTexto rotulo="Assunto (opcional)" value={assunto} onChange={(e) => setAssunto(e.target.value)} maxLength={150} />
        <div className="form-group">
          <label className="correta">
            <input type="checkbox" checked={substituir} onChange={(e) => setSubstituir(e.target.checked)} /> Substituir as questões atuais (desmarcado = acrescentar ao final)
          </label>
        </div>
        <div className="dialogo-acoes">
          <button type="button" className="botao-secundario" onClick={aoFechar} disabled={sortear.isPending}>
            Cancelar
          </button>
          <button type="submit" className="botao-primario" disabled={sortear.isPending} aria-busy={sortear.isPending}>
            {sortear.isPending ? 'Sorteando...' : 'Sortear'}
          </button>
        </div>
      </form>
    </Dialogo>
  );
}
