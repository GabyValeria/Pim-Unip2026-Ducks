import type { ReactNode } from 'react';
import { CabecalhoPublico } from './CabecalhoPublico';
import { RodapePublico } from './RodapePublico';

export function LayoutPublico({ children }: { children: ReactNode }) {
  return (
    <>
      <CabecalhoPublico />
      <main id="conteudo" tabIndex={-1}>
        {children}
      </main>
      <RodapePublico />
    </>
  );
}
