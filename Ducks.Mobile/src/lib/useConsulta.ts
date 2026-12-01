import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ApiError } from './erros';
import { aoSincronizar, comCache } from './offline';

export interface EstadoConsulta<T> {
  dados: T | null;
  carregando: boolean;
  /** Atualizando com dados já na tela (puxar para atualizar). */
  atualizando: boolean;
  erro: ApiError | null;
  /** Mostrando a cópia guardada no aparelho (sem conexão). */
  doCache: boolean;
  recarregar: () => Promise<void>;
  definirDados: (f: (atual: T | null) => T | null) => void;
}

/**
 * Consulta com os 4 estados das telas (carregando, vazio, erro, offline):
 * - guarda cópia local por usuário (chave) e usa a cópia quando não há conexão;
 * - recarrega quando a tela volta a ficar visível e quando a fila offline é enviada.
 */
export function useConsulta<T>(chave: string | null, consulta: () => Promise<T>, opcoes: { recarregarAoFocar?: boolean } = {}): EstadoConsulta<T> {
  // Os dados ficam marcados com a chave: ao trocar de chave (ex.: outro filtro), os antigos somem na hora.
  const [estado, setEstado] = useState<{ chave: string | null; dados: T | null }>({ chave: null, dados: null });
  const dados = estado.chave === chave ? estado.dados : null;
  const [carregando, setCarregando] = useState(!!chave);
  const [atualizando, setAtualizando] = useState(false);
  const [erro, setErro] = useState<ApiError | null>(null);
  const [doCache, setDoCache] = useState(false);
  const consultaRef = useRef(consulta);
  useEffect(() => {
    consultaRef.current = consulta;
  });
  const temDados = useRef(false);
  const montado = useRef(true);

  useEffect(() => {
    montado.current = true;
    return () => {
      montado.current = false;
    };
  }, []);

  const executar = useCallback(async () => {
    if (!chave) return;
    if (temDados.current) setAtualizando(true);
    else {
      setCarregando(true);
      setErro(null);
    }
    try {
      const r = await comCache(chave, () => consultaRef.current());
      if (!montado.current) return;
      setEstado({ chave, dados: r.dados });
      temDados.current = true;
      setDoCache(r.doCache);
      setErro(null);
    } catch (e) {
      if (!montado.current) return;
      setErro(e instanceof ApiError ? e : new ApiError('Algo deu errado. Tente de novo.', -1));
    } finally {
      if (montado.current) {
        setCarregando(false);
        setAtualizando(false);
      }
    }
  }, [chave]);

  useEffect(() => {
    temDados.current = false;
    void executar();
  }, [executar]);

  const primeiraVez = useRef(true);
  useFocusEffect(
    useCallback(() => {
      if (primeiraVez.current) {
        primeiraVez.current = false;
        return;
      }
      if (opcoes.recarregarAoFocar !== false) void executar();
    }, [executar, opcoes.recarregarAoFocar])
  );

  useEffect(() => aoSincronizar(() => void executar()), [executar]);

  const definirDados = useCallback((f: (atual: T | null) => T | null) => setEstado((e) => ({ chave: e.chave, dados: f(e.dados) })), []);
  return { dados, carregando, atualizando, erro, doCache, recarregar: executar, definirDados };
}
