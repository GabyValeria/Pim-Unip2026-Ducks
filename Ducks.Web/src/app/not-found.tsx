import type { Metadata } from 'next';
import { PaginaErro } from '@/components/layout/PaginaErro';

export const metadata: Metadata = { title: 'Página não encontrada' };

export default function NaoEncontrada() {
  return (
    <PaginaErro
      codigo="404"
      titulo="Página não encontrada"
      texto="O endereço pode ter mudado ou o conteúdo não está mais disponível."
      imagem="/assets/patofundoazul.png"
    />
  );
}
