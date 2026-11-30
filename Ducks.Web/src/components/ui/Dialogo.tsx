'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

/**
 * Janela modal acessível: role="dialog", título associado, foco preso dentro dela,
 * Esc fecha, e o foco volta para o botão que abriu.
 */
export function Dialogo({
  aberto,
  aoFechar,
  titulo,
  descricao,
  children,
  largo = false
}: {
  aberto: boolean;
  aoFechar: () => void;
  titulo: string;
  descricao?: string;
  children: ReactNode;
  largo?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const idTitulo = useId();
  const idDescricao = useId();
  const aoFecharRef = useRef(aoFechar);
  aoFecharRef.current = aoFechar;

  useEffect(() => {
    if (!aberto) return;
    const anterior = document.activeElement as HTMLElement | null;
    const caixa = ref.current;
    const focaveis = () =>
      Array.from(caixa?.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])') ?? []);
    // Primeiro campo do formulário, senão o primeiro botão
    const primeiro = caixa?.querySelector<HTMLElement>('input:not([disabled]), select, textarea') ?? focaveis()[1] ?? focaveis()[0];
    primeiro?.focus();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const teclado = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        aoFecharRef.current();
      } else if (e.key === 'Tab') {
        const lista = focaveis();
        if (!lista.length) return;
        const [inicio, fim] = [lista[0], lista[lista.length - 1]];
        if (e.shiftKey && document.activeElement === inicio) {
          e.preventDefault();
          fim.focus();
        } else if (!e.shiftKey && document.activeElement === fim) {
          e.preventDefault();
          inicio.focus();
        }
      }
    };
    document.addEventListener('keydown', teclado);
    return () => {
      document.removeEventListener('keydown', teclado);
      document.body.style.overflow = overflow;
      anterior?.focus?.();
    };
  }, [aberto]);

  if (!aberto || typeof document === 'undefined') return null;
  return createPortal(
    <div className="dialogo-fundo" onMouseDown={(e) => e.target === e.currentTarget && aoFechar()}>
      <div
        ref={ref}
        className={`dialogo${largo ? ' largo' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={idTitulo}
        aria-describedby={descricao ? idDescricao : undefined}
      >
        <button type="button" className="dialogo-fechar" onClick={aoFechar} aria-label="Fechar">
          <i className="ri-close-line" aria-hidden="true" />
        </button>
        <h2 id={idTitulo}>{titulo}</h2>
        {descricao && (
          <p id={idDescricao} className="muted" style={{ marginBottom: 12 }}>
            {descricao}
          </p>
        )}
        {children}
      </div>
    </div>,
    document.body
  );
}

/** Pede confirmação antes de uma ação destrutiva ou definitiva. */
export function Confirmacao({
  aberto,
  titulo,
  mensagem,
  textoConfirmar = 'Confirmar',
  perigo = false,
  ocupado = false,
  aoConfirmar,
  aoCancelar
}: {
  aberto: boolean;
  titulo: string;
  mensagem: ReactNode;
  textoConfirmar?: string;
  perigo?: boolean;
  ocupado?: boolean;
  aoConfirmar: () => void;
  aoCancelar: () => void;
}) {
  return (
    <Dialogo aberto={aberto} aoFechar={aoCancelar} titulo={titulo}>
      <div>{mensagem}</div>
      <div className="dialogo-acoes">
        <button type="button" className="botao-secundario" onClick={aoCancelar} disabled={ocupado}>
          Cancelar
        </button>
        <button type="button" className={perigo ? 'botao-perigo' : 'botao-primario'} onClick={aoConfirmar} disabled={ocupado} aria-busy={ocupado}>
          {ocupado ? 'Aguarde...' : textoConfirmar}
        </button>
      </div>
    </Dialogo>
  );
}
