import type { ReactNode } from 'react';
import { ProtegerArea } from '@/components/layout/ProtegerArea';
import { ACESSO_AREA } from '@/lib/papeis';

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <ProtegerArea papeis={ACESSO_AREA.moderador} entrada="equipe">
      {children}
    </ProtegerArea>
  );
}
