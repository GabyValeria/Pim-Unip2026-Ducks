'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState, type ReactNode } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { iniciais } from '@/lib/formatacao';
import { NOME_PAPEL } from '@/lib/papeis';
import { montarMenu } from './menus';
import { useNotificacoes } from '@/hooks/useNotificacoes';

/**
 * Estrutura das áreas internas do site original: sidebar branca à esquerda (vira gaveta no celular),
 * topbar com o usuário e o conteúdo da página.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const { usuario, sair } = useAuth();
  const caminho = usePathname();
  const router = useRouter();
  const [aberta, setAberta] = useState(false);
  const notificacoes = useNotificacoes();

  useEffect(() => setAberta(false), [caminho]);
  useEffect(() => {
    if (!aberta) return;
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setAberta(false);
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  }, [aberta]);

  if (!usuario) return null;
  const secoes = montarMenu(usuario.papeis);
  const ativo = (href: string, exato?: boolean) => (exato ? caminho === href : caminho === href || caminho.startsWith(`${href}/`));
  const papelPrincipal = usuario.papeis.map((p) => NOME_PAPEL[p]).join(', ');

  async function encerrar() {
    await sair();
    router.replace('/');
  }

  return (
    <div className="dashboard-layout">
      <button
        type="button"
        className="sidebar-toggle"
        aria-label={aberta ? 'Fechar menu' : 'Abrir menu'}
        aria-expanded={aberta}
        aria-controls="menu-lateral"
        onClick={() => setAberta((v) => !v)}
      >
        <i className={aberta ? 'ri-close-line' : 'ri-menu-line'} aria-hidden="true" />
      </button>
      <div className={`sidebar-fundo${aberta ? ' visivel' : ''}`} onClick={() => setAberta(false)} aria-hidden="true" />

      <aside className={`sidebar${aberta ? ' aberta' : ''}`} id="menu-lateral" aria-label="Menu lateral">
        <Link href="/" className="logo" aria-label="Ducks, página inicial">
          <Image src="/assets/logo.png" alt="Ducks" width={159} height={48} />
        </Link>
        <nav aria-label="Áreas do sistema">
          {secoes.map((secao) => (
            <div key={secao.titulo}>
              {secoes.length > 2 && <p className="sidebar-secao">{secao.titulo}</p>}
              <ul className="sidebar-menu">
                {secao.itens.map((item) => (
                  <li key={item.href}>
                    <Link href={item.href} className={ativo(item.href, item.exato) ? 'active' : undefined} aria-current={ativo(item.href, item.exato) ? 'page' : undefined}>
                      <i className={item.icone} aria-hidden="true" /> <span>{item.texto}</span>
                      {item.href === '/notificacoes' && notificacoes.total > 0 && (
                        <span className="selo selo-pendente" style={{ marginLeft: 'auto' }}>
                          {notificacoes.total}
                          <span className="sr-only"> novas</span>
                        </span>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <div className="sidebar-sair">
          <button type="button" onClick={encerrar}>
            <i className="ri-logout-box-line" aria-hidden="true" /> <span>Sair</span>
          </button>
        </div>
      </aside>

      <div className="main-content">
        <header className="topbar">
          <div>
            <p className="muted" style={{ margin: 0 }}>
              {papelPrincipal}
            </p>
            <strong style={{ fontFamily: 'Montserrat, sans-serif', color: 'var(--dark)', fontSize: '1.1rem' }}>Olá, {usuario.nome} 👋</strong>
          </div>
          <div className="topbar-acoes">
            <Link href="/notificacoes" className="icone-sino" aria-label={`Notificações${notificacoes.total ? `: ${notificacoes.total} novas` : ''}`}>
              <i className="ri-notification-3-line" aria-hidden="true" />
              {notificacoes.total > 0 && (
                <span className="contador" aria-hidden="true">
                  {notificacoes.total > 9 ? '9+' : notificacoes.total}
                </span>
              )}
            </Link>
            <Link href="/perfil" className="topbar-usuario" aria-label="Meu perfil">
              <span className="avatar" aria-hidden="true">
                {iniciais(usuario.nome)}
              </span>
            </Link>
          </div>
        </header>
        <main id="conteudo" tabIndex={-1}>
          {children}
        </main>
      </div>
    </div>
  );
}
