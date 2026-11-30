import type { ReactNode } from 'react';
import { ProtegerLogado } from '@/components/layout/ProtegerArea';

export default function Layout({ children }: { children: ReactNode }) {
  return <ProtegerLogado>{children}</ProtegerLogado>;
}
