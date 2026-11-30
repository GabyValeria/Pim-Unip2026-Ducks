'use client';

import { notFound, useParams, useRouter } from 'next/navigation';
import { useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { moderacaoApi } from '@/lib/api/endpoints';
import { chaves } from '@/lib/chaves';
import { dataHora } from '@/lib/formatacao';
import { regras } from '@/lib/validacao';
import { useIdRota } from '@/hooks/useIdRota';
import { useMutacao } from '@/hooks/useMutacao';
import { CabecalhoPagina } from '@/components/layout/CabecalhoPagina';
import { Consulta } from '@/components/ui/Estado';
import { Dialogo } from '@/components/ui/Dialogo';
import { CampoArea } from '@/components/ui/Campo';
import { NOME_ACAO, NOME_TIPO, SeloStatus } from '@/components/ui/Selo';
import { DetalhesConteudo } from '@/components/moderacao/DetalhesConteudo';
import { ApiError } from '@/lib/api/erros';
import { registrarEvento } from '@/lib/analytics';

const TIPOS = ['trilha', 'modulo', 'aula', 'questao', 'simulado'];
type Acao = 'aprovar' | 'rejeitar' | 'remover';

/** Revisão de um conteúdo: ver como o aluno verá, histórico e decisão com justificativa. */
export default function RevisarConteudo() {
  const { tipo } = useParams<{ tipo: string }>();
  const id = useIdRota();
  const router = useRouter();
  const valido = TIPOS.includes(tipo) && !Number.isNaN(id);
  const item = useQuery({ queryKey: chaves.moderacao.item(tipo, id), queryFn: () => moderacaoApi.item(tipo, id), enabled: valido });
  const [acao, setAcao] = useState<Acao | null>(null);

  if (!valido || (item.error instanceof ApiError && item.error.status === 404)) notFound();

  return (
    <Consulta consulta={item}>
      {(i) => (
        <>
          <title>{`Revisar: ${i.titulo} | Ducks`}</title>
          <CabecalhoPagina
            voltar={{ href: '/moderador/fila', texto: 'Voltar para a fila' }}
            titulo={i.titulo}
            descricao={`${NOME_TIPO[i.tipo] ?? i.tipo} nº ${i.conteudoID}`}
            acoes={<SeloStatus status={i.status} />}
          />
          <div className="dashboard-grid">
            <section className="table-card" aria-labelledby="titulo-conteudo">
              <h2 id="titulo-conteudo" style={{ fontSize: '1.2rem', marginBottom: 12 }}>
                Conteúdo
              </h2>
              <DetalhesConteudo tipo={i.tipo} detalhes={i.detalhes} />
            </section>
            <div>
              <section className="table-card" aria-labelledby="titulo-decisao">
                <h2 id="titulo-decisao" style={{ fontSize: '1.2rem', marginBottom: 12 }}>
                  Decisão
                </h2>
                {i.status === 'PENDENTE' ? (
                  <div className="acoes-linha" style={{ flexDirection: 'column', gap: 10 }}>
                    <button type="button" className="btn-action btn-approve" onClick={() => setAcao('aprovar')}>
                      <i className="ri-check-line" aria-hidden="true" /> Aprovar e publicar
                    </button>
                    <button type="button" className="btn-action btn-reject" onClick={() => setAcao('rejeitar')}>
                      <i className="ri-arrow-go-back-line" aria-hidden="true" /> Pedir correção
                    </button>
                    <button type="button" className="btn-action btn-read" onClick={() => setAcao('remover')}>
                      <i className="ri-delete-bin-line" aria-hidden="true" /> Remover
                    </button>
                  </div>
                ) : i.status === 'REMOVIDO' ? (
                  <p className="muted">Este conteúdo foi removido e não aparece para os alunos.</p>
                ) : (
                  <>
                    <p className="muted" style={{ marginBottom: 10 }}>
                      {i.status === 'APROVADO' ? 'Já publicado.' : 'Não está na fila agora.'} Ainda é possível removê-lo se houver problema.
                    </p>
                    <button type="button" className="btn-action btn-reject" onClick={() => setAcao('remover')}>
                      <i className="ri-delete-bin-line" aria-hidden="true" /> Remover conteúdo
                    </button>
                  </>
                )}
              </section>
              <section className="table-card" style={{ marginTop: 22 }} aria-labelledby="titulo-historico">
                <h2 id="titulo-historico" style={{ fontSize: '1.2rem', marginBottom: 12 }}>
                  Histórico
                </h2>
                {i.historico.length ? (
                  <ol style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                    {i.historico.map((h) => (
                      <li key={h.revisaoID} className="activity-item" style={{ alignItems: 'flex-start' }}>
                        <span>
                          <strong style={{ color: 'var(--dark)' }}>{NOME_ACAO[h.acao] ?? h.acao}</strong>
                          {h.nomeUsuario && <small className="muted"> por {h.nomeUsuario}</small>}
                          {h.justificativa && (
                            <>
                              <br />
                              <small>“{h.justificativa}”</small>
                            </>
                          )}
                        </span>
                        <small className="muted">{dataHora(h.criadoEm)}</small>
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="muted">Sem registros.</p>
                )}
              </section>
            </div>
          </div>
          {acao && <Decidir acao={acao} tipo={tipo} id={id} aoFechar={() => setAcao(null)} aoConcluir={() => router.push('/moderador/fila')} />}
        </>
      )}
    </Consulta>
  );
}

const TEXTO: Record<Acao, { titulo: string; botao: string; descricao: string; rotulo: string; sucesso: string }> = {
  aprovar: { titulo: 'Aprovar conteúdo', botao: 'Aprovar', descricao: 'O conteúdo passa a aparecer para os alunos.', rotulo: 'Comentário para o curador (opcional)', sucesso: 'Conteúdo aprovado e publicado.' },
  rejeitar: { titulo: 'Pedir correção', botao: 'Pedir correção', descricao: 'O conteúdo volta para o curador com a sua justificativa.', rotulo: 'O que precisa ser corrigido', sucesso: 'Correção pedida ao curador.' },
  remover: { titulo: 'Remover conteúdo', botao: 'Remover', descricao: 'O conteúdo deixa de aparecer para os alunos. A decisão fica no histórico.', rotulo: 'Motivo da remoção', sucesso: 'Conteúdo removido.' }
};

function Decidir({ acao, tipo, id, aoFechar, aoConcluir }: { acao: Acao; tipo: string; id: number; aoFechar: () => void; aoConcluir: () => void }) {
  const [texto, setTexto] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const t = TEXTO[acao];
  const decidir = useMutacao(
    () => (acao === 'aprovar' ? moderacaoApi.aprovar(tipo, id, texto.trim()) : acao === 'rejeitar' ? moderacaoApi.rejeitar(tipo, id, texto.trim()) : moderacaoApi.remover(tipo, id, texto.trim())),
    {
      sucesso: t.sucesso,
      invalidar: [chaves.moderacao.tudo, chaves.curadoria.tudo, chaves.aluno.tudo, chaves.notificacoes, chaves.admin.metricas],
      aoConcluir: () => {
        registrarEvento('moderacao_decisao', { acao });
        aoFechar();
        aoConcluir();
      }
    }
  );
  function enviar(e: FormEvent) {
    e.preventDefault();
    const msg = acao === 'aprovar' ? regras.maximo(texto, 1000) : regras.tamanho(texto, 5, 1000, 'A justificativa');
    setErro(msg);
    if (!msg) decidir.mutate();
  }
  return (
    <Dialogo aberto aoFechar={aoFechar} titulo={t.titulo} descricao={t.descricao}>
      <form onSubmit={enviar} noValidate>
        <CampoArea rotulo={t.rotulo} value={texto} onChange={(e) => setTexto(e.target.value)} erro={erro} maxLength={1000} required={acao !== 'aprovar'} />
        <div className="dialogo-acoes">
          <button type="button" className="botao-secundario" onClick={aoFechar} disabled={decidir.isPending}>
            Cancelar
          </button>
          <button type="submit" className={acao === 'aprovar' ? 'botao-primario' : 'botao-perigo'} disabled={decidir.isPending} aria-busy={decidir.isPending}>
            {decidir.isPending ? 'Salvando...' : t.botao}
          </button>
        </div>
      </form>
    </Dialogo>
  );
}
