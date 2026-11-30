'use client';

import { notFound } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { curadoriaApi } from '@/lib/api/endpoints';
import { chaves } from '@/lib/chaves';
import { dataHora } from '@/lib/formatacao';
import { regras, temErros, validar } from '@/lib/validacao';
import { useIdRota } from '@/hooks/useIdRota';
import { useMutacao } from '@/hooks/useMutacao';
import { CabecalhoPagina } from '@/components/layout/CabecalhoPagina';
import { Consulta, Vazio } from '@/components/ui/Estado';
import { Confirmacao, Dialogo } from '@/components/ui/Dialogo';
import { CampoArea, CampoTexto } from '@/components/ui/Campo';
import { SeloStatus } from '@/components/ui/Selo';
import { FormTrilha } from '@/components/curadoria/FormTrilha';
import { ApiError } from '@/lib/api/erros';
import type { Aula, ModuloDetalhe, StatusConteudo } from '@/types/api';

type Exclusao = { tipo: 'modulo' | 'aula'; id: number; titulo: string } | null;
const podeEnviar = (s: StatusConteudo) => s === 'RASCUNHO' || s === 'REJEITADO';

/** Editor de uma trilha: dados, módulos e aulas (criar, editar, excluir, reordenar e enviar para revisão). */
export default function EditorTrilha() {
  const id = useIdRota();
  const trilha = useQuery({ queryKey: chaves.curadoria.trilha(id), queryFn: () => curadoriaApi.trilha(id), enabled: !Number.isNaN(id) });
  const [editarTrilha, setEditarTrilha] = useState(false);
  const [modulo, setModulo] = useState<Partial<ModuloDetalhe> | null>(null);
  const [aula, setAula] = useState<{ moduloID: number; aula?: Aula } | null>(null);
  const [excluir, setExcluir] = useState<Exclusao>(null);
  const invalidar = [chaves.curadoria.tudo, chaves.aluno.tudo, chaves.moderacao.tudo, chaves.notificacoes];

  const enviar = useMutacao(({ tipo, id: conteudo }: { tipo: 'trilhas' | 'modulos' | 'aulas'; id: number }) => curadoriaApi.enviarParaRevisao(tipo, conteudo), {
    sucesso: 'Enviado para a moderação.',
    invalidar
  });
  const reordenarModulos = useMutacao((ids: number[]) => curadoriaApi.reordenarModulos(id, ids), { sucesso: 'Ordem dos módulos atualizada.', invalidar });
  const reordenarAulas = useMutacao(({ moduloID, ids }: { moduloID: number; ids: number[] }) => curadoriaApi.reordenarAulas(moduloID, ids), {
    sucesso: 'Ordem das aulas atualizada.',
    invalidar
  });
  const remover = useMutacao((e: NonNullable<Exclusao>) => (e.tipo === 'modulo' ? curadoriaApi.excluirModulo(e.id) : curadoriaApi.excluirAula(e.id)), {
    sucesso: 'Excluído.',
    invalidar,
    aoConcluir: () => setExcluir(null)
  });

  if (Number.isNaN(id) || (trilha.error instanceof ApiError && trilha.error.status === 404)) notFound();

  const mover = <T,>(lista: T[], i: number, d: -1 | 1) => {
    const copia = [...lista];
    [copia[i], copia[i + d]] = [copia[i + d], copia[i]];
    return copia;
  };

  return (
    <Consulta consulta={trilha}>
      {(t) => {
        const modulos = [...t.modulos].sort((a, b) => a.indiceOrdem - b.indiceOrdem);
        return (
          <>
            <title>{`${t.nomeTrilha} | Curadoria | Ducks`}</title>
            <CabecalhoPagina
              voltar={{ href: '/curador/trilhas', texto: 'Voltar para Trilhas' }}
              titulo={t.nomeTrilha}
              descricao={t.descricao || 'Sem descrição.'}
              acoes={
                <>
                  <SeloStatus status={t.status} />
                  <button type="button" className="botao-secundario" onClick={() => setEditarTrilha(true)}>
                    <i className="ri-edit-line" aria-hidden="true" /> Editar trilha
                  </button>
                  {podeEnviar(t.status) && (
                    <button type="button" className="botao-primario" onClick={() => enviar.mutate({ tipo: 'trilhas', id: t.trilhaID })} disabled={enviar.isPending}>
                      Enviar trilha para revisão
                    </button>
                  )}
                </>
              }
            />
            <p className="muted">
              Atualizada em {dataHora(t.atualizadoEm)}. Cada módulo e aula também passa pela moderação antes de aparecer para os alunos.
            </p>

            <div className="cabecalho-pagina secao" style={{ marginBottom: 10 }}>
              <h2 style={{ fontSize: '1.3rem' }}>Módulos ({modulos.length})</h2>
              <button type="button" className="btn btn-pequeno" onClick={() => setModulo({})}>
                <i className="ri-add-line" aria-hidden="true" /> Novo módulo
              </button>
            </div>

            {!modulos.length && <Vazio texto="Esta trilha ainda não tem módulos." icone="ri-stack-line" />}
            {modulos.map((m, i) => {
              const aulas = [...m.aulas].sort((a, b) => a.indiceOrdem - b.indiceOrdem);
              return (
                <section key={m.moduloID} className="table-card" style={{ marginBottom: 22 }} aria-labelledby={`mod-${m.moduloID}`}>
                  <div className="cabecalho-pagina" style={{ marginBottom: 8 }}>
                    <div>
                      <h3 id={`mod-${m.moduloID}`} style={{ fontSize: '1.1rem' }}>
                        {i + 1}. {m.titulo}
                      </h3>
                      {m.descricao && <p className="muted">{m.descricao}</p>}
                    </div>
                    <div className="acoes-linha" style={{ alignItems: 'center' }}>
                      <SeloStatus status={m.status} />
                      <button type="button" className="btn-action btn-read" aria-label={`Subir módulo ${m.titulo}`} disabled={i === 0 || reordenarModulos.isPending} onClick={() => reordenarModulos.mutate(mover(modulos, i, -1).map((x) => x.moduloID))}>
                        <i className="ri-arrow-up-line" aria-hidden="true" />
                      </button>
                      <button type="button" className="btn-action btn-read" aria-label={`Descer módulo ${m.titulo}`} disabled={i === modulos.length - 1 || reordenarModulos.isPending} onClick={() => reordenarModulos.mutate(mover(modulos, i, 1).map((x) => x.moduloID))}>
                        <i className="ri-arrow-down-line" aria-hidden="true" />
                      </button>
                      <button type="button" className="btn-action btn-edit" onClick={() => setModulo(m)}>
                        Editar
                      </button>
                      {podeEnviar(m.status) && (
                        <button type="button" className="btn-action btn-approve" onClick={() => enviar.mutate({ tipo: 'modulos', id: m.moduloID })} disabled={enviar.isPending}>
                          Enviar para revisão
                        </button>
                      )}
                      <button type="button" className="btn-action btn-reject" onClick={() => setExcluir({ tipo: 'modulo', id: m.moduloID, titulo: m.titulo })}>
                        Excluir
                      </button>
                    </div>
                  </div>

                  {aulas.length ? (
                    <table className="modern-table tabela-rotulada">
                      <thead>
                        <tr>
                          <th scope="col">Aula</th>
                          <th scope="col">Status</th>
                          <th scope="col">Ações</th>
                        </tr>
                      </thead>
                      <tbody>
                        {aulas.map((a, j) => (
                          <tr key={a.aulaID}>
                            <td data-label="Aula" className="texto-curto">
                              {j + 1}. {a.titulo}
                            </td>
                            <td data-label="Status">
                              <SeloStatus status={a.status} />
                            </td>
                            <td data-label="Ações">
                              <div className="acoes-linha">
                                <button type="button" className="btn-action btn-read" aria-label={`Subir aula ${a.titulo}`} disabled={j === 0 || reordenarAulas.isPending} onClick={() => reordenarAulas.mutate({ moduloID: m.moduloID, ids: mover(aulas, j, -1).map((x) => x.aulaID) })}>
                                  <i className="ri-arrow-up-line" aria-hidden="true" />
                                </button>
                                <button type="button" className="btn-action btn-read" aria-label={`Descer aula ${a.titulo}`} disabled={j === aulas.length - 1 || reordenarAulas.isPending} onClick={() => reordenarAulas.mutate({ moduloID: m.moduloID, ids: mover(aulas, j, 1).map((x) => x.aulaID) })}>
                                  <i className="ri-arrow-down-line" aria-hidden="true" />
                                </button>
                                <button type="button" className="btn-action btn-edit" onClick={() => setAula({ moduloID: m.moduloID, aula: a })}>
                                  Editar
                                </button>
                                {podeEnviar(a.status) && (
                                  <button type="button" className="btn-action btn-approve" onClick={() => enviar.mutate({ tipo: 'aulas', id: a.aulaID })} disabled={enviar.isPending}>
                                    Enviar para revisão
                                  </button>
                                )}
                                <button type="button" className="btn-action btn-reject" onClick={() => setExcluir({ tipo: 'aula', id: a.aulaID, titulo: a.titulo })}>
                                  Excluir
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <p className="muted">Nenhuma aula neste módulo.</p>
                  )}
                  <button type="button" className="btn-action btn-add" style={{ marginTop: 12 }} onClick={() => setAula({ moduloID: m.moduloID })}>
                    <i className="ri-add-line" aria-hidden="true" /> Nova aula
                  </button>
                </section>
              );
            })}

            <FormTrilha aberto={editarTrilha} inicial={t} aoFechar={() => setEditarTrilha(false)} />
            {modulo && <FormModulo trilhaID={t.trilhaID} modulo={modulo} aoFechar={() => setModulo(null)} />}
            {aula && <FormAula moduloID={aula.moduloID} aula={aula.aula} aoFechar={() => setAula(null)} />}
            <Confirmacao
              aberto={!!excluir}
              titulo={excluir?.tipo === 'modulo' ? 'Excluir módulo?' : 'Excluir aula?'}
              mensagem={
                <p>
                  <strong>{excluir?.titulo}</strong> será apagado{excluir?.tipo === 'aula' ? 'a' : ''}.
                  {excluir?.tipo === 'modulo' && ' A API recusa a exclusão se o módulo ainda tiver aulas ou simulados.'}
                </p>
              }
              textoConfirmar="Excluir"
              perigo
              ocupado={remover.isPending}
              aoConfirmar={() => excluir && remover.mutate(excluir)}
              aoCancelar={() => setExcluir(null)}
            />
          </>
        );
      }}
    </Consulta>
  );
}

function FormModulo({ trilhaID, modulo, aoFechar }: { trilhaID: number; modulo: Partial<ModuloDetalhe>; aoFechar: () => void }) {
  const [titulo, setTitulo] = useState(modulo.titulo ?? '');
  const [descricao, setDescricao] = useState(modulo.descricao ?? '');
  const [erros, setErros] = useState<Record<string, string | undefined>>({});
  const editando = !!modulo.moduloID;
  const salvar = useMutacao(
    () => {
      const dados = { titulo: titulo.trim(), descricao: descricao.trim() || null, indiceOrdem: modulo.indiceOrdem ?? null };
      return editando ? curadoriaApi.atualizarModulo(modulo.moduloID!, dados) : curadoriaApi.criarModulo(trilhaID, dados);
    },
    { sucesso: editando ? 'Módulo atualizado.' : 'Módulo criado como rascunho.', invalidar: [chaves.curadoria.tudo, chaves.aluno.tudo, chaves.moderacao.tudo], aoConcluir: aoFechar }
  );
  function enviar(e: FormEvent) {
    e.preventDefault();
    const r = validar({ titulo: regras.tamanho(titulo, 3, 150, 'O título'), descricao: regras.maximo(descricao, 2000) });
    setErros(r);
    if (!temErros(r)) salvar.mutate();
  }
  return (
    <Dialogo aberto aoFechar={aoFechar} titulo={editando ? 'Editar módulo' : 'Novo módulo'} descricao={editando ? 'Um módulo publicado volta para revisão depois da edição.' : undefined}>
      <form onSubmit={enviar} noValidate>
        <CampoTexto rotulo="Título do módulo" value={titulo} onChange={(e) => setTitulo(e.target.value)} erro={erros.titulo} maxLength={150} required />
        <CampoArea rotulo="Descrição (opcional)" value={descricao} onChange={(e) => setDescricao(e.target.value)} erro={erros.descricao} maxLength={2000} />
        <div className="dialogo-acoes">
          <button type="button" className="botao-secundario" onClick={aoFechar} disabled={salvar.isPending}>
            Cancelar
          </button>
          <button type="submit" className="botao-primario" disabled={salvar.isPending} aria-busy={salvar.isPending}>
            {salvar.isPending ? 'Salvando...' : 'Salvar'}
          </button>
        </div>
      </form>
    </Dialogo>
  );
}

function FormAula({ moduloID, aula, aoFechar }: { moduloID: number; aula?: Aula; aoFechar: () => void }) {
  const [titulo, setTitulo] = useState(aula?.titulo ?? '');
  const [url, setUrl] = useState(aula?.urlConteudo ?? '');
  const [conteudo, setConteudo] = useState(aula?.conteudo ?? '');
  const [erros, setErros] = useState<Record<string, string | undefined>>({});
  const editando = !!aula;
  const salvar = useMutacao(
    () => {
      const dados = { titulo: titulo.trim(), urlConteudo: url.trim(), conteudo: conteudo.trim() || null, indiceOrdem: aula?.indiceOrdem ?? null };
      return editando ? curadoriaApi.atualizarAula(aula!.aulaID, dados) : curadoriaApi.criarAula(moduloID, dados);
    },
    { sucesso: editando ? 'Aula atualizada.' : 'Aula criada como rascunho.', invalidar: [chaves.curadoria.tudo, chaves.aluno.tudo, chaves.moderacao.tudo], aoConcluir: aoFechar }
  );
  function enviar(e: FormEvent) {
    e.preventDefault();
    const r = validar({
      titulo: regras.tamanho(titulo, 3, 150, 'O título'),
      url: regras.url(url) ?? regras.maximo(url, 500),
      conteudo: !conteudo.trim() && !url.trim() ? 'Escreva o conteúdo da aula ou informe um link.' : regras.maximo(conteudo, 20000)
    });
    setErros(r);
    if (!temErros(r)) salvar.mutate();
  }
  return (
    <Dialogo aberto largo aoFechar={aoFechar} titulo={editando ? 'Editar aula' : 'Nova aula'} descricao={editando ? 'Uma aula publicada volta para revisão depois da edição.' : undefined}>
      <form onSubmit={enviar} noValidate>
        <CampoTexto rotulo="Título da aula" value={titulo} onChange={(e) => setTitulo(e.target.value)} erro={erros.titulo} maxLength={150} required />
        <CampoTexto rotulo="Link do material (opcional)" type="url" value={url} onChange={(e) => setUrl(e.target.value)} erro={erros.url} maxLength={500} placeholder="https://" dica="Vídeo, PDF ou página externa. Use um endereço https." />
        <CampoArea rotulo="Conteúdo da aula" value={conteudo} onChange={(e) => setConteudo(e.target.value)} erro={erros.conteudo} maxLength={20000} rows={10} dica="Texto que o aluno lê na página da aula. O Duck Bot também usa este texto para responder." />
        <div className="dialogo-acoes">
          <button type="button" className="botao-secundario" onClick={aoFechar} disabled={salvar.isPending}>
            Cancelar
          </button>
          <button type="submit" className="botao-primario" disabled={salvar.isPending} aria-busy={salvar.isPending}>
            {salvar.isPending ? 'Salvando...' : 'Salvar'}
          </button>
        </div>
      </form>
    </Dialogo>
  );
}
