import type { PerfilLocal } from './perfilLocal';

/**
 * Dados do cadastro entre o passo 1 e o passo 2. Ficam só na memória (nunca no disco,
 * porque incluem a senha) e são apagados depois do envio ou ao sair do fluxo.
 */
export interface RascunhoCadastro {
  nome: string;
  email: string;
  senha: string;
  perfil?: PerfilLocal;
}

let rascunho: RascunhoCadastro | null = null;
/** true entre o envio do cadastro e a tela "Conta criada" (o layout não redireciona para o Início). */
let finalizando = false;

export const rascunhoCadastro = {
  definir(r: RascunhoCadastro) {
    rascunho = r;
  },
  ler(): RascunhoCadastro | null {
    return rascunho;
  },
  limpar() {
    rascunho = null;
  },
  get finalizando() {
    return finalizando;
  },
  definirFinalizando(v: boolean) {
    finalizando = v;
  },
};
