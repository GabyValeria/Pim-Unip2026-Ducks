'use client';

import { useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { curadoriaApi } from '@/lib/api/endpoints';
import { chaves } from '@/lib/chaves';
import { regras } from '@/lib/validacao';
import { useMutacao } from '@/hooks/useMutacao';
import { Dialogo } from '@/components/ui/Dialogo';
import { CampoArea, CampoSelecao, CampoTexto } from '@/components/ui/Campo';
import { Alerta } from '@/components/ui/Alerta';
import type { Dificuldade, Questao, QuestaoRequest, TipoQuestao } from '@/types/api';

interface Alt {
  alternativaID?: number | null;
  texto: string;
  correta: boolean;
  explicacao: string;
}
const VF: Alt[] = [
  { texto: 'Verdadeiro', correta: true, explicacao: '' },
  { texto: 'Falso', correta: false, explicacao: '' }
];
const vazias = (): Alt[] => [0, 1, 2, 3].map((i) => ({ texto: '', correta: i === 0, explicacao: '' }));

/** Criar/editar questão com alternativas, gabarito e explicações (mostradas ao aluno na correção). */
export function FormQuestao({ questao, aoFechar }: { questao?: Questao | null; aoFechar: () => void }) {
  const trilhas = useQuery({ queryKey: chaves.curadoria.trilhas, queryFn: curadoriaApi.trilhas });
  const [enunciado, setEnunciado] = useState(questao?.enunciado ?? '');
  const [tipo, setTipo] = useState<TipoQuestao>(questao?.tipo ?? 'MULTIPLA_ESCOLHA');
  const [dificuldade, setDificuldade] = useState<Dificuldade>(questao?.dificuldade ?? 'MEDIO');
  const [peso, setPeso] = useState(String(questao?.peso ?? 1));
  const [explicacao, setExplicacao] = useState(questao?.explicacao ?? '');
  const [assunto, setAssunto] = useState(questao?.assunto ?? '');
  const [tags, setTags] = useState((questao?.tags ?? []).join(', '));
  const [trilha, setTrilha] = useState(questao?.trilhaID ? String(questao.trilhaID) : '');
  const [modulo, setModulo] = useState(questao?.moduloID ? String(questao.moduloID) : '');
  const [alts, setAlts] = useState<Alt[]>(
    questao?.alternativas.length ? questao.alternativas.map((a) => ({ alternativaID: a.alternativaID, texto: a.texto, correta: a.correta, explicacao: a.explicacao ?? '' })) : vazias()
  );
  const [erros, setErros] = useState<Record<string, string | undefined>>({});
  const detalhe = useQuery({ queryKey: chaves.curadoria.trilha(Number(trilha)), queryFn: () => curadoriaApi.trilha(Number(trilha)), enabled: !!trilha });
  const editando = !!questao;

  const salvar = useMutacao(
    (dados: QuestaoRequest) => (editando ? curadoriaApi.atualizarQuestao(questao!.questaoID, dados) : curadoriaApi.criarQuestao(dados)),
    { sucesso: editando ? 'Questão atualizada.' : 'Questão criada como rascunho.', invalidar: [chaves.curadoria.tudo, chaves.moderacao.tudo], aoConcluir: aoFechar }
  );

  function mudarTipo(t: TipoQuestao) {
    setTipo(t);
    if (t === 'VERDADEIRO_FALSO') setAlts(VF.map((a) => ({ ...a })));
    else if (alts.length < 3) setAlts(vazias());
  }
  const mudarAlt = (i: number, campo: Partial<Alt>) => setAlts((l) => l.map((a, j) => (j === i ? { ...a, ...campo } : campo.correta ? { ...a, correta: false } : a)));

  function enviar(e: FormEvent) {
    e.preventDefault();
    const listaTags = tags.split(',').map((t) => t.trim()).filter(Boolean);
    const preenchidas = alts.filter((a) => a.texto.trim());
    const r: Record<string, string | undefined> = {};
    r.enunciado = regras.tamanho(enunciado, 5, 10000, 'O enunciado') ?? undefined;
    r.peso = regras.inteiro(peso, 1, 100) ?? undefined;
    r.trilha = trilha ? undefined : 'Escolha a trilha da questão.';
    r.tags = listaTags.length > 10 ? 'Use no máximo 10 tags.' : listaTags.some((t) => t.length > 40) ? 'Cada tag pode ter até 40 caracteres.' : undefined;
    if (preenchidas.length < 2) r.alts = 'Preencha pelo menos 2 alternativas.';
    else if (preenchidas.filter((a) => a.correta).length !== 1) r.alts = 'Marque exatamente uma alternativa correta (entre as preenchidas).';
    else if (new Set(preenchidas.map((a) => a.texto.trim().toLowerCase())).size !== preenchidas.length) r.alts = 'Há alternativas com o mesmo texto.';
    Object.keys(r).forEach((k) => r[k] === undefined && delete r[k]);
    setErros(r);
    if (Object.keys(r).length) return;
    salvar.mutate({
      enunciado: enunciado.trim(),
      tipo,
      dificuldade,
      peso: Number(peso),
      explicacao: explicacao.trim() || null,
      assunto: assunto.trim() || null,
      tags: listaTags,
      trilhaID: Number(trilha),
      moduloID: modulo ? Number(modulo) : null,
      aulaID: modulo && questao?.aulaID && questao.moduloID === Number(modulo) ? questao.aulaID : null,
      materiaID: null,
      alternativas: preenchidas.map((a) => ({ alternativaID: a.alternativaID ?? null, texto: a.texto.trim(), correta: a.correta, explicacao: a.explicacao.trim() || null }))
    });
  }

  return (
    <Dialogo aberto largo aoFechar={aoFechar} titulo={editando ? 'Editar questão' : 'Nova questão'} descricao="As explicações aparecem para o aluno na correção, depois que ele finaliza a prova.">
      <form onSubmit={enviar} noValidate>
        <CampoArea rotulo="Enunciado" value={enunciado} onChange={(e) => setEnunciado(e.target.value)} erro={erros.enunciado} maxLength={10000} required />
        <div className="grade-3">
          <CampoSelecao rotulo="Tipo" value={tipo} onChange={(e) => mudarTipo(e.target.value as TipoQuestao)}>
            <option value="MULTIPLA_ESCOLHA">Múltipla escolha</option>
            <option value="VERDADEIRO_FALSO">Verdadeiro ou falso</option>
          </CampoSelecao>
          <CampoSelecao rotulo="Dificuldade" value={dificuldade} onChange={(e) => setDificuldade(e.target.value as Dificuldade)}>
            <option value="FACIL">Fácil</option>
            <option value="MEDIO">Médio</option>
            <option value="DIFICIL">Difícil</option>
          </CampoSelecao>
          <CampoTexto rotulo="Peso" type="number" min={1} max={100} value={peso} onChange={(e) => setPeso(e.target.value)} erro={erros.peso} />
        </div>
        <div className="grade-2">
          <CampoSelecao
            rotulo="Trilha"
            value={trilha}
            onChange={(e) => {
              setTrilha(e.target.value);
              setModulo('');
            }}
            erro={erros.trilha}
            required
          >
            <option value="">{trilhas.isPending ? 'Carregando...' : 'Selecione'}</option>
            {trilhas.data?.map((t) => (
              <option key={t.trilhaID} value={t.trilhaID}>
                {t.nomeTrilha}
              </option>
            ))}
          </CampoSelecao>
          <CampoSelecao rotulo="Módulo (opcional)" value={modulo} onChange={(e) => setModulo(e.target.value)} disabled={!trilha}>
            <option value="">Toda a trilha</option>
            {detalhe.data?.modulos.map((m) => (
              <option key={m.moduloID} value={m.moduloID}>
                {m.titulo}
              </option>
            ))}
          </CampoSelecao>
        </div>
        <div className="grade-2">
          <CampoTexto rotulo="Assunto (opcional)" value={assunto} onChange={(e) => setAssunto(e.target.value)} maxLength={150} />
          <CampoTexto rotulo="Tags (opcional)" value={tags} onChange={(e) => setTags(e.target.value)} erro={erros.tags} dica="Separe por vírgula. Ex.: html, semântica" />
        </div>

        <fieldset style={{ border: 'none', padding: 0, margin: '6px 0 0' }}>
          <legend className="form-legenda" style={{ fontWeight: 700, marginBottom: 10 }}>
            Alternativas
          </legend>
          {erros.alts && <Alerta tipo="erro">{erros.alts}</Alerta>}
          {alts.map((a, i) => (
            <div className="alt-card" key={i}>
              <CampoTexto
                rotulo={`Alternativa ${String.fromCharCode(65 + i)}`}
                value={a.texto}
                onChange={(e) => mudarAlt(i, { texto: e.target.value })}
                maxLength={2000}
                readOnly={tipo === 'VERDADEIRO_FALSO'}
              />
              <div className="form-group">
                <label className="correta">
                  <input type="radio" name="alternativa-correta" checked={a.correta} onChange={() => mudarAlt(i, { correta: true })} /> Esta é a alternativa correta
                </label>
              </div>
              <CampoTexto rotulo="Por que está certa ou errada (opcional)" value={a.explicacao} onChange={(e) => mudarAlt(i, { explicacao: e.target.value })} maxLength={1000} />
              {tipo === 'MULTIPLA_ESCOLHA' && alts.length > 2 && (
                <button type="button" className="btn-action btn-reject" onClick={() => setAlts((l) => l.filter((_, j) => j !== i))}>
                  Remover alternativa
                </button>
              )}
            </div>
          ))}
          {tipo === 'MULTIPLA_ESCOLHA' && alts.length < 6 && (
            <button type="button" className="btn-action btn-add" onClick={() => setAlts((l) => [...l, { texto: '', correta: false, explicacao: '' }])}>
              <i className="ri-add-line" aria-hidden="true" /> Adicionar alternativa
            </button>
          )}
        </fieldset>
        <div style={{ marginTop: 16 }}>
          <CampoArea rotulo="Explicação geral (opcional)" value={explicacao} onChange={(e) => setExplicacao(e.target.value)} maxLength={2000} />
        </div>
        <div className="dialogo-acoes">
          <button type="button" className="botao-secundario" onClick={aoFechar} disabled={salvar.isPending}>
            Cancelar
          </button>
          <button type="submit" className="botao-primario" disabled={salvar.isPending} aria-busy={salvar.isPending}>
            {salvar.isPending ? 'Salvando...' : 'Salvar questão'}
          </button>
        </div>
      </form>
    </Dialogo>
  );
}
