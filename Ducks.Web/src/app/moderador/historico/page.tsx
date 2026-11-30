'use client';

import Link from 'next/link';
import { useState } from 'react';
import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { moderacaoApi } from '@/lib/api/endpoints';
import { chaves } from '@/lib/chaves';
import { dataHora } from '@/lib/formatacao';
import { CabecalhoPagina } from '@/components/layout/CabecalhoPagina';
import { Consulta, Vazio } from '@/components/ui/Estado';
import { Paginacao } from '@/components/ui/Paginacao';
import { NOME_ACAO, NOME_TIPO, SeloStatus } from '@/components/ui/Selo';
import { rotaRevisao } from '@/components/moderacao/rotas';

/** Histórico de decisões de moderação (quem fez, quando e por quê). */
export default function HistoricoModeracao() {
  const [tipo, setTipo] = useState('');
  const [acao, setAcao] = useState('');
  const [pagina, setPagina] = useState(1);
  const filtro = { tipo: tipo || undefined, acao: acao || undefined, page: pagina, pageSize: 20 };
  const historico = useQuery({ queryKey: [...chaves.moderacao.historico, filtro], queryFn: () => moderacaoApi.historico(filtro), placeholderData: keepPreviousData });

  return (
    <>
      <title>Histórico de Moderação | Ducks</title>
      <CabecalhoPagina titulo="Histórico de Moderação" descricao="Todas as decisões registradas, com justificativa e responsável." />
      <div className="filtros">
        <div className="campo">
          <label htmlFor="tipo-hist">Tipo</label>
          <select id="tipo-hist" value={tipo} onChange={(e) => { setTipo(e.target.value); setPagina(1); }}>
            <option value="">Todos</option>
            {Object.entries(NOME_TIPO).map(([v, t]) => (
              <option key={v} value={v}>
                {t}
              </option>
            ))}
          </select>
        </div>
        <div className="campo">
          <label htmlFor="acao-hist">Ação</label>
          <select id="acao-hist" value={acao} onChange={(e) => { setAcao(e.target.value); setPagina(1); }}>
            <option value="">Todas</option>
            {Object.entries(NOME_ACAO).map(([v, t]) => (
              <option key={v} value={v}>
                {t}
              </option>
            ))}
          </select>
        </div>
      </div>
      <section className="table-card">
        <Consulta consulta={historico}>
          {(r) =>
            r.items.length ? (
              <>
                <table className="modern-table tabela-rotulada">
                  <thead>
                    <tr>
                      <th scope="col">Data</th>
                      <th scope="col">Conteúdo</th>
                      <th scope="col">Ação</th>
                      <th scope="col">Resultado</th>
                      <th scope="col">Justificativa</th>
                      <th scope="col">Responsável</th>
                    </tr>
                  </thead>
                  <tbody>
                    {r.items.map((h) => (
                      <tr key={h.revisaoID}>
                        <td data-label="Data">{dataHora(h.criadoEm)}</td>
                        <td data-label="Conteúdo">
                          <Link href={rotaRevisao(h.tipo, h.conteudoID)} style={{ fontWeight: 600 }}>
                            {NOME_TIPO[h.tipo] ?? h.tipo} nº {h.conteudoID}
                          </Link>
                        </td>
                        <td data-label="Ação">{NOME_ACAO[h.acao] ?? h.acao}</td>
                        <td data-label="Resultado">
                          <SeloStatus status={h.statusNovo} />
                        </td>
                        <td data-label="Justificativa" className="texto-curto">
                          {h.justificativa || <span className="muted">—</span>}
                        </td>
                        <td data-label="Responsável">{h.nomeUsuario ?? `Usuário ${h.usuarioID}`}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <Paginacao pagina={r.page} tamanho={r.pageSize} total={r.total} aoMudar={setPagina} />
              </>
            ) : (
              <Vazio texto="Nenhuma decisão registrada com esses filtros." icone="ri-history-line" />
            )
          }
        </Consulta>
      </section>
    </>
  );
}
