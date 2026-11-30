'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { paginaInicial } from '@/lib/papeis';

/** Páginas de erro 403, 404 e 500 no visual do auth-card original. */
export function PaginaErro({
  codigo,
  titulo,
  texto,
  imagem,
  aoTentarNovamente,
  mostrarPainel = false
}: {
  codigo: string;
  titulo: string;
  texto: string;
  imagem: string;
  aoTentarNovamente?: () => void;
  mostrarPainel?: boolean;
}) {
  const { usuario } = useAuth();
  return (
    <main className="pagina-erro" id="conteudo" tabIndex={-1}>
      <div className="auth-card">
        <Image src={imagem} alt="" width={140} height={140} />
        <p className="codigo" aria-hidden="true">
          {codigo}
        </p>
        <h1 style={{ fontSize: '1.6rem', margin: '10px 0' }}>
          <span className="sr-only">Erro {codigo}: </span>
          {titulo}
        </h1>
        <p>{texto}</p>
        <div className="hero-buttons">
          {aoTentarNovamente && (
            <button type="button" className="btn btn-primary" onClick={aoTentarNovamente}>
              Tentar novamente
            </button>
          )}
          {mostrarPainel && usuario ? (
            <Link className="btn btn-primary" href={paginaInicial(usuario.papeis)}>
              Ir para meu painel
            </Link>
          ) : null}
          <Link className="btn btn-outline" href="/">
            Página inicial
          </Link>
        </div>
      </div>
    </main>
  );
}
