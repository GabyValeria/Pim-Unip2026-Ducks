'use client';

import Image from 'next/image';
import { useQuery } from '@tanstack/react-query';
import { alunoApi, contaApi } from '@/lib/api/endpoints';
import { chaves } from '@/lib/chaves';
import { data, numero } from '@/lib/formatacao';
import { CabecalhoPagina } from '@/components/layout/CabecalhoPagina';
import { Consulta, Vazio } from '@/components/ui/Estado';

const IMAGENS = ['patofundoazul.png', 'patofundoverde.png', 'patofundoroxo.png'];

/** Conquistas (conquistas.html): nível, XP e o catálogo de medalhas com as que o aluno já ganhou. */
export default function PaginaConquistas() {
  const xp = useQuery({ queryKey: chaves.aluno.xp, queryFn: alunoApi.meuXp, retry: false });
  const conquistas = useQuery({ queryKey: chaves.aluno.conquistas, queryFn: contaApi.conquistas });

  return (
    <>
      <title>Conquistas | Ducks</title>
      <CabecalhoPagina titulo="Minhas Conquistas" descricao="Colecione troféus e evolua seu nível." />

      <section aria-label="Seu nível e XP" style={{ marginTop: 20 }}>
        {xp.isPending ? (
          <p className="muted">Carregando seu XP...</p>
        ) : (
          <div className="xp-card">
            <div>
              <small>Nível atual</small>
              <strong>{xp.data ? `Nível ${xp.data.nivelAtualID}` : 'Nível 1'}</strong>
            </div>
            <div>
              <small>XP total</small>
              <strong>{numero(xp.data?.totalXP ?? 0)} XP</strong>
            </div>
            {conquistas.data && (
              <div>
                <small>Conquistas</small>
                <strong>
                  {conquistas.data.filter((c) => c.conquistadaEm).length} de {conquistas.data.length}
                </strong>
              </div>
            )}
          </div>
        )}
      </section>

      <Consulta consulta={conquistas}>
        {(lista) =>
          lista.length ? (
            <section className="conquistas-grid" aria-label="Conquistas">
              {lista.map((c, i) => {
                const ganha = !!c.conquistadaEm;
                return (
                  <article key={c.conquistaID} className={`badge-card ${ganha ? 'conquistada' : 'bloqueada'}`}>
                    <Image src={`/assets/${IMAGENS[i % IMAGENS.length]}`} className="badge-img" alt="" width={60} height={60} />
                    <div className="badge-info">
                      <h2 style={{ margin: '10px 0 5px 0', fontSize: '1rem' }}>{c.nome}</h2>
                      <p>{c.descricao}</p>
                      {c.xpNecessario > 0 && <p style={{ marginTop: 4 }}>Requer {numero(c.xpNecessario)} XP</p>}
                      <span className={`status-badge${ganha ? '' : ' bloqueada'}`} style={{ display: 'inline-block', marginTop: 8 }}>
                        {ganha ? `CONQUISTADO EM ${data(c.conquistadaEm)}` : (
                          <>
                            <i className="ri-lock-line" aria-hidden="true" /> BLOQUEADA
                          </>
                        )}
                      </span>
                    </div>
                  </article>
                );
              })}
            </section>
          ) : (
            <Vazio texto="Nenhuma conquista cadastrada ainda pela administração." icone="ri-trophy-line" />
          )
        }
      </Consulta>
    </>
  );
}
