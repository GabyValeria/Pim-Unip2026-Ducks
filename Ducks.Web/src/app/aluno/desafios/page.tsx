'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { alunoApi } from '@/lib/api/endpoints';
import { chaves } from '@/lib/chaves';
import { data, numero } from '@/lib/formatacao';
import { useMutacao } from '@/hooks/useMutacao';
import { CabecalhoPagina } from '@/components/layout/CabecalhoPagina';
import { Consulta, Vazio } from '@/components/ui/Estado';
import { Paginacao } from '@/components/ui/Paginacao';
import { registrarEvento } from '@/lib/analytics';
import type { AtividadeHistorico, DesafioEstudante, TipoRequisito } from '@/types/api';

const REQUISITO: Record<TipoRequisito, string> = {
  NENHUM: 'Sem requisito: basta participar e concluir',
  AULAS_CONCLUIDAS: 'aula(s) concluída(s)',
  SIMULADOS_APROVADOS: 'simulado(s) aprovado(s)',
  TRILHAS_CONCLUIDAS: 'trilha(s) concluída(s)',
  XP_TOTAL: 'XP total'
};

const SITUACOES = [
  { valor: 'disponiveis', texto: 'Disponíveis' },
  { valor: 'participando', texto: 'Participando' },
  { valor: 'concluidos', texto: 'Concluídos' },
  { valor: 'todos', texto: 'Todos' }
];

const diaLocal = (iso: string) => new Date(/Z|[+-]\d\d:?\d\d$/.test(iso) ? iso : `${iso}Z`).toDateString();

/** Semana atual e sequência de dias seguidos com atividade, calculadas do histórico real. */
function semana(itens: AtividadeHistorico[]) {
  const ativos = new Set(itens.map((i) => diaLocal(i.data)));
  const hoje = new Date();
  const inicio = new Date(hoje);
  inicio.setDate(hoje.getDate() - hoje.getDay());
  const dias = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(inicio);
    d.setDate(inicio.getDate() + i);
    return { data: d, ativo: ativos.has(d.toDateString()), hoje: d.toDateString() === hoje.toDateString() };
  });
  let sequencia = 0;
  const cursor = new Date(hoje);
  if (!ativos.has(cursor.toDateString())) cursor.setDate(cursor.getDate() - 1);
  while (ativos.has(cursor.toDateString())) {
    sequencia++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return { dias, sequencia };
}

