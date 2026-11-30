'use client';

import Link from 'next/link';
import { useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { curadoriaApi } from '@/lib/api/endpoints';
import { chaves } from '@/lib/chaves';
import { regras, temErros, validar } from '@/lib/validacao';
import { useMutacao } from '@/hooks/useMutacao';
import { Dialogo } from '@/components/ui/Dialogo';
import { CampoArea, CampoSelecao, CampoTexto } from '@/components/ui/Campo';

export interface DadosTrilha {
  trilhaID?: number;
  nomeTrilha: string;
  descricao: string;
  materiaID: number;
}

/** Criar/editar trilha (nome, descrição e categoria). Editar uma trilha publicada a devolve para revisão. */
export function FormTrilha({ aberto, inicial, aoFechar, aoSalvar }: { aberto: boolean; inicial?: DadosTrilha | null; aoFechar: () => void; aoSalvar?: (id: number) => void }) {
  return aberto ? <Conteudo inicial={inicial} aoFechar={aoFechar} aoSalvar={aoSalvar} /> : null;
}

function Conteudo({ inicial, aoFechar, aoSalvar }: { inicial?: DadosTrilha | null; aoFechar: () => void; aoSalvar?: (id: number) => void }) {
  const materias = useQuery({ queryKey: chaves.curadoria.materias, queryFn: curadoriaApi.materias });
  const [nome, setNome] = useState(inicial?.nomeTrilha ?? '');
  const [descricao, setDescricao] = useState(inicial?.descricao ?? '');
  const [materia, setMateria] = useState(inicial?.materiaID ? String(inicial.materiaID) : '');
  const [erros, setErros] = useState<Record<string, string | undefined>>({});
  const editando = !!inicial?.trilhaID;

  const salvar = useMutacao(
    async () => {
      const dados = { nomeTrilha: nome.trim(), descricao: descricao.trim(), materiaID: Number(materia) };
      if (editando) {
        await curadoriaApi.atualizarTrilha(inicial!.trilhaID!, dados);
        return inicial!.trilhaID!;
      }
      return (await curadoriaApi.criarTrilha(dados)).trilhaID;
    },
    {
      sucesso: editando ? 'Trilha atualizada.' : 'Trilha criada e enviada para a moderação.',
      invalidar: [chaves.curadoria.tudo, chaves.aluno.tudo, chaves.moderacao.tudo, chaves.notificacoes],
      aoConcluir: (id) => {
        aoFechar();
        aoSalvar?.(id);
      }
    }
  );

  function enviar(e: FormEvent) {
    e.preventDefault();
    const r = validar({
      nome: regras.tamanho(nome, 3, 150, 'O nome'),
      descricao: regras.maximo(descricao, 2000),
      materia: materia ? null : 'Escolha a categoria.'
    });
    setErros(r);
    if (!temErros(r)) salvar.mutate();
  }

  return (
    <Dialogo
      aberto
      aoFechar={aoFechar}
      titulo={editando ? 'Editar trilha' : 'Nova trilha'}
      descricao={editando ? 'Se a trilha já estava publicada, ela volta para revisão do moderador.' : 'A trilha nova vai direto para a fila da moderação.'}
    >
      <form onSubmit={enviar} noValidate>
        <CampoTexto rotulo="Nome da trilha" value={nome} onChange={(e) => setNome(e.target.value)} erro={erros.nome} maxLength={150} required />
        <CampoArea rotulo="Descrição" value={descricao} onChange={(e) => setDescricao(e.target.value)} erro={erros.descricao} maxLength={2000} />
        <CampoSelecao
          rotulo="Categoria"
          value={materia}
          onChange={(e) => setMateria(e.target.value)}
          erro={erros.materia ?? (materias.isError ? 'Não foi possível carregar as categorias.' : null)}
          dica={
            materias.data && !materias.data.length ? (
              <>
                Nenhuma categoria cadastrada. <Link href="/curador/categorias">Cadastre uma categoria</Link> primeiro.
              </>
            ) : undefined
          }
          required
        >
          <option value="">{materias.isPending ? 'Carregando...' : 'Selecione'}</option>
          {materias.data?.map((m) => (
            <option key={m.materiaID} value={m.materiaID}>
              {m.nomeMateria}
            </option>
          ))}
        </CampoSelecao>
        <div className="dialogo-acoes">
          <button type="button" className="botao-secundario" onClick={aoFechar} disabled={salvar.isPending}>
            Cancelar
          </button>
          <button type="submit" className="botao-primario" disabled={salvar.isPending} aria-busy={salvar.isPending}>
            {salvar.isPending ? 'Salvando...' : editando ? 'Salvar alterações' : 'Criar trilha'}
          </button>
        </div>
      </form>
    </Dialogo>
  );
}
