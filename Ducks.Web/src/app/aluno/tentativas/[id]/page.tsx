'use client';

import Link from 'next/link';
import { notFound } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { alunoApi } from '@/lib/api/endpoints';
import { chaves } from '@/lib/chaves';
import { dataHora, duracao, percentual } from '@/lib/formatacao';
import { useIdRota } from '@/hooks/useIdRota';
import { useMutacao } from '@/hooks/useMutacao';
import { useAvisos } from '@/contexts/AvisosContext';
import { Consulta } from '@/components/ui/Estado';
import { Confirmacao } from '@/components/ui/Dialogo';
import { BarraProgresso } from '@/components/ui/Progresso';
import { ApiError } from '@/lib/api/erros';
import { registrarEvento } from '@/lib/analytics';
import type { Tentativa } from '@/types/api';

/** Resolução de uma prova/simulado (uma questão por vez, como em atividade.html) e correção comentada. */
export default function PaginaTentativa() {
  const id = useIdRota();
  const consulta = useQuery({
    queryKey: chaves.aluno.tentativa(id),
    queryFn: () => alunoApi.tentativa(id),
    enabled: !Number.isNaN(id),
    refetchOnWindowFocus: false
  });
  if (Number.isNaN(id) || (consulta.error instanceof ApiError && consulta.error.status === 404)) notFound();

  return (
    <div style={{ maxWidth: 860 }}>
      <Link href="/aluno/simulados" className="voltar">
        <i className="ri-arrow-left-line" aria-hidden="true" /> Voltar para Provas e Simulados
      </Link>
      <Consulta consulta={consulta} textoCarregando="Abrindo a prova...">
        {(t) => (t.status === 'CONCLUIDA' ? <Resultado tentativa={t} /> : <Resolucao tentativa={t} />)}
      </Consulta>
    </div>
  );
}

