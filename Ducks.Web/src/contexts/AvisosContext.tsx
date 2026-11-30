'use client';

import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';

/** Avisos rápidos (toasts) de sucesso e erro, anunciados por leitores de tela. */
type TipoAviso = 'sucesso' | 'erro' | 'info';
interface Aviso {
  id: number;
  tipo: TipoAviso;
  texto: string;
}

interface AvisosContexto {
  avisar: (texto: string, tipo?: TipoAviso) => void;
  sucesso: (texto: string) => void;
  erro: (texto: string) => void;
}

const Contexto = createContext<AvisosContexto | null>(null);
const ICONE: Record<TipoAviso, string> = { sucesso: 'ri-checkbox-circle-line', erro: 'ri-error-warning-line', info: 'ri-information-line' };
const CLASSE: Record<TipoAviso, string> = { sucesso: 'alert-success', erro: 'alert-error', info: 'alert-info' };

export function AvisosProvider({ children }: { children: ReactNode }) {
  const [avisos, setAvisos] = useState<Aviso[]>([]);
  const proximo = useRef(1);

  const remover = useCallback((id: number) => setAvisos((lista) => lista.filter((a) => a.id !== id)), []);
  const avisar = useCallback(
    (texto: string, tipo: TipoAviso = 'info') => {
      const id = proximo.current++;
      setAvisos((lista) => [...lista.slice(-3), { id, tipo, texto }]);
      window.setTimeout(() => remover(id), tipo === 'erro' ? 8000 : 5000);
    },
    [remover]
  );

  const valor = useMemo(() => ({ avisar, sucesso: (t: string) => avisar(t, 'sucesso'), erro: (t: string) => avisar(t, 'erro') }), [avisar]);

  return (
    <Contexto.Provider value={valor}>
      {children}
      <div className="avisos-rapidos" aria-live="polite" aria-atomic="false">
        {avisos.map((a) => (
          <div key={a.id} className={`alert ${CLASSE[a.tipo]}`} role={a.tipo === 'erro' ? 'alert' : 'status'}>
            <i className={ICONE[a.tipo]} aria-hidden="true" />
            <span style={{ flex: 1 }}>{a.texto}</span>
            <button type="button" className="dialogo-fechar" style={{ minHeight: 24, minWidth: 24, fontSize: '1.1rem', color: 'inherit' }} onClick={() => remover(a.id)} aria-label="Fechar aviso">
              <i className="ri-close-line" aria-hidden="true" />
            </button>
          </div>
        ))}
      </div>
    </Contexto.Provider>
  );
}

export function useAvisos() {
  const ctx = useContext(Contexto);
  if (!ctx) throw new Error('useAvisos precisa estar dentro de <AvisosProvider>.');
  return ctx;
}
