import type { Metadata } from 'next';
import { PaginaErro } from '@/components/layout/PaginaErro';

export const metadata: Metadata = { title: 'Erro no servidor' };

/** Página 500 acessível por link (ex.: quando a API fica fora do ar). */
export default function ErroServidor() {
  return (
    <PaginaErro
      codigo="500"
      titulo="Erro no servidor"
      texto="O servidor não conseguiu responder agora. Aguarde alguns instantes e tente novamente."
      imagem="/assets/patofundoroxo.png"
    />
  );
}
