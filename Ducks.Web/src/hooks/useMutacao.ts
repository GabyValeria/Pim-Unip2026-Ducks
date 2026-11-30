'use client';

import { useMutation, useQueryClient, type QueryKey } from '@tanstack/react-query';
import { useAvisos } from '@/contexts/AvisosContext';

/**
 * Mutação padrão: mostra aviso de sucesso/erro e atualiza as listas afetadas (invalida as consultas),
 * para a tela refletir o que foi gravado no banco sem recarregar a página.
 */
export function useMutacao<TDados, TVariaveis = void>(
  funcao: (variaveis: TVariaveis) => Promise<TDados>,
  { sucesso, invalidar = [], aoConcluir }: { sucesso?: string | ((d: TDados) => string); invalidar?: QueryKey[]; aoConcluir?: (d: TDados, v: TVariaveis) => void } = {}
) {
  const queryClient = useQueryClient();
  const avisos = useAvisos();
  return useMutation({
    mutationFn: funcao,
    onSuccess: async (dados, variaveis) => {
      await Promise.all(invalidar.map((queryKey) => queryClient.invalidateQueries({ queryKey })));
      if (sucesso) avisos.sucesso(typeof sucesso === 'function' ? sucesso(dados) : sucesso);
      aoConcluir?.(dados, variaveis);
    },
    onError: (erro: Error) => avisos.erro(erro.message)
  });
}