function Resolucao({ tentativa }: { tentativa: Tentativa }) {
  const queryClient = useQueryClient();
  const avisos = useAvisos();
  const id = tentativa.provaUsuarioID;
  const questoes = [...tentativa.questoes].sort((a, b) => a.ordem - b.ordem);
  const [indice, setIndice] = useState(() => {
    const primeira = questoes.findIndex((q) => !q.alternativaSelecionadaID);
    return primeira >= 0 ? primeira : 0;
  });
  const [respostas, setRespostas] = useState<Record<number, number>>(() =>
    Object.fromEntries(questoes.filter((q) => q.alternativaSelecionadaID).map((q) => [q.questaoID, q.alternativaSelecionadaID as number]))
  );
  const [salvando, setSalvando] = useState<number | null>(null);
  const [confirmar, setConfirmar] = useState(false);
  const [restante, setRestante] = useState<number | null>(tentativa.tempoRestanteSegundos ?? null);
  const finalizouAuto = useRef(false);

  const finalizar = useMutacao(() => alunoApi.finalizar(id), {
    invalidar: [chaves.aluno.tentativas, chaves.aluno.simulados, chaves.aluno.dashboard, chaves.aluno.historico, chaves.notificacoes],
    aoConcluir: (t) => {
      setConfirmar(false);
      queryClient.setQueryData(chaves.aluno.tentativa(id), t);
      registrarEvento('simulado_finalizado', { aprovado: !!t.resultado?.aprovado });
      window.scrollTo({ top: 0 });
    }
  });

  // Cronômetro local, sincronizado com o tempo que a API devolve a cada resposta salva.
  useEffect(() => {
    if (restante === null) return;
    const intervalo = window.setInterval(() => setRestante((s) => (s === null ? s : Math.max(0, s - 1))), 1000);
    return () => window.clearInterval(intervalo);
  }, [restante === null]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (restante === 0 && !finalizouAuto.current && !finalizar.isPending) {
      finalizouAuto.current = true;
      avisos.avisar('O tempo acabou. Sua prova foi enviada com as respostas salvas.');
      finalizar.mutate();
    }
  }, [restante]); // eslint-disable-line react-hooks/exhaustive-deps

  const questao = questoes[indice];
  const respondidas = Object.keys(respostas).length;
  const total = questoes.length;

  async function escolher(alternativaID: number) {
    if (!questao || salvando !== null || restante === 0) return;
    const anterior = respostas[questao.questaoID];
    setRespostas((r) => ({ ...r, [questao.questaoID]: alternativaID }));
    setSalvando(questao.questaoID);
    try {
      const r = await alunoApi.responder(id, [{ questaoID: questao.questaoID, alternativaID }]);
      if (r.tempoRestanteSegundos !== undefined && r.tempoRestanteSegundos !== null) setRestante(r.tempoRestanteSegundos);
    } catch (e) {
      setRespostas((r) => {
        const novo = { ...r };
        if (anterior) novo[questao.questaoID] = anterior;
        else delete novo[questao.questaoID];
        return novo;
      });
      avisos.erro(e instanceof Error ? e.message : 'Não foi possível salvar a resposta.');
      if (e instanceof ApiError && (e.status === 409 || e.status === 400)) queryClient.invalidateQueries({ queryKey: chaves.aluno.tentativa(id) });
    } finally {
      setSalvando(null);
    }
  }

  if (!questao) return <p className="muted">Esta prova não tem questões.</p>;
  const pouco = restante !== null && restante <= 60;

  return (
    <section className="quiz-container" style={{ maxWidth: 'none', margin: 0 }} aria-labelledby="titulo-prova">
      <title>{`${tentativa.titulo} | Ducks`}</title>
      <div className="prova-topo">
        <span>
          Tentativa nº {tentativa.numeroTentativa} · iniciada em {dataHora(tentativa.iniciadoEm)}
        </span>
        {restante !== null && (
          <span className={`cronometro${pouco ? ' alerta' : ''}`} role="timer" aria-live={pouco ? 'assertive' : 'off'} aria-label={`Tempo restante: ${duracao(restante)}`}>
            <i className="ri-timer-line" aria-hidden="true" /> {duracao(restante)}
          </span>
        )}
      </div>
      <h1 id="titulo-prova" style={{ fontSize: '1.5rem', marginTop: 14 }}>
        {tentativa.titulo}
      </h1>
      <div style={{ marginTop: 14 }}>
        <BarraProgresso valor={(respondidas / Math.max(1, total)) * 100} rotulo={`${respondidas} de ${total} questões respondidas`} />
        <p className="muted" style={{ marginTop: 6 }}>
          {respondidas} de {total} respondidas
        </p>
      </div>

      <fieldset style={{ border: 'none', padding: 0, margin: 0 }}>
        <legend className="prova-enunciado">
          <strong>
            Questão {indice + 1} de {total}.
          </strong>{' '}
          {questao.enunciado}
        </legend>
        {questao.alternativas.map((a, i) => {
          const marcada = respostas[questao.questaoID] === a.alternativaID;
          return (
            <label key={a.alternativaID} className={`option${marcada ? ' selecionada' : ''}`}>
              <input
                type="radio"
                className="sr-only"
                name={`questao-${questao.questaoID}`}
                checked={marcada}
                onChange={() => escolher(a.alternativaID)}
                disabled={salvando !== null || finalizar.isPending}
              />
              <strong>{String.fromCharCode(65 + i)})</strong> {a.texto}
            </label>
          );
        })}
        <p className="muted" aria-live="polite" style={{ minHeight: 22 }}>
          {salvando === questao.questaoID ? 'Salvando resposta...' : respostas[questao.questaoID] ? 'Resposta salva.' : ''}
        </p>
      </fieldset>

      <div className="nav-buttons">
        <button type="button" className="btn-nav btn-nav-secundario" onClick={() => setIndice((i) => i - 1)} disabled={indice === 0}>
          <i className="ri-arrow-left-line" aria-hidden="true" /> Anterior
        </button>
        {indice < total - 1 ? (
          <button type="button" className="btn-nav btn-nav-primario" onClick={() => setIndice((i) => i + 1)}>
            Próxima <i className="ri-arrow-right-line" aria-hidden="true" />
          </button>
        ) : (
          <button type="button" className="btn-nav btn-nav-primario" onClick={() => setConfirmar(true)} disabled={finalizar.isPending}>
            Finalizar prova
          </button>
        )}
      </div>

      <nav aria-label="Mapa de questões">
        <div className="mapa-questoes">
          {questoes.map((q, i) => (
            <button
              key={q.questaoID}
              type="button"
              className={`${respostas[q.questaoID] ? 'respondida' : ''}${i === indice ? ' atual' : ''}`}
              aria-current={i === indice ? 'step' : undefined}
              aria-label={`Questão ${i + 1}${respostas[q.questaoID] ? ', respondida' : ', sem resposta'}`}
              onClick={() => setIndice(i)}
            >
              {i + 1}
            </button>
          ))}
        </div>
      </nav>
      {indice < total - 1 && (
        <p style={{ marginTop: 18 }}>
          <button type="button" className="botao-secundario" onClick={() => setConfirmar(true)} disabled={finalizar.isPending}>
            Finalizar agora
          </button>
        </p>
      )}

      <Confirmacao
        aberto={confirmar}
        titulo="Finalizar a prova?"
        mensagem={
          <p>
            {respondidas < total
              ? `Você respondeu ${respondidas} de ${total} questões. As questões em branco contam como erro.`
              : 'Você respondeu todas as questões.'}{' '}
            Depois de finalizar não é possível mudar as respostas.
          </p>
        }
        textoConfirmar="Finalizar e ver resultado"
        ocupado={finalizar.isPending}
        aoConfirmar={() => finalizar.mutate()}
        aoCancelar={() => setConfirmar(false)}
      />
    </section>
  );
}

