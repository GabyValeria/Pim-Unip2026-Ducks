import type { Metadata } from 'next';
import { PaginaErro } from '@/components/layout/PaginaErro';

export const metadata: Metadata = { title: 'Acesso negado' };

export default function AcessoNegado() {
  return (
    <PaginaErro
      codigo="403"
      titulo="Acesso negado"
      texto="Seu perfil não tem permissão para abrir esta área. Se precisar de acesso, fale com um administrador."
      imagem="/assets/patofundoverde.png"
      mostrarPainel
    />
  );
}
