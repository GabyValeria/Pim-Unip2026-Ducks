'use client';

import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { paginaInicial } from '@/lib/papeis';

/** Botões do topo da página inicial: levam ao painel quando a pessoa já está conectada. */
export function AcoesInicio() {
  const { status, usuario } = useAuth();
  return (
    <div className="hero-buttons">
      {status === 'autenticado' && usuario ? (
        <Link className="btn btn-primary" href={paginaInicial(usuario.papeis)}>
          Continuar estudando
        </Link>
      ) : (
        <Link className="btn btn-primary" href="/cadastro">
          Começar Agora
        </Link>
      )}
      <Link className="btn btn-outline" href="/#funcionalidades">
        Explorar Plataforma
      </Link>
    </div>
  );
}
