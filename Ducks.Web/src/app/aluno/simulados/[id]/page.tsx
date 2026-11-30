'use client';

import Link from 'next/link';
import { notFound, useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { alunoApi } from '@/lib/api/endpoints';
import { chaves } from '@/lib/chaves';
import { dataHora, percentual } from '@/lib/formatacao';
import { useIdRota } from '@/hooks/useIdRota';
import { useMutacao } from '@/hooks/useMutacao';
import { Consulta } from '@/components/ui/Estado';
import { ApiError } from '@/lib/api/erros';
import { registrarEvento } from '@/lib/analytics';

/** Detalhe do simulado e início da tentativa (a API retoma a tentativa aberta, se houver). */
export default function DetalheSimulado() {
  const id = useIdRota();
  const router = useRouter();
  const simulado = useQuery({ queryKey: chaves.aluno.simulado(id), queryFn: () => alunoApi.simulado(id), enabled: !Number.isNaN(id) });
  const tentativas = useQuery({ queryKey: [...chaves.aluno.tentativas, 'prova', id], queryFn: () => alunoApi.tentativas({ provaID: id, pageSize: 20, ordem: 'desc' }), enabled: !Number.isNaN(id) });
  const iniciar = useMutacao(() => alunoApi.iniciarTentativa(id), {
    invalidar: [chaves.aluno.tentativas, chaves.aluno.simulados, chaves.notificacoes],
    aoConcluir: (r) => {
      // A API devolve a própria tentativa (201 se criou agora, 200 se retomou a que estava aberta).
      registrarEvento('inicio_simulado');
      router.push(`/aluno/tentativas/${r.provaUsuarioID}`);
    }
  });

  if (Number.isNaN(id) || (simulado.error instanceof ApiError && simulado.error.status === 404)) notFound();

  return (
    <div style={{ maxWidth: 860 }}>
      <Link href="/aluno/simulados" className="voltar">
        <i className="ri-arrow-left-line" aria-hidden="true" /> Voltar para Provas e Simulados
      </Link>
      <Consulta consulta={simulado}>
        {(s) => {
          const esgotado = s.tentativasRestantes === 0 && !s.tentativaEmAndamentoID;
          return (
            <section className="quiz-container" style={{ maxWidth: 'none', margin: 0 }}>
              <title>{`${s.titulo} | Ducks`}</title>
              <h1 style={{ fontSize: '1.7rem' }}>{s.titulo}</h1>
              {s.descricao && <p style={{ marginTop: 10 }}>{s.descricao}</p>}
              <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', marginTop: 24 }}>
                <div className="stat-card"><p>Questões</p><h2 style={{ fontSize: '1.6rem' }}>{s.numeroQuestoes}</h2></div>
                <div className="stat-card"><p>Tempo</p><h2 style={{ fontSize: '1.6rem' }}>{s.tempoLimiteMinutos ? `${s.tempoLimiteMinutos} min` : 'Livre'}</h2></div>
                <div className="stat-card"><p>Aprovação</p><h2 style={{ fontSize: '1.6rem' }}>{s.notaMinimaAprovacao}%</h2></div>
                <div className="stat-card"><p>Recompensa</p><h2 style={{ fontSize: '1.6rem' }}>{s.recompensaXP} XP</h2></div>
              </div>
              <ul style={{ lineHeight: 1.9, paddingLeft: 20 }}>
                <li>Suas respostas são salvas a cada clique; você pode sair e continuar depois{s.tempoLimiteMinutos ? ', mas o tempo continua correndo' : ''}.</li>
                <li>O gabarito e a explicação de cada questão aparecem quando você finalizar.</li>
                <li>O XP é proporcional à nota e nunca passa de {s.recompensaXP} XP neste simulado.</li>
                <li>{s.maxTentativas ? `Você pode fazer até ${s.maxTentativas} tentativa(s); restam ${s.tentativasRestantes ?? 0}.` : 'Tentativas ilimitadas.'}</li>
              </ul>
              <div className="nav-buttons" style={{ justifyContent: 'flex-start' }}>
                <button type="button" className="btn btn-primary" onClick={() => iniciar.mutate()} disabled={iniciar.isPending || esgotado} aria-busy={iniciar.isPending}>
                  {iniciar.isPending ? 'Abrindo...' : s.tentativaEmAndamentoID ? 'Continuar tentativa' : esgotado ? 'Tentativas esgotadas' : 'Iniciar simulado'}
                </button>
              </div>

              <h2 style={{ fontSize: '1.2rem', marginTop: 34 }}>Minhas tentativas</h2>
              <Consulta consulta={tentativas}>
                {(t) =>
                  t.items.length ? (
                    <table className="modern-table tabela-rotulada">
                      <thead>
                        <tr>
                          <th scope="col">Tentativa</th>
                          <th scope="col">Início</th>
                          <th scope="col">Nota</th>
                          <th scope="col">Resultado</th>
                        </tr>
                      </thead>
                      <tbody>
                        {t.items.map((x) => (
                          <tr key={x.provaUsuarioID}>
                            <td data-label="Tentativa">nº {x.numeroTentativa}</td>
                            <td data-label="Início">{dataHora(x.iniciadoEm)}</td>
                            <td data-label="Nota">{x.status === 'CONCLUIDA' ? percentual(x.notaPercentual) : '—'}</td>
                            <td data-label="Resultado">
                              <Link href={`/aluno/tentativas/${x.provaUsuarioID}`} style={{ fontWeight: 600 }}>
                                {x.status === 'EM_ANDAMENTO' ? 'Continuar' : x.aprovado ? 'Aprovado · ver correção' : 'Não aprovado · ver correção'}
                              </Link>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <p className="muted">Você ainda não fez este simulado.</p>
                  )
                }
              </Consulta>
            </section>
          );
        }}
      </Consulta>
    </div>
  );
}
