'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { alunoApi } from '@/lib/api/endpoints';
import { chaves } from '@/lib/chaves';
import { normalizar, percentual } from '@/lib/formatacao';
import { Consulta, Vazio } from '@/components/ui/Estado';
import { BarraProgresso } from '@/components/ui/Progresso';
import { CabecalhoPagina } from '@/components/layout/CabecalhoPagina';

/** Catálogo: trilhas publicadas, busca sem acento, filtro por categoria (matéria) e situação da matrícula. */
function Catalogo() {
  const params = useSearchParams();
  const router = useRouter();
  const [busca, setBusca] = useState(params.get('q') ?? '');
  const [materia, setMateria] = useState(params.get('categoria') ?? '');
  const [situacao, setSituacao] = useState(params.get('situacao') ?? '');

  const trilhas = useQuery({ queryKey: chaves.aluno.trilhas, queryFn: alunoApi.trilhas });
  const materias = useQuery({ queryKey: chaves.aluno.materias, queryFn: alunoApi.materias });
  const matriculas = useQuery({ queryKey: [...chaves.aluno.matriculas, 'todas'], queryFn: () => alunoApi.matriculas({ pageSize: 100 }) });

  // Mantém os filtros na URL (dá para compartilhar o link e voltar com o botão do navegador)
  useEffect(() => {
    const p = new URLSearchParams();
    if (busca.trim()) p.set('q', busca.trim());
    if (materia) p.set('categoria', materia);
    if (situacao) p.set('situacao', situacao);
    const q = p.toString();
    router.replace(`/aluno/trilhas${q ? `?${q}` : ''}`, { scroll: false });
  }, [busca, materia, situacao, router]);

  const nomeMateria = useMemo(() => new Map((materias.data ?? []).map((m) => [m.materiaID, m.nomeMateria])), [materias.data]);
  const matriculaPorTrilha = useMemo(() => new Map((matriculas.data?.items ?? []).filter((m) => m.status !== 'CANCELADA').map((m) => [m.trilhaID, m])), [matriculas.data]);

  return (
    <div className="pg-cursos">
      <title>Cursos e Trilhas | Ducks</title>
      <CabecalhoPagina titulo="Cursos e Trilhas" descricao="Escolha por onde continuar sua jornada hoje." />

      <div className="filtros" role="search">
        <div className="campo" style={{ flex: 3, minWidth: 220 }}>
          <label htmlFor="busca-trilha">Buscar curso ou trilha</label>
          <input id="busca-trilha" type="search" className="search-bar" style={{ marginBottom: 0 }} placeholder="Buscar curso ou trilha..." value={busca} onChange={(e) => setBusca(e.target.value)} autoComplete="off" />
        </div>
        <div className="campo">
          <label htmlFor="filtro-categoria">Categoria</label>
          <select id="filtro-categoria" value={materia} onChange={(e) => setMateria(e.target.value)}>
            <option value="">Todas</option>
            {(materias.data ?? []).map((m) => (
              <option key={m.materiaID} value={m.materiaID}>
                {m.nomeMateria} ({m.totalTrilhas})
              </option>
            ))}
          </select>
        </div>
        <div className="campo">
          <label htmlFor="filtro-situacao">Situação</label>
          <select id="filtro-situacao" value={situacao} onChange={(e) => setSituacao(e.target.value)}>
            <option value="">Todas</option>
            <option value="matriculado">Em andamento</option>
            <option value="concluida">Concluídas</option>
            <option value="nova">Ainda não comecei</option>
          </select>
        </div>
      </div>

      <Consulta consulta={trilhas} textoCarregando="Carregando trilhas...">
        {(lista) => {
          const termo = normalizar(busca);
          const filtradas = lista.filter((t) => {
            const m = matriculaPorTrilha.get(t.trilhaID);
            if (materia && String(t.materiaID) !== materia) return false;
            if (situacao === 'matriculado' && m?.status !== 'EM_ANDAMENTO') return false;
            if (situacao === 'concluida' && m?.status !== 'CONCLUIDA') return false;
            if (situacao === 'nova' && m) return false;
            return !termo || normalizar(`${t.nomeTrilha} ${t.descricao} ${nomeMateria.get(t.materiaID) ?? ''}`).includes(termo);
          });
          return (
            <>
              <p className="sr-only" role="status" aria-live="polite">
                {filtradas.length} trilha(s) encontrada(s).
              </p>
              {filtradas.length ? (
                <div className="cursos-grid">
                  {filtradas.map((t) => {
                    const m = matriculaPorTrilha.get(t.trilhaID);
                    return (
                      <article className="course-card" key={t.trilhaID}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                          <span className="badge-info">{nomeMateria.get(t.materiaID) ?? 'Trilha'}</span>
                          {m && <span className={`selo ${m.status === 'CONCLUIDA' ? 'selo-aprovado' : 'selo-info'}`}>{m.status === 'CONCLUIDA' ? 'Concluída' : 'Em andamento'}</span>}
                        </div>
                        <h2 style={{ fontSize: '1.2rem' }}>{t.nomeTrilha}</h2>
                        <p style={{ flex: 1 }}>{t.descricao || 'Sem descrição.'}</p>
                        {m && (
                          <>
                            <BarraProgresso valor={m.progressoPercentual} rotulo={`Progresso em ${t.nomeTrilha}`} amarela />
                            <small>{percentual(m.progressoPercentual)} concluído</small>
                          </>
                        )}
                        <Link className="btn-acao" href={`/aluno/trilhas/${t.trilhaID}`} style={{ alignSelf: 'flex-start' }} aria-label={`${m ? 'Continuar' : 'Ver trilha'}: ${t.nomeTrilha}`}>
                          {m ? 'Continuar' : 'Ver trilha'} <i className="ri-arrow-right-line" aria-hidden="true" />
                        </Link>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <Vazio texto={lista.length ? 'Nenhuma trilha encontrada com esses filtros.' : 'Ainda não há trilhas publicadas.'} icone="ri-search-line">
                  {lista.length > 0 && (
                    <button type="button" className="btn btn-pequeno" onClick={() => { setBusca(''); setMateria(''); setSituacao(''); }}>
                      Limpar filtros
                    </button>
                  )}
                </Vazio>
              )}
            </>
          );
        }}
      </Consulta>
    </div>
  );
}

export default function Trilhas() {
  return (
    <Suspense>
      <Catalogo />
    </Suspense>
  );
}
