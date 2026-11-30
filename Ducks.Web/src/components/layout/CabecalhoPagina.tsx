import Link from 'next/link';
import type { ReactNode } from 'react';

/** Título da página interna (h1 único por página) com descrição e ações. */
export function CabecalhoPagina({ titulo, descricao, acoes, voltar }: { titulo: string; descricao?: ReactNode; acoes?: ReactNode; voltar?: { href: string; texto: string } }) {
  return (
    <>
      {voltar && (
        <Link href={voltar.href} className="voltar">
          <i className="ri-arrow-left-line" aria-hidden="true" /> {voltar.texto}
        </Link>
      )}
      <div className="cabecalho-pagina">
        <div>
          <h1>{titulo}</h1>
          {descricao && <p>{descricao}</p>}
        </div>
        {acoes && <div className="acoes-linha">{acoes}</div>}
      </div>
    </>
  );
}
