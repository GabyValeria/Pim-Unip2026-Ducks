'use client';

import { useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { curadoriaApi } from '@/lib/api/endpoints';
import { chaves } from '@/lib/chaves';
import { regras, temErros, validar } from '@/lib/validacao';
import { useMutacao } from '@/hooks/useMutacao';
import { Dialogo } from '@/components/ui/Dialogo';
import { CampoArea, CampoSelecao, CampoTexto } from '@/components/ui/Campo';
import type { Simulado } from '@/types/api';

/** Criar/editar simulado (regras: tempo, tentativas, nota mínima, XP e número de questões). */
export function FormSimulado({ simulado, aoFechar, aoSalvar }: { simulado?: Simulado | null; aoFechar: () => void; aoSalvar?: (s: Simulado) => void }) {
  const trilhas = useQuery({ queryKey: chaves.curadoria.trilhas, queryFn: curadoriaApi.trilhas });
  const [v, setV] = useState({
    titulo: simulado?.titulo ?? '',
    descricao: simulado?.descricao ?? '',
    trilha: simulado?.trilhaID ? String(simulado.trilhaID) : '',
    modulo: simulado?.moduloID ? String(simulado.moduloID) : '',
    tempo: simulado?.tempoLimiteMinutos ? String(simulado.tempoLimiteMinutos) : '',
    tentativas: simulado?.maxTentativas ? String(simulado.maxTentativas) : '',
    nota: String(simulado?.notaMinimaAprovacao ?? 60),
    xp: String(simulado?.recompensaXP ?? 50),
    questoes: String(simulado?.numeroQuestoes ?? 10)
  });
  const [erros, setErros] = useState<Record<string, string | undefined>>({});
  const detalhe = useQuery({ queryKey: chaves.curadoria.trilha(Number(v.trilha)), queryFn: () => curadoriaApi.trilha(Number(v.trilha)), enabled: !!v.trilha });
  const editando = !!simulado;
  const mudar = (k: keyof typeof v) => (e: { target: { value: string } }) => setV((x) => ({ ...x, [k]: e.target.value, ...(k === 'trilha' ? { modulo: '' } : {}) }));

  const salvar = useMutacao(
    () => {
      const dados = {
        titulo: v.titulo.trim(),
        descricao: v.descricao.trim() || null,
        trilhaID: v.trilha ? Number(v.trilha) : null,
        moduloID: v.modulo ? Number(v.modulo) : null,
        tempoLimiteMinutos: v.tempo ? Number(v.tempo) : null,
        maxTentativas: v.tentativas ? Number(v.tentativas) : null,
        notaMinimaAprovacao: Number(v.nota),
        recompensaXP: Number(v.xp),
        numeroQuestoes: Number(v.questoes)
      };
      return editando ? curadoriaApi.atualizarSimulado(simulado!.provaID, dados) : curadoriaApi.criarSimulado(dados);
    },
    {
      sucesso: editando ? 'Simulado atualizado.' : 'Simulado criado como rascunho. Agora escolha as questões.',
      invalidar: [chaves.curadoria.tudo, chaves.aluno.simulados, chaves.moderacao.tudo],
      aoConcluir: (s) => {
        aoFechar();
        aoSalvar?.(s);
      }
    }
  );

  function enviar(e: FormEvent) {
    e.preventDefault();
    const r = validar({
      titulo: regras.tamanho(v.titulo, 3, 150, 'O título'),
      descricao: regras.maximo(v.descricao, 2000),
      tempo: regras.inteiro(v.tempo, 1, 600, true),
      tentativas: regras.inteiro(v.tentativas, 1, 100, true),
      nota: regras.inteiro(v.nota, 0, 100),
      xp: regras.inteiro(v.xp, 0, 10000),
      questoes: regras.inteiro(v.questoes, 1, 200)
    });
    setErros(r);
    if (!temErros(r)) salvar.mutate();
  }

  return (
    <Dialogo aberto largo aoFechar={aoFechar} titulo={editando ? 'Editar simulado' : 'Novo simulado'} descricao={editando ? 'Um simulado publicado volta para revisão depois da edição.' : undefined}>
      <form onSubmit={enviar} noValidate>
        <CampoTexto rotulo="Título" value={v.titulo} onChange={mudar('titulo')} erro={erros.titulo} maxLength={150} required />
        <CampoArea rotulo="Descrição (opcional)" value={v.descricao} onChange={mudar('descricao')} erro={erros.descricao} maxLength={2000} />
        <div className="grade-2">
          <CampoSelecao rotulo="Trilha (opcional)" value={v.trilha} onChange={mudar('trilha')}>
            <option value="">Sem trilha (simulado geral)</option>
            {trilhas.data?.map((t) => (
              <option key={t.trilhaID} value={t.trilhaID}>
                {t.nomeTrilha}
              </option>
            ))}
          </CampoSelecao>
          <CampoSelecao rotulo="Módulo (opcional)" value={v.modulo} onChange={mudar('modulo')} disabled={!v.trilha}>
            <option value="">Toda a trilha</option>
            {detalhe.data?.modulos.map((m) => (
              <option key={m.moduloID} value={m.moduloID}>
                {m.titulo}
              </option>
            ))}
          </CampoSelecao>
        </div>
        <div className="grade-3">
          <CampoTexto rotulo="Tempo (minutos)" type="number" min={1} max={600} value={v.tempo} onChange={mudar('tempo')} erro={erros.tempo} dica="Vazio = sem limite" />
          <CampoTexto rotulo="Tentativas por aluno" type="number" min={1} max={100} value={v.tentativas} onChange={mudar('tentativas')} erro={erros.tentativas} dica="Vazio = ilimitadas" />
          <CampoTexto rotulo="Número de questões" type="number" min={1} max={200} value={v.questoes} onChange={mudar('questoes')} erro={erros.questoes} />
          <CampoTexto rotulo="Nota mínima (%)" type="number" min={0} max={100} value={v.nota} onChange={mudar('nota')} erro={erros.nota} />
          <CampoTexto rotulo="Recompensa (XP)" type="number" min={0} max={10000} value={v.xp} onChange={mudar('xp')} erro={erros.xp} />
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