export default function PaginaDesafios() {
  const [situacao, setSituacao] = useState('disponiveis');
  const [pagina, setPagina] = useState(1);
  const desde = useMemo(() => {
    const d = new Date();
    d.setDate(d.getDate() - 60);
    d.setHours(0, 0, 0, 0);
    return d.toISOString();
  }, []);
  const historico = useQuery({ queryKey: [...chaves.aluno.historico, 'sequencia', desde], queryFn: () => alunoApi.historico({ de: desde, pageSize: 100 }) });
  const desafios = useQuery({
    queryKey: [...chaves.aluno.desafios, situacao, pagina],
    queryFn: () => alunoApi.desafios({ situacao, page: pagina, pageSize: 10 })
  });
  const cal = historico.data ? semana(historico.data.items) : null;
  const mes = new Date().toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });

  return (
    <>
      <title>Metas e Desafios | Ducks</title>
      <CabecalhoPagina titulo="Metas e Desafios" descricao="Mantenha a consistência e ganhe recompensas." />

      <section className="calendar-card" aria-label="Sua semana de estudos">
        <div className="calendar-header">
          <h2 style={{ fontSize: '1.15rem', textTransform: 'capitalize' }}>{mes}</h2>
          <span className="sequencia-dias">
            <i className="ri-fire-fill" aria-hidden="true" /> {cal ? `${cal.sequencia} dia(s) seguidos estudando` : '—'}
          </span>
        </div>
        {cal ? (
          <ul className="days-grid" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
            {cal.dias.map((d) => (
              <li key={d.data.toDateString()}>
                <small>{d.data.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')}</small>
                <span
                  className={`day${d.ativo ? ' active' : ''}${d.hoje ? ' current' : ''}`}
                  aria-label={`${d.data.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric' })}: ${d.ativo ? 'com atividade' : 'sem atividade'}${d.hoje ? ' (hoje)' : ''}`}
                >
                  {d.ativo ? <i className="ri-fire-fill" aria-hidden="true" /> : d.data.getDate()}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted">{historico.isError ? 'Não foi possível carregar seu histórico.' : 'Carregando...'}</p>
        )}
      </section>

      <div className="filtros" role="group" aria-label="Filtrar desafios">
        <div className="campo" style={{ maxWidth: 260 }}>
          <label htmlFor="situacao-desafio">Situação</label>
          <select
            id="situacao-desafio"
            value={situacao}
            onChange={(e) => {
              setSituacao(e.target.value);
              setPagina(1);
            }}
          >
            {SITUACOES.map((s) => (
              <option key={s.valor} value={s.valor}>
                {s.texto}
              </option>
            ))}
          </select>
        </div>
      </div>

      <h2>Desafios</h2>
      <Consulta consulta={desafios}>
        {(r) =>
          r.items.length ? (
            <>
              <section className="metas-grid">
                {r.items.map((d) => (
                  <CartaoDesafio key={d.desafioID} desafio={d} />
                ))}
              </section>
              <Paginacao pagina={r.page} tamanho={r.pageSize} total={r.total} aoMudar={setPagina} />
            </>
          ) : (
            <Vazio
              texto={situacao === 'disponiveis' ? 'Nenhum desafio aberto agora. Volte mais tarde!' : 'Nenhum desafio nesta situação.'}
              icone="ri-focus-3-line"
            />
          )
        }
      </Consulta>
    </>
  );
}

function CartaoDesafio({ desafio: d }: { desafio: DesafioEstudante }) {
  const participando = d.statusParticipacao === 'EM_ANDAMENTO';
  const concluido = d.statusParticipacao === 'CONCLUIDO';
  const progresso = useQuery({
    queryKey: [...chaves.aluno.desafios, 'progresso', d.desafioID],
    queryFn: () => alunoApi.progressoDesafio(d.desafioID),
    enabled: participando
  });
  const participar = useMutacao(() => alunoApi.participarDesafio(d.desafioID), {
    sucesso: 'Você entrou no desafio. Boa sorte!',
    invalidar: [chaves.aluno.desafios, chaves.notificacoes, chaves.aluno.dashboard],
    aoConcluir: () => registrarEvento('desafio_participar')
  });
  const concluir = useMutacao(() => alunoApi.concluirDesafio(d.desafioID), {
    sucesso: (c) => `Desafio concluído! +${c.xpGanho} XP${c.nomeConquista ? ` e a conquista "${c.nomeConquista}"` : ''}.`,
    invalidar: [chaves.aluno.desafios, chaves.aluno.dashboard, chaves.aluno.conquistas, chaves.aluno.xp],
    aoConcluir: () => registrarEvento('desafio_concluido')
  });
  const p = progresso.data;
  const pct = concluido ? 100 : p ? Math.round(p.percentual) : 0;
  const meta = d.tipoRequisito === 'NENHUM' ? REQUISITO.NENHUM : `Meta: ${numero(d.metaRequisito)} ${REQUISITO[d.tipoRequisito]}`;

  return (
    <article className="meta-card" style={{ flexWrap: 'wrap' }}>
      <i
        className={concluido ? 'ri-checkbox-circle-fill' : participando ? 'ri-focus-3-line' : 'ri-sword-line'}
        aria-hidden="true"
        style={{ fontSize: '1.6rem', color: concluido ? '#16a34a' : 'var(--primary)' }}
      />
      <div style={{ flexGrow: 1, minWidth: 200 }}>
        <h3 style={{ marginBottom: 4, fontSize: '1rem' }}>{d.nome}</h3>
        <p className="meta-desc" style={{ marginBottom: 8 }}>
          {d.descricao}
        </p>
        <p className="meta-desc" style={{ marginBottom: 8 }}>
          {meta}
          {p && d.tipoRequisito !== 'NENHUM' && ` · você tem ${numero(p.atual)}`} · Recompensa: {d.recompensaXP} XP
          {d.nomeConquista && ` + conquista "${d.nomeConquista}"`}
          {d.fimEm && ` · até ${data(d.fimEm)}`}
          {d.trilhaID && (
            <>
              {' · '}
              <Link href={`/aluno/trilhas/${d.trilhaID}`}>ver trilha</Link>
            </>
          )}
        </p>
        {(participando || concluido) && (
          <div className="progress-container" role="progressbar" aria-label={`Progresso em ${d.nome}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
            <div className="progress-bar" style={{ width: `${pct}%` }} />
          </div>
        )}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        {(participando || concluido) && <span className="meta-percentual">{pct}%</span>}
        {concluido ? (
          <span className="selo selo-aprovado">
            <i className="ri-check-line" aria-hidden="true" /> Concluído em {data(d.concluidoEm)}
          </span>
        ) : participando ? (
          <button
            type="button"
            className="btn-acao"
            onClick={() => concluir.mutate()}
            disabled={!p?.podeConcluir || concluir.isPending}
            aria-busy={concluir.isPending}
            title={p && !p.podeConcluir ? 'Complete a meta para resgatar a recompensa' : undefined}
            style={{ border: 'none', cursor: p?.podeConcluir ? 'pointer' : 'not-allowed', opacity: p?.podeConcluir ? 1 : 0.6, font: 'inherit' }}
          >
            {concluir.isPending ? 'Resgatando...' : 'Resgatar recompensa'}
          </button>
        ) : (
          <button
            type="button"
            className="btn-acao"
            onClick={() => participar.mutate()}
            disabled={!d.vigente || participar.isPending}
            style={{ border: 'none', cursor: 'pointer', font: 'inherit' }}
          >
            {participar.isPending ? 'Entrando...' : d.vigente ? 'Participar' : 'Encerrado'}
          </button>
        )}
      </div>
    </article>
  );
}
