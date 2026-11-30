'use client';

import Link from 'next/link';
import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { moderacaoApi } from '@/lib/api/endpoints';
import { chaves } from '@/lib/chaves';
import { dataHora } from '@/lib/formatacao';
import { useDebounce } from '@/hooks/useDebounce';
import { CabecalhoPagina } from '@/components/layout/CabecalhoPagina';
import { Consulta, Vazio } from '@/components/ui/Estado';
import { Paginacao } from '@/components/ui/Paginacao';
import { NOME_TIPO } from '@/components/ui/Selo';
import { rotaRevisao } from '@/components/moderacao/rotas';

/** Validação de conteúdo (validar-conteudo.html): fila de itens enviados pelos curadores. */
export default function FilaModeracao() {
  const [tipo, setTipo] = useState('');
  const [busca, setBusca] = useState('');
  const [pagina, setPagina] = useState(1);
  const termo = useDebounce(busca.trim(), 350);
  const filtro = { tipo: tipo || undefined, busca: termo || undefined, page: pagina, pageSize: 15 };
  const fila = useQuery({ queryKey: [...chaves.moderacao.pendentes, filtro], queryFn: () => moderacaoApi.pendentes(filtro), placeholderData: keepPreviousData, refetchInterval: 60_000 });

  return (
    <>
      <title>Validar Conteúdo | Ducks</title>
      <CabecalhoPagina titulo="Validação de Conteúdo" descricao="Revise, aprove ou peça correções nas submissões dos curadores." />
      <div className="filtros" role="search">
        <div className="campo">
          <label htmlFor="busca-fila">Buscar pelo título</label>
          <input id="busca-fila" type="search" value={busca} onChange={(e) => { setBusca(e.target.value); setPagina(1); }} />
        </div>
        <div className="campo">
          <label htmlFor="tipo-fila">Tipo</label>
          <select id="tipo-fila" value={tipo} onChange={(e) => { setTipo(e.target.value); setPagina(1); }}>
            <option value="">Todos</option>
            {Object.entries(NOME_TIPO).map(([v, t]) => (
              <option key={v} value={v}>
                {t}
              </option>
            ))}
          </select>
        </div>
      </div>
      <section className="table-card">
        <Consulta consulta={fila}>
          {(r) =>
            r.items.length ? (
              <>
                <table className="modern-table tabela-rotulada">
                  <thead>
                    <tr>
                      <th scope="col">Conteúdo</th>
                      <th scope="col">Tipo</th>
                      <th scope="col">Enviado em</th>
                      <th scope="col">Ações</th>
                    </tr>
                  </thead>
                  <tbody>
                    {r.items.map((i) => (
                      <tr key={`${i.tipo}-${i.conteudoID}`}>
                        <td data-label="Conteúdo" className="texto-curto">
                          <strong>{i.titulo}</strong>
                          {i.contexto && (
                            <>
                              <br />
                              <small className="muted">{i.contexto}</small>
                            </>
                          )}
                        </td>
                        <td data-label="Tipo">{NOME_TIPO[i.tipo] ?? i.tipo}</td>
                        <td data-label="Enviado em">{dataHora(i.enviadoEm)}</td>
                        <td data-label="Ações">
                          <Link href={rotaRevisao(i.tipo, i.conteudoID)} className="btn-action btn-read" style={{ textDecoration: 'none' }}>
                            <i className="ri-eye-line" aria-hidden="true" /> Revisar
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <Paginacao pagina={r.page} tamanho={r.pageSize} total={r.total} aoMudar={setPagina} />
              </>
            ) : (
              <Vazio texto={tipo || termo ? 'Nada na fila com esses filtros.' : 'Fila vazia. Nenhum conteúdo aguardando revisão.'} icone="ri-check-double-line" />
            )
          }
        </Consulta>
      </section>
    </>
  );
}
