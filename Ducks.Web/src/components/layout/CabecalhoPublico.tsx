'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { paginaInicial } from '@/lib/papeis';

const LINKS = [
  { href: '/', texto: 'Início' },
  { href: '/sobre', texto: 'Sobre o projeto' },
  { href: '/#funcionalidades', texto: 'Funcionalidades' },
  { href: '/#como-funciona', texto: 'Como funciona' }
];

/** Cabeçalho da página inicial original (logo, menu e botões Entrar/Cadastrar). */
export function CabecalhoPublico() {
  const [aberto, setAberto] = useState(false);
  const caminho = usePathname();
  const { status, usuario } = useAuth();

  useEffect(() => setAberto(false), [caminho]);

  return (
    <header className="header">
      <div className={`container navbar${aberto ? ' menu-aberto' : ''}`}>
        <Link href="/" className="logo" aria-label="Ducks, página inicial">
          <Image src="/assets/logo.png" alt="Ducks" width={159} height={48} priority />
        </Link>

        <nav aria-label="Principal">
          <ul className="nav-links" id="menu-principal">
            {LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} aria-current={caminho === l.href ? 'page' : undefined}>
                  {l.texto}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="nav-actions">
          {status === 'autenticado' && usuario ? (
            <Link className="btn btn-primary" href={paginaInicial(usuario.papeis)}>
              Ir para meu painel
            </Link>
          ) : (
            <>
              <Link className="btn btn-outline" href="/login">
                Entrar
              </Link>
              <Link className="btn btn-primary" href="/cadastro">
                Cadastrar
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="menu-mobile"
          aria-label={aberto ? 'Fechar menu' : 'Abrir menu'}
          aria-expanded={aberto}
          aria-controls="menu-principal"
          onClick={() => setAberto((v) => !v)}
        >
          <i className={aberto ? 'ri-close-line' : 'ri-menu-3-line'} aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}
