'use client';

import { useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { curadoriaApi } from '@/lib/api/endpoints';
import { chaves } from '@/lib/chaves';
import { regras, temErros, validar } from '@/lib/validacao';
import { useMutacao } from '@/hooks/useMutacao';
import { CabecalhoPagina } from '@/components/layout/CabecalhoPagina';
import { Consulta, Vazio } from '@/components/ui/Estado';
import { Confirmacao, Dialogo } from '@/components/ui/Dialogo';
import { CampoArea, CampoTexto } from '@/components/ui/Campo';
import type { Materia } from '@/types/api';

/** Categorias (tabela Materias do grupo) usadas para organizar as trilhas no catálogo do aluno. */
export default function PaginaCategorias() {
  const materias = useQuery({ queryKey: chaves.curadoria.materias, queryFn: curadoriaApi.materias });
  const [form, setForm] = useState<Materia | null | undefined>(undefined);
  const [excluir, setExcluir] = useState<Materia | null>(null);
  const remover = useMutacao((id: number) => curadoriaApi.excluirMateria(id), {
    sucesso: 'Categoria excluída.',
    invalidar: [chaves.curadoria.materias, chaves.aluno.materias],
    aoConcluir: () => setExcluir(null)
  });

  return (
    <>
      <title>Categorias | Ducks</title>
      <CabecalhoPagina
        titulo="Categorias"
        descricao="Organize as trilhas por área de conhecimento. Os alunos filtram o catálogo por estas categorias."
        acoes={
          <button type="button" className="btn btn-pequeno" onClick={() => setForm(null)}>
            <i className="ri-add-line" aria-hidden="true" /> Nova categoria
          </button>
        }
      />
      <section className="table-card">
        <Consulta consulta={materias}>
          {(lista) =>
            lista.length ? (
              <table className="modern-table tabela-rotulada">
                <thead>
                  <tr>
                    <th scope="col">Categoria</th>
                    <th scope="col">Descrição</th>
                    <th scope="col">Trilhas publicadas</th>
                    <th scope="col">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {lista.map((m) => (
                    <tr key={m.materiaID}>
                      <td data-label="Categoria" style={{ fontWeight: 600 }}>
                        {m.nomeMateria}
                      </td>
                      <td data-label="Descrição" className="texto-curto">
                        {m.descricao || <span className="muted">—</span>}
                      </td>
                      <td data-label="Trilhas publicadas">{m.totalTrilhas}</td>
                      <td data-label="Ações">
                        <div className="acoes-linha">
                          <button type="button" className="btn-action btn-edit" onClick={() => setForm(m)}>
                            Editar
                          </button>
                          <button type="button" className="btn-action btn-reject" onClick={() => setExcluir(m)}>
                            Excluir
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <Vazio texto="Nenhuma categoria cadastrada. Crie uma para poder cadastrar trilhas." icone="ri-price-tag-3-line" />
            )
          }
        </Consulta>
      </section>
      {form !== undefined && <FormCategoria materia={form} aoFechar={() => setForm(undefined)} />}
      <Confirmacao
        aberto={!!excluir}
        titulo="Excluir categoria?"
        mensagem={
          <p>
            <strong>{excluir?.nomeMateria}</strong> será apagada. Se alguma trilha usar esta categoria, a exclusão é recusada.
          </p>
        }
        textoConfirmar="Excluir"
        perigo
        ocupado={remover.isPending}
        aoConfirmar={() => excluir && remover.mutate(excluir.materiaID)}
        aoCancelar={() => setExcluir(null)}
      />
    </>
  );
}

function FormCategoria({ materia, aoFechar }: { materia: Materia | null; aoFechar: () => void }) {
  const [nome, setNome] = useState(materia?.nomeMateria ?? '');
  const [descricao, setDescricao] = useState(materia?.descricao ?? '');
  const [erros, setErros] = useState<Record<string, string | undefined>>({});
  const salvar = useMutacao(
    () => {
      const dados = { nomeMateria: nome.trim(), descricao: descricao.trim() || undefined };
      return materia ? curadoriaApi.atualizarMateria(materia.materiaID, dados) : curadoriaApi.criarMateria(dados);
    },
    { sucesso: materia ? 'Categoria atualizada.' : 'Categoria criada.', invalidar: [chaves.curadoria.materias, chaves.aluno.materias], aoConcluir: aoFechar }
  );
  function enviar(e: FormEvent) {
    e.preventDefault();
    const r = validar({ nome: regras.tamanho(nome, 2, 100, 'O nome'), descricao: regras.maximo(descricao, 500) });
    setErros(r);
    if (!temErros(r)) salvar.mutate();
  }
  return (
    <Dialogo aberto aoFechar={aoFechar} titulo={materia ? 'Editar categoria' : 'Nova categoria'}>
      <form onSubmit={enviar} noValidate>
        <CampoTexto rotulo="Nome" value={nome} onChange={(e) => setNome(e.target.value)} erro={erros.nome} maxLength={100} required />
        <CampoArea rotulo="Descrição (opcional)" value={descricao} onChange={(e) => setDescricao(e.target.value)} erro={erros.descricao} maxLength={500} />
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
