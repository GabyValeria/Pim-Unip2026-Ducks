'use client';

import { useEffect, useState } from 'react';

/** Espera o usuário parar de digitar antes de consultar a API. */
export function useDebounce<T>(valor: T, atraso = 300): T {
  const [atual, setAtual] = useState(valor);
  useEffect(() => {
    const t = window.setTimeout(() => setAtual(valor), atraso);
    return () => window.clearTimeout(t);
  }, [valor, atraso]);
  return atual;
}
