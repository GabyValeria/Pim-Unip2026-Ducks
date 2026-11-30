'use client';

import Link from 'next/link';
import { useConsentimento } from '@/contexts/ConsentimentoContext';

/** Rodapé original + links obrigatórios de privacidade, termos e cookies. */
export function RodapePublico() {
  const { abrirPainel } = useConsentimento();
  return (
    <footer className="footer">
      <div className="container">
        <nav className="footer-links" aria-label="Institucional">
          <Link href="/sobre">Sobre o projeto</Link>
          <Link href="/privacidade">Política de Privacidade</Link>
          <Link href="/termos">Termos de Uso</Link>
          <Link href="/cookies">Política de Cookies</Link>
          <button type="button" onClick={abrirPainel}>
            Preferências de cookies
          </button>
          <Link href="/login/equipe">Acesso administrativo</Link>
        </nav>
        <div className="footer-bottom">© 2026 Ducks • Todos os direitos reservados.</div>
      </div>
    </footer>
  );
}
