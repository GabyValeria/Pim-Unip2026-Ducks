'use client';

import { useParams } from 'next/navigation';

/** Lê um parâmetro numérico da rota (ex.: /aluno/trilhas/[id]). NaN quando inválido. */
export function useIdRota(nome = 'id'): number {
  const params = useParams<Record<string, string>>();
  const valor = Number(params?.[nome]);
  return Number.isInteger(valor) && valor > 0 ? valor : NaN;
}
