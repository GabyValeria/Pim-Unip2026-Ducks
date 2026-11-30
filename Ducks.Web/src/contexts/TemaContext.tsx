'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

/**
 * Modo claro/escuro (a classe html.tema-escuro do CSS original).
 * "sistema" segue a preferência do aparelho. A escolha fica no navegador (preferência funcional).
 */
export type Tema = 'claro' | 'escuro' | 'sistema';
export const CHAVE_TEMA = 'ducks.tema';

interface TemaContexto {
  tema: Tema;
  escuro: boolean;
  definirTema: (tema: Tema) => void;
}

const Contexto = createContext<TemaContexto | null>(null);

function lerTema(): Tema {
  try {
    const v = window.localStorage.getItem(CHAVE_TEMA);
    return v === 'claro' || v === 'escuro' ? v : 'sistema';
  } catch {
    return 'sistema';
  }
}

export function TemaProvider({ children }: { children: ReactNode }) {
  const [tema, setTema] = useState<Tema>('sistema');
  const [sistemaEscuro, setSistemaEscuro] = useState(false);

  useEffect(() => {
    setTema(lerTema());
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    setSistemaEscuro(mq.matches);
    const ouvir = (e: MediaQueryListEvent) => setSistemaEscuro(e.matches);
    mq.addEventListener('change', ouvir);
    return () => mq.removeEventListener('change', ouvir);
  }, []);

  const escuro = tema === 'escuro' || (tema === 'sistema' && sistemaEscuro);

  useEffect(() => {
    document.documentElement.classList.toggle('tema-escuro', escuro);
  }, [escuro]);

  const definirTema = useCallback((novo: Tema) => {
    setTema(novo);
    try {
      if (novo === 'sistema') window.localStorage.removeItem(CHAVE_TEMA);
      else window.localStorage.setItem(CHAVE_TEMA, novo);
    } catch {
      /* armazenamento indisponível */
    }
  }, []);

  const valor = useMemo(() => ({ tema, escuro, definirTema }), [tema, escuro, definirTema]);
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}

export function useTema() {
  const ctx = useContext(Contexto);
  if (!ctx) throw new Error('useTema precisa estar dentro de <TemaProvider>.');
  return ctx;
}

/** Script curto rodado antes da página aparecer, para não "piscar" o tema claro. */
export const scriptTemaInicial = `try{var t=localStorage.getItem('${CHAVE_TEMA}');if(t==='escuro'||(t!=='claro'&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('tema-escuro')}catch(e){}`;
