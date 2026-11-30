import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';

/** Moldura das telas de login/cadastro (auth-page + auth-card do site original). */
export function CartaoAuth({ titulo, subtitulo, children, largo = false }: { titulo: string; subtitulo: string; children: ReactNode; largo?: boolean }) {
  return (
    <main className="auth-page" id="conteudo" tabIndex={-1}>
      <div className={`auth-card${largo ? ' largo' : ''}`}>
        <Link href="/" aria-label="Ducks, página inicial">
          <Image src="/assets/logo.png" alt="Ducks" width={186} height={56} className="auth-logo" priority />
        </Link>
        <h1 style={{ fontSize: '1.4rem', marginBottom: 5 }}>{titulo}</h1>
        <p>{subtitulo}</p>
        {children}
        <p style={{ textAlign: 'center', marginTop: 15, fontSize: '0.9rem', marginBottom: 0 }}>
          <Link href="/" className="link-voltar-inicio">
            ← Voltar para o início
          </Link>
        </p>
      </div>
    </main>
  );
}
