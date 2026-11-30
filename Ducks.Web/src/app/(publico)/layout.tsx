import type { ReactNode } from 'react';
import { LayoutPublico } from '@/components/layout/LayoutPublico';

export default function Layout({ children }: { children: ReactNode }) {
  return <LayoutPublico>{children}</LayoutPublico>;
}