function Resultado({ tentativa }: { tentativa: Tentativa }) {
  const r = tentativa.resultado;
  if (!r) return <p className="muted">O resultado desta tentativa ainda não está disponível.</p>;
  const feedback = [...r.feedback].sort((a, b) => a.ordem - b.ordem);
  return (
    <section className="quiz-container" style={{ maxWidth: 'none', margin: 0, textAlign: 'center' }}>
      <title>{`Resultado: ${tentativa.titulo} | Ducks`}</title>
      <h1 style={{ fontSize: '1.6rem' }}>{tentativa.titulo}</h1>
      <p className="muted">
        Tentativa nº {tentativa.numeroTentativa} · finalizada em {dataHora(tentativa.concluidoEm)}
      </p>
      <div className="resultado-valor">{percentual(r.notaPercentual)}</div>
      <p className={`resultado-situacao ${r.aprovado ? 'texto-sucesso' : 'texto-erro'}`}>
        <i className={r.aprovado ? 'ri-checkbox-circle-fill' : 'ri-close-circle-fill'} aria-hidden="true" />{' '}
        {r.aprovado ? 'Aprovado! Parabéns.' : 'Ainda não foi desta vez. Revise o conteúdo e tente de novo.'}
      </p>
      {r.tempoEsgotado && <p className="muted">O tempo acabou e a prova foi enviada automaticamente.</p>}
      <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', marginTop: 20 }}>
        <div className="stat-card"><p>Acertos</p><h2 style={{ fontSize: '1.6rem' }}>{r.acertos}</h2></div>
        <div className="stat-card"><p>Erros</p><h2 style={{ fontSize: '1.6rem' }}>{r.erros}</h2></div>
        <div className="stat-card"><p>Em branco</p><h2 style={{ fontSize: '1.6rem' }}>{r.emBranco}</h2></div>
        <div className="stat-card"><p>XP ganho</p><h2 style={{ fontSize: '1.6rem' }}>+{r.xpGanho}</h2></div>
      </div>
      <div className="hero-buttons" style={{ justifyContent: 'center', marginTop: 10 }}>
        <Link href={`/aluno/simulados/${tentativa.provaID}`} className="btn btn-primary">
          Ver simulado e tentativas
        </Link>
        <Link href="/aluno/desempenho" className="botao-secundario link-secundario">
          Meu desempenho
        </Link>
      </div>

      <h2 style={{ fontSize: '1.25rem', marginTop: 34, textAlign: 'left' }}>Correção comentada</h2>
      {feedback.map((f) => (
        <article key={f.questaoID} className={`feedback-item ${f.correta ? 'acerto' : 'erro'}`}>
          <h3 style={{ fontSize: '1rem' }}>
            {f.ordem}. {f.enunciado}
          </h3>
          <p className={`feedback-situacao ${f.correta ? 'texto-sucesso' : 'texto-erro'}`}>
            <i className={f.correta ? 'ri-check-line' : 'ri-close-line'} aria-hidden="true" />{' '}
            {f.correta ? 'Você acertou.' : f.alternativaSelecionadaID ? 'Você errou.' : 'Questão em branco.'}
          </p>
          <p style={{ marginTop: 6 }}>
            <strong>Resposta correta:</strong> {f.textoAlternativaCorreta}
          </p>
          {!f.correta && f.explicacaoAlternativaSelecionada && (
            <p style={{ marginTop: 6 }}>
              <strong>Sobre a sua resposta:</strong> {f.explicacaoAlternativaSelecionada}
            </p>
          )}
          {f.explicacaoAlternativaCorreta && (
            <p style={{ marginTop: 6 }}>
              <strong>Por que está correta:</strong> {f.explicacaoAlternativaCorreta}
            </p>
          )}
          {f.explicacaoQuestao && (
            <p style={{ marginTop: 6 }}>
              <strong>Explicação:</strong> {f.explicacaoQuestao}
            </p>
          )}
        </article>
      ))}
    </section>
  );
}
