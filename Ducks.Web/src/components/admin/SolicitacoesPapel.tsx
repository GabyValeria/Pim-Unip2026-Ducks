'use client';

import { useQuery } from '@tanstack/react-query';
import { solicitacoesPapelApi } from '@/lib/api/solicitacoesPapel';
import { NOME_PAPEL } from '@/lib/papeis';
import { data } from '@/lib/formatacao';
import { useMutacao } from '@/hooks/useMutacao';
import { Consulta, Vazio } from '@/components/ui/Estado';

// Começa com 'admin' para ser atualizada junto com as outras listas do painel.
const CHAVE = ['admin', 'solicitacoes-papel'] as const;

/** Lista de pedidos de perfil aguardando decisão (tela Usuários do administrador). */
export function SolicitacoesPapel() {
  const pendentes = useQuery({ queryKey: CHAVE, queryFn: solicitacoesPapelApi.pendentes });
  const opcoes = { invalidar: [[...CHAVE], ['admin', 'usuarios']] };
  const aprovar = useMutacao((id: number) => solicitacoesPapelApi.aprovar(id), { ...opcoes, sucesso: 'Pedido aprovado. O usuário deve entrar de novo.' });
  const rejeitar = useMutacao((id: number) => solicitacoesPapelApi.rejeitar(id), { ...opcoes, sucesso: 'Pedido recusado.' });
  const ocupado = aprovar.isPending || rejeitar.isPending;

  return (
    <section className="setting-section" aria-labelledby="titulo-pedidos-perfil" style={{ marginTop: 24 }}>
      <h2 id="titulo-pedidos-perfil" style={{ fontSize: '1.2rem', marginBottom: 14 }}>
        Pedidos de mudança de perfil
      </h2>
      <Consulta consulta={pendentes}>
        {(lista) =>
          lista.length === 0 ? (
            <Vazio texto="Nenhum pedido aguardando análise." />
          ) : (
            <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 12 }}>
              {lista.map((s) => (
                <li key={s.solicitacaoID} style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ minWidth: 0 }}>
                    <strong style={{ overflowWrap: 'anywhere' }}>{s.nomeUsuario}</strong> <small>({s.email})</small>
                    <div>
                      Quer ser <strong>{NOME_PAPEL[s.papelSolicitado] ?? s.papelSolicitado}</strong> · {data(s.criadoEm)}
                    </div>
                    {s.mensagem && <small style={{ overflowWrap: 'anywhere' }}>“{s.mensagem}”</small>}
                  </div>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button type="button" className="botao-secundario" disabled={ocupado} onClick={() => rejeitar.mutate(s.solicitacaoID)}>
                      Recusar
                    </button>
                    <button type="button" className="botao-primario" disabled={ocupado} onClick={() => aprovar.mutate(s.solicitacaoID)}>
                      Aprovar
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )
        }
      </Consulta>
    </section>
  );
}
