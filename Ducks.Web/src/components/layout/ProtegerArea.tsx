'use client';

import { useEffect, type ReactNode } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/contexts/AuthContext';
import { ehEquipe, temPapel } from '@/lib/papeis';
import type { Papel } from '@/types/api';
import { AppShell } from './AppShell';

/**
 * Rota protegida: sem sessão vai para o login certo; com papel errado vai para /acesso-negado (403).
 * Isto só organiza a navegação. Quem decide de verdade é a API, que confere o token em cada rota.
 */
export function ProtegerArea({ papeis, children, entrada = 'aluno' }: { papeis?: Papel[]; children: ReactNode; entrada?: 'aluno' | 'equipe' }) {
  const { status, usuario, saindo } = useAuth();
  const router = useRouter();
  const caminho = usePathname();
  const temUsuario = !!usuario;
  const permitido = temUsuario && (!papeis || temPapel(usuario.papeis, ...papeis));

  useEffect(() => {
    if (saindo) return; // saída intencional: quem chamou "Sair" escolhe o destino
    if (status === 'anonimo') {
      router.replace(`${entrada === 'equipe' ? '/login/equipe' : '/login'}?proximo=${encodeURIComponent(caminho)}`);
    } else if (status === 'autenticado' && temUsuario && !permitido) {
      router.replace('/acesso-negado');
    }
  }, [status, temUsuario, permitido, router, caminho, entrada, saindo]);

  if (status !== 'autenticado' || !permitido) {
    return (
      <div className="carregando-tela" role="status" aria-live="polite">
        <i className="ri-loader-4-line ri-spin" style={{ fontSize: '2rem', color: 'var(--secondary)' }} aria-hidden="true" />
        <p>{status === 'carregando' ? 'Carregando sua sessão...' : 'Redirecionando...'}</p>
      </div>
    );
  }
  return <AppShell>{children}</AppShell>;
}

/** Áreas comuns a todos os perfis logados (perfil, notificações). */
export function ProtegerLogado({ children }: { children: ReactNode }) {
  const { usuario } = useAuth();
  return <ProtegerArea entrada={usuario && ehEquipe(usuario.papeis) ? 'equipe' : 'aluno'}>{children}</ProtegerArea>;
}
