import type { SimuladoEstudante } from './tipos';

/** Melhor simulado para começar agora: em andamento, depois inédito, depois o de menor nota com tentativas sobrando. */
export function escolherSimulado(lista: SimuladoEstudante[]): SimuladoEstudante | null {
  const disponiveis = lista.filter((s) => s.tentativaEmAndamentoID || s.tentativasRestantes == null || s.tentativasRestantes > 0);
  return (
    disponiveis.find((s) => s.tentativaEmAndamentoID) ??
    disponiveis.find((s) => s.tentativasRealizadas === 0) ??
    [...disponiveis].sort((a, b) => (a.melhorNota ?? 0) - (b.melhorNota ?? 0))[0] ??
    null
  );
}

