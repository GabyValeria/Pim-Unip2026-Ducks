'use client';

import { useEffect } from 'react';
import { PaginaErro } from '@/components/layout/PaginaErro';

/** Erro inesperado em qualquer página (500). Não mostra detalhes técnicos ao usuário. */
export default function ErroPagina({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error('Erro na página', error.digest ?? '');
  }, [error]);
  return (
    <PaginaErro
      codigo="500"
      titulo="Algo deu errado"
      texto="Tivemos um problema ao mostrar esta página. Tente de novo; se continuar, avise a equipe Ducks."
      imagem="/assets/patofundoroxo.png"
      aoTentarNovamente={reset}
    />
  );
}
