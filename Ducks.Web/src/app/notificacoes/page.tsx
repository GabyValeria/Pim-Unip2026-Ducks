'use client';

import Link from 'next/link';
import { useNotificacoes } from '@/hooks/useNotificacoes';
import { CabecalhoPagina } from '@/components/layout/CabecalhoPagina';
import { Carregando, Erro, Vazio } from '@/components/ui/Estado';

/** Notificações: avisos montados da situação real do usuário na API, atualizados a cada minuto. */
export default function PaginaNotificacoes() {
  const n = useNotificacoes();
  return (
    <>
      <title>Notificações | Ducks</title>
      <CabecalhoPagina
        titulo="Notificações"
        descricao="O que precisa da sua atenção agora. A lista se atualiza sozinha a cada minuto."
        acoes={
          <button type="button" className="botao-secundario" onClick={() => n.refetch()} disabled={n.isFetching} aria-busy={n.isFetching}>
            <i className="ri-refresh-line" aria-hidden="true" /> {n.isFetching ? 'Atualizando...' : 'Atualizar'}
          </button>
        }
      />
      {n.isPending ? (
        <Carregando />
      ) : n.isError ? (
        <Erro erro={n.error} aoTentarNovamente={() => n.refetch()} />
      ) : n.itens.length ? (
        <ul className="metas-grid" style={{ listStyle: 'none', padding: 0 }}>
          {n.itens.map((item) => (
            <li key={item.id} className="meta-card">
              <i className={item.icone} aria-hidden="true" style={{ fontSize: '1.6rem', color: 'var(--primary)' }} />
              <div style={{ flexGrow: 1 }}>
                <h2 style={{ fontSize: '1rem', marginBottom: 4 }}>{item.titulo}</h2>
                <p className="meta-desc">{item.texto}</p>
              </div>
              <Link href={item.href} className="btn-acao">
                Abrir
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <Vazio texto="Tudo em dia! Você não tem notificações no momento." icone="ri-notification-off-line" />
      )}
    </>
  );
}
