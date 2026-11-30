'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useQuery, keepPreviousData } from '@tanstack/react-query';
import { alunoApi } from '@/lib/api/endpoints';
import { chaves } from '@/lib/chaves';
import { percentual } from '@/lib/formatacao';
import { Consulta, Vazio } from '@/components/ui/Estado';
import { Paginacao } from '@/components/ui/Paginacao';
import { CabecalhoPagina } from '@/components/layout/CabecalhoPagina';
import { useDebounce } from '@/hooks/useDebounce';

/** Provas e simulados publicados, com busca, filtro por trilha e paginação feitos pela API. */
export default function Simulados() {
  const [busca, setBusca] = useState('');
  const [trilhaID, setTrilhaID] = useState('');
  const [pagina, setPagina] = useState(1);
  const termo = useDebounce(busca.trim(), 350);
  const trilhas = useQuery({ queryKey: chaves.aluno.trilhas, queryFn: alunoApi.trilhas });
  const simulados = useQuery({
    queryKey: [...chaves.aluno.simulados, termo, trilhaID, pagina],
    queryFn: () => alunoApi.simulados({ busca: termo || undefined, trilhaID: trilhaID ? Number(trilhaID) : undefined, page: pagina, pageSize: 12 }),
    placeholderData: keepPreviousData
  });

  return (
    <>
      <title>Provas e Simulados | Ducks</title>
      <CabecalhoPagina titulo="Provas e Simulados" descricao="Teste seus conhecimentos com correção automática e explicação de cada questão." acoes={<Link className="botao-secundario" href="/aluno/desempenho" style={{ textDecoration: 'none' }}>Ver meus resultados</Link>} />
      <div className="filtros" role="search">
        <div className="campo" style={{ flex: 2 }}>
          <label htmlFor="busca-simulado">Buscar</label>
          <input id="busca-simulado" type="search" placeholder="Título do simulado" value={busca} onChange={(e) => { setBusca(e.target.value); setPagina(1); }} />
        </div>
        <div className="campo">
          <label htmlFor="filtro-trilha">Trilha</label>
          <select id="filtro-trilha" value={trilhaID} onChange={(e) => { setTrilhaID(e.target.value); setPagina(1); }}>
            <option value="">Todas</option>
            {(trilhas.data ?? []).map((t) => (
              <option key={t.trilhaID} value={t.trilhaID}>
                {t.nomeTrilha}
              </option>
            ))}
          </select>
        </div>
      </div>
      <Consulta consulta={simulados} textoCarregando="Carregando simulados...">
        {(r) =>
          r.items.length ? (
            <>
              <div className="cursos-grid">
                {r.items.map((s) => (
                  <article className="course-card" key={s.provaID}>
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      {s.tentativaEmAndamentoID && <span className="selo selo-pendente"><i className="ri-time-line" aria-hidden="true" /> Em andamento</span>}
                      {s.melhorNota != null && (
                        <span className={`selo ${s.melhorNota >= s.notaMinimaAprovacao ? 'selo-aprovado' : 'selo-rejeitado'}`}>
                          Melhor nota {percentual(s.melhorNota)} {s.melhorNota >= s.notaMinimaAprovacao ? '· aprovado' : '· não aprovado'}
                        </span>
                      )}
                    </div>
                    <h2 style={{ fontSize: '1.15rem' }}>{s.titulo}</h2>
                    {s.descricao && <p>{s.descricao}</p>}
                    <ul className="muted" style={{ listStyle: 'none', lineHeight: 1.8 }}>
                      <li><i className="ri-question-line" aria-hidden="true" /> {s.numeroQuestoes} questões</li>
                      <li><i className="ri-timer-line" aria-hidden="true" /> {s.tempoLimiteMinutos ? `${s.tempoLimiteMinutos} min` : 'Sem limite de tempo'}</li>
                      <li><i className="ri-medal-line" aria-hidden="true" /> Até {s.recompensaXP} XP · aprovação com {s.notaMinimaAprovacao}%</li>
                      <li><i className="ri-repeat-line" aria-hidden="true" /> {s.tentativasRestantes == null ? 'Tentativas ilimitadas' : `${s.tentativasRestantes} tentativa(s) restante(s)`}</li>
                    </ul>
                    <Link className="btn-acao" href={`/aluno/simulados/${s.provaID}`} style={{ alignSelf: 'flex-start' }} aria-label={`${s.tentativaEmAndamentoID ? 'Continuar' : 'Ver detalhes'}: ${s.titulo}`}>
                      {s.tentativaEmAndamentoID ? 'Continuar' : 'Ver detalhes'}
                    </Link>
                  </article>
                ))}
              </div>
              <Paginacao pagina={r.page} tamanho={r.pageSize} total={r.total} aoMudar={setPagina} />
            </>
          ) : (
            <Vazio texto={termo || trilhaID ? 'Nenhum simulado encontrado com esses filtros.' : 'Ainda não há simulados publicados.'} icone="ri-file-list-3-line" />
          )
        }
      </Consulta>
    </>
  );
}
