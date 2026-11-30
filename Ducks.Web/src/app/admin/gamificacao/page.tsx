'use client';

import { useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { adminApi, curadoriaApi } from '@/lib/api/endpoints';
import { chaves } from '@/lib/chaves';
import { data, isoParaLocal, localParaIso, numero } from '@/lib/formatacao';
import { regras, temErros, validar } from '@/lib/validacao';
import { useMutacao } from '@/hooks/useMutacao';
import { CabecalhoPagina } from '@/components/layout/CabecalhoPagina';
import { Consulta, Vazio } from '@/components/ui/Estado';
import { Confirmacao, Dialogo } from '@/components/ui/Dialogo';
import { CampoArea, CampoSelecao, CampoTexto } from '@/components/ui/Campo';
import type { ConquistaAdmin, DesafioAdmin, TipoRequisito } from '@/types/api';

const REQUISITOS: { valor: TipoRequisito; texto: string }[] = [
  { valor: 'NENHUM', texto: 'Nenhum (basta participar)' },
  { valor: 'AULAS_CONCLUIDAS', texto: 'Aulas concluídas' },
  { valor: 'SIMULADOS_APROVADOS', texto: 'Simulados aprovados' },
  { valor: 'TRILHAS_CONCLUIDAS', texto: 'Trilhas concluídas' },
  { valor: 'XP_TOTAL', texto: 'XP total' }
];
const invalidar = [chaves.admin.conquistas, chaves.admin.desafios, chaves.aluno.desafios, chaves.aluno.conquistas, chaves.notificacoes];

/** Gamificação: conquistas (medalhas) e desafios (metas com recompensa), gravados nas tabelas do grupo. */
export default function PaginaGamificacao() {
  const conquistas = useQuery({ queryKey: chaves.admin.conquistas, queryFn: adminApi.conquistas });
  const desafios = useQuery({ queryKey: chaves.admin.desafios, queryFn: adminApi.desafios });
  const [formC, setFormC] = useState<ConquistaAdmin | null | undefined>(undefined);
  const [formD, setFormD] = useState<DesafioAdmin | null | undefined>(undefined);
  const [excluir, setExcluir] = useState<{ tipo: 'conquista' | 'desafio'; id: number; nome: string } | null>(null);
  const remover = useMutacao(
    (e: NonNullable<typeof excluir>) => (e.tipo === 'conquista' ? adminApi.excluirConquista(e.id) : adminApi.excluirDesafio(e.id)),
    { sucesso: 'Excluído.', invalidar, aoConcluir: () => setExcluir(null) }
  );

  return (
    <>
      <title>Gamificação | Ducks</title>
      <CabecalhoPagina titulo="Gamificação" descricao="Conquistas e desafios que motivam os alunos e distribuem XP." />

      <section className="table-card">
        <div className="cabecalho-pagina" style={{ marginBottom: 8 }}>
          <h2 style={{ fontSize: '1.2rem' }}>Conquistas</h2>
          <button type="button" className="btn btn-pequeno" onClick={() => setFormC(null)}>
            <i className="ri-add-line" aria-hidden="true" /> Nova conquista
          </button>
        </div>
        <Consulta consulta={conquistas}>
          {(lista) =>
            lista.length ? (
              <table className="modern-table tabela-rotulada">
                <thead>
                  <tr>
                    <th scope="col">Conquista</th>
                    <th scope="col">XP necessário</th>
                    <th scope="col">Concedida</th>
                    <th scope="col">Situação</th>
                    <th scope="col">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {lista.map((c) => (
                    <tr key={c.conquistaID}>
                      <td data-label="Conquista" className="texto-curto">
                        <strong>{c.nome}</strong>
                        <br />
                        <small className="muted">{c.descricao}</small>
                      </td>
                      <td data-label="XP necessário">{numero(c.xpNecessario)}</td>
                      <td data-label="Concedida">{c.totalConcedidas ?? 0} vez(es)</td>
                      <td data-label="Situação">{c.ativa ? <span className="selo selo-aprovado">Ativa</span> : <span className="selo selo-rascunho">Inativa</span>}</td>
                      <td data-label="Ações">
                        <div className="acoes-linha">
                          <button type="button" className="btn-action btn-edit" onClick={() => setFormC(c)}>
                            Editar
                          </button>
                          <button type="button" className="btn-action btn-reject" onClick={() => setExcluir({ tipo: 'conquista', id: c.conquistaID, nome: c.nome })}>
                            Excluir
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <Vazio texto="Nenhuma conquista cadastrada." icone="ri-medal-line" />
            )
          }
        </Consulta>
      </section>

      <section className="table-card secao">
        <div className="cabecalho-pagina" style={{ marginBottom: 8 }}>
          <h2 style={{ fontSize: '1.2rem' }}>Desafios</h2>
          <button type="button" className="btn btn-pequeno" onClick={() => setFormD(null)}>
            <i className="ri-add-line" aria-hidden="true" /> Novo desafio
          </button>
        </div>
        <Consulta consulta={desafios}>
          {(lista) =>
            lista.length ? (
              <table className="modern-table tabela-rotulada">
                <thead>
                  <tr>
                    <th scope="col">Desafio</th>
                    <th scope="col">Meta</th>
                    <th scope="col">Recompensa</th>
                    <th scope="col">Período</th>
                    <th scope="col">Situação</th>
                    <th scope="col">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {lista.map((d) => (
                    <tr key={d.desafioID}>
                      <td data-label="Desafio" className="texto-curto">
                        <strong>{d.nome}</strong>
                        <br />
                        <small className="muted">{d.descricao}</small>
                      </td>
                      <td data-label="Meta">
                        {d.tipoRequisito === 'NENHUM' ? 'Participar' : `${numero(d.metaRequisito)} ${REQUISITOS.find((r) => r.valor === d.tipoRequisito)?.texto.toLowerCase() ?? d.tipoRequisito}`}
                      </td>
                      <td data-label="Recompensa">{numero(d.recompensaXP)} XP</td>
                      <td data-label="Período">{d.inicioEm || d.fimEm ? `${d.inicioEm ? data(d.inicioEm) : '—'} a ${d.fimEm ? data(d.fimEm) : '—'}` : 'Sem prazo'}</td>
                      <td data-label="Situação">{d.ativo ? <span className="selo selo-aprovado">Ativo</span> : <span className="selo selo-rascunho">Inativo</span>}</td>
                      <td data-label="Ações">
                        <div className="acoes-linha">
                          <button type="button" className="btn-action btn-edit" onClick={() => setFormD(d)}>
                            Editar
                          </button>
                          <button type="button" className="btn-action btn-reject" onClick={() => setExcluir({ tipo: 'desafio', id: d.desafioID, nome: d.nome })}>
                            Excluir
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <Vazio texto="Nenhum desafio cadastrado." icone="ri-focus-3-line" />
            )
          }
        </Consulta>
      </section>

      {formC !== undefined && <FormConquista conquista={formC} aoFechar={() => setFormC(undefined)} />}
      {formD !== undefined && <FormDesafio desafio={formD} conquistas={conquistas.data ?? []} aoFechar={() => setFormD(undefined)} />}
      <Confirmacao
        aberto={!!excluir}
        titulo={`Excluir ${excluir?.tipo}?`}
        mensagem={
          <p>
            <strong>{excluir?.nome}</strong> será apagado. Se preferir manter o histórico dos alunos, edite e marque como inativo.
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
}

function FormConquista({ conquista, aoFechar }: { conquista: ConquistaAdmin | null; aoFechar: () => void }) {
  const [v, setV] = useState({ nome: conquista?.nome ?? '', descricao: conquista?.descricao ?? '', xp: String(conquista?.xpNecessario ?? 0), ativa: conquista?.ativa ?? true });
  const [erros, setErros] = useState<Record<string, string | undefined>>({});
  const salvar = useMutacao(
    async (): Promise<unknown> => {
      const dados = { nome: v.nome.trim(), descricao: v.descricao.trim(), xpNecessario: Number(v.xp), ativa: v.ativa };
      return conquista ? adminApi.atualizarConquista(conquista.conquistaID, dados) : adminApi.criarConquista(dados);
    },
    { sucesso: conquista ? 'Conquista atualizada.' : 'Conquista criada.', invalidar, aoConcluir: aoFechar }
  );
  function enviar(e: FormEvent) {
    e.preventDefault();
    const r = validar({ nome: regras.tamanho(v.nome, 2, 120, 'O nome'), descricao: regras.maximo(v.descricao, 1000), xp: regras.inteiro(v.xp, 0, 2_000_000_000) });
    setErros(r);
    if (!temErros(r)) salvar.mutate();
  }
  return (
    <Dialogo aberto aoFechar={aoFechar} titulo={conquista ? 'Editar conquista' : 'Nova conquista'} descricao="Com XP necessário maior que zero, o aluno ganha a conquista ao atingir esse XP.">
      <form onSubmit={enviar} noValidate>
        <CampoTexto rotulo="Nome" value={v.nome} onChange={(e) => setV({ ...v, nome: e.target.value })} erro={erros.nome} maxLength={120} />
        <CampoArea rotulo="Descrição" value={v.descricao} onChange={(e) => setV({ ...v, descricao: e.target.value })} erro={erros.descricao} maxLength={1000} />
        <CampoTexto rotulo="XP necessário" type="number" min={0} value={v.xp} onChange={(e) => setV({ ...v, xp: e.target.value })} erro={erros.xp} dica="0 = concedida só por desafio." />
        <div className="form-group">
          <label className="correta">
            <input type="checkbox" checked={v.ativa} onChange={(e) => setV({ ...v, ativa: e.target.checked })} /> Ativa
          </label>
        </div>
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

function FormDesafio({ desafio, conquistas, aoFechar }: { desafio: DesafioAdmin | null; conquistas: ConquistaAdmin[]; aoFechar: () => void }) {
  const trilhas = useQuery({ queryKey: chaves.curadoria.trilhas, queryFn: curadoriaApi.trilhas });
  const [v, setV] = useState({
    nome: desafio?.nome ?? '',
    descricao: desafio?.descricao ?? '',
    xp: String(desafio?.recompensaXP ?? 50),
    inicio: isoParaLocal(desafio?.inicioEm),
    fim: isoParaLocal(desafio?.fimEm),
    ativo: desafio?.ativo ?? true,
    tipo: (desafio?.tipoRequisito ?? 'NENHUM') as TipoRequisito,
    meta: String(desafio?.metaRequisito ?? 0),
    trilha: desafio?.trilhaID ? String(desafio.trilhaID) : '',
    conquista: desafio?.conquistaID ? String(desafio.conquistaID) : ''
  });
  const [erros, setErros] = useState<Record<string, string | undefined>>({});
  const mudar = (k: keyof typeof v) => (e: { target: { value: string } }) => setV((x) => ({ ...x, [k]: e.target.value }));
  const salvar = useMutacao(
    async (): Promise<unknown> => {
      const dados = {
        nome: v.nome.trim(),
        descricao: v.descricao.trim(),
        recompensaXP: Number(v.xp),
        inicioEm: v.inicio ? localParaIso(v.inicio) : null,
        fimEm: v.fim ? localParaIso(v.fim) : null,
        ativo: v.ativo,
        tipoRequisito: v.tipo,
        metaRequisito: v.tipo === 'NENHUM' ? 0 : Number(v.meta),
        trilhaID: v.trilha ? Number(v.trilha) : null,
        conquistaID: v.conquista ? Number(v.conquista) : null
      };
      return desafio ? adminApi.atualizarDesafio(desafio.desafioID, dados) : adminApi.criarDesafio(dados);
    },
    { sucesso: desafio ? 'Desafio atualizado.' : 'Desafio criado.', invalidar, aoConcluir: aoFechar }
  );
  function enviar(e: FormEvent) {
    e.preventDefault();
    const r = validar({
      nome: regras.tamanho(v.nome, 2, 120, 'O nome'),
      descricao: regras.maximo(v.descricao, 1000),
      xp: regras.inteiro(v.xp, 0, 2_000_000_000),
      meta: v.tipo === 'NENHUM' ? null : regras.inteiro(v.meta, 1, 100000),
      fim: v.inicio && v.fim && v.fim <= v.inicio ? 'O fim deve ser depois do início.' : null
    });
    setErros(r);
    if (!temErros(r)) salvar.mutate();
  }
  return (
    <Dialogo aberto largo aoFechar={aoFechar} titulo={desafio ? 'Editar desafio' : 'Novo desafio'}>
      <form onSubmit={enviar} noValidate>
        <CampoTexto rotulo="Nome" value={v.nome} onChange={mudar('nome')} erro={erros.nome} maxLength={120} />
        <CampoArea rotulo="Descrição" value={v.descricao} onChange={mudar('descricao')} erro={erros.descricao} maxLength={1000} />
        <div className="grade-2">
          <CampoSelecao rotulo="O aluno precisa de" value={v.tipo} onChange={mudar('tipo')}>
            {REQUISITOS.map((r) => (
              <option key={r.valor} value={r.valor}>
                {r.texto}
              </option>
            ))}
          </CampoSelecao>
          <CampoTexto rotulo="Meta (quantidade)" type="number" min={1} value={v.meta} onChange={mudar('meta')} erro={erros.meta} disabled={v.tipo === 'NENHUM'} />
          <CampoTexto rotulo="Recompensa (XP)" type="number" min={0} value={v.xp} onChange={mudar('xp')} erro={erros.xp} />
          <CampoSelecao rotulo="Conquista ao concluir (opcional)" value={v.conquista} onChange={mudar('conquista')}>
            <option value="">Nenhuma</option>
            {conquistas.map((c) => (
              <option key={c.conquistaID} value={c.conquistaID}>
                {c.nome}
              </option>
            ))}
          </CampoSelecao>
          <CampoSelecao rotulo="Trilha relacionada (opcional)" value={v.trilha} onChange={mudar('trilha')} dica="Conta só o progresso nesta trilha, quando a meta for de aulas ou simulados.">
            <option value="">Qualquer trilha</option>
            {trilhas.data?.map((t) => (
              <option key={t.trilhaID} value={t.trilhaID}>
                {t.nomeTrilha}
              </option>
            ))}
          </CampoSelecao>
          <div />
          <CampoTexto rotulo="Início (opcional)" type="datetime-local" value={v.inicio} onChange={mudar('inicio')} />
          <CampoTexto rotulo="Fim (opcional)" type="datetime-local" value={v.fim} onChange={mudar('fim')} erro={erros.fim} />
        </div>
        <div className="form-group">
          <label className="correta">
            <input type="checkbox" checked={v.ativo} onChange={(e) => setV({ ...v, ativo: e.target.checked })} /> Ativo (aparece para os alunos)
          </label>
        </div>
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
