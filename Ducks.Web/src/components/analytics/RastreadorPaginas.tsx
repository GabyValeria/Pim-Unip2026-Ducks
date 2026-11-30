'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { useConsentimento } from '@/contexts/ConsentimentoContext';
import { registrarPagina } from '@/lib/analytics';

/** Envia page_view ao GA4 a cada troca de página (só com consentimento; só o caminho, sem query). */
export function RastreadorPaginas() {
  const caminho = usePathname();
  const { consentimento } = useConsentimento();
  useEffect(() => {
    if (!consentimento?.analiticos) return;
    // Espera o título da nova página ser aplicado
    const t = window.setTimeout(() => registrarPagina(caminho), 300);
    return () => window.clearTimeout(t);
  }, [caminho, consentimento?.analiticos]);
  return null;
}
