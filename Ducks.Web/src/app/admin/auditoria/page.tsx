'use client';

import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { adminApi } from '@/lib/api/endpoints';
import { chaves } from '@/lib/chaves';
import { dataHora, normalizar } from '@/lib/formatacao';
import { CabecalhoPagina } from '@/components/layout/CabecalhoPagina';
import { Consulta, Vazio } from '@/components/ui/Estado';
import { nomeAcaoAuditoria } from '@/components/admin/auditoria';

const POR_PAGINA = 25;

/** Auditoria: as 100 ações mais recentes registradas pela API (LogsAuditoria). */
export default function PaginaAuditoria() {
  const logs = useQuery({ queryKey: chaves.admin.auditoria, queryFn: adminApi.auditoria });
  const [acao, setAcao] = useState('');
  const [busca, setBusca] = useState('');
  const [limite, setLimite] = useState(POR_PAGINA);
  const acoes = useMemo(() => Array.from(new Set(logs.data?.map((l) => l.acao) ?? [])).sort(), [logs.data]);

  return (
    <>
      <title>Auditoria | Ducks</title>
      <CabecalhoPagina
        titulo="Auditoria"
        descricao="Registro das ações importantes: quem fez, o quê e quando. Mostra as 100 mais recentes."
        acoes={
          <button type="button" className="botao-secundario" onClick={() => logs.refetch()} disabled={logs.isFetching}>
            <i className="ri-refresh-line" aria-hidden="true" /> {logs.isFetching ? 'Atualizando...' : 'Atualizar'}
          </button>
        }
      />
      <div className="filtros" role="search">
        <div className="campo">
          <label htmlFor="acao-auditoria">Ação</label>
          <select id="acao-auditoria" value={acao} onChange={(e) => { setAcao(e.target.value); setLimite(POR_PAGINA); }}>
            <option value="">Todas</option>
            {acoes.map((a) => (
              <option key={a} value={a}>
                {nomeAcaoAuditoria(a)}
              </option>
            ))}
          </select>
        </div>
        <div className="campo">
          <label htmlFor="busca-auditoria">Buscar nos detalhes ou nº do usuário</label>
          <input id="busca-auditoria" type="search" value={busca} onChange={(e) => { setBusca(e.target.value); setLimite(POR_PAGINA); }} />
        </div>
      </div>
      <section className="table-card">
        <Consulta consulta={logs}>
          {(lista) => {
            const termo = normalizar(busca);
            const filtrados = lista.filter((l) => (!acao || l.acao === acao) && (!termo || normalizar(`${l.detalhes} ${l.usuario}`).includes(termo)));
            if (!filtrados.length) return <Vazio texto={lista.length ? 'Nenhum registro com esses filtros.' : 'Nenhuma ação registrada ainda.'} icone="ri-file-shield-2-line" />;
            return (
              <>
                <table className="modern-table tabela-rotulada">
                  <thead>
                    <tr>
                      <th scope="col">Data</th>
                      <th scope="col">Usuário</th>
                      <th scope="col">Ação</th>
                      <th scope="col">Detalhes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtrados.slice(0, limite).map((l) => (
                      <tr key={l.logID}>
                        <td data-label="Data">{dataHora(l.dataHora)}</td>
                        <td data-label="Usuário">nº {l.usuario}</td>
                        <td data-label="Ação">{nomeAcaoAuditoria(l.acao)}</td>
                        <td data-label="Detalhes" className="texto-curto">
                          {l.detalhes}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="muted" style={{ marginTop: 14 }}>
                  Mostrando {Math.min(limite, filtrados.length)} de {filtrados.length} registro(s).
                </p>
                {limite < filtrados.length && (
                  <button type="button" className="botao-secundario" style={{ marginTop: 10 }} onClick={() => setLimite((x) => x + POR_PAGINA)}>
                    Mostrar mais
                  </button>
                )}
              </>
            );
          }}
        </Consulta>
      </section>
    </>
  );
}
