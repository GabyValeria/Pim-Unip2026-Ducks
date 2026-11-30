'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { lerConsentimento, salvarConsentimento, type Consentimento } from '@/lib/consentimento';
import { ativarAnalytics, desativarAnalytics } from '@/lib/analytics';

interface ConsentimentoContexto {
  /** null = o visitante ainda não escolheu (o banner aparece). */
  consentimento: Consentimento | null;
  carregado: boolean;
  aceitarTodos: () => void;
  rejeitarNaoEssenciais: () => void;
  salvar: (analiticos: boolean) => void;
  painelAberto: boolean;
  abrirPainel: () => void;
  fecharPainel: () => void;
}

const Contexto = createContext<ConsentimentoContexto | null>(null);

export function ConsentimentoProvider({ children }: { children: ReactNode }) {
  const [consentimento, setConsentimento] = useState<Consentimento | null>(null);
  const [carregado, setCarregado] = useState(false);
  const [painelAberto, setPainelAberto] = useState(false);

  useEffect(() => {
    setConsentimento(lerConsentimento());
    setCarregado(true);
  }, []);

  // Analytics só roda com consentimento válido para a categoria "análise".
  useEffect(() => {
    if (!carregado) return;
    if (consentimento?.analiticos) ativarAnalytics();
    else desativarAnalytics();
  }, [consentimento, carregado]);

  const salvar = useCallback((analiticos: boolean) => {
    setConsentimento(salvarConsentimento(analiticos));
    setPainelAberto(false);
  }, []);

  const valor = useMemo(
    () => ({
      consentimento,
      carregado,
      aceitarTodos: () => salvar(true),
      rejeitarNaoEssenciais: () => salvar(false),
      salvar,
      painelAberto,
      abrirPainel: () => setPainelAberto(true),
      fecharPainel: () => setPainelAberto(false)
    }),
    [consentimento, carregado, salvar, painelAberto]
  );
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useConsentimento() {
  const ctx = useContext(Contexto);
  if (!ctx) throw new Error('useConsentimento precisa estar dentro de <ConsentimentoProvider>.');
  return ctx;
}
