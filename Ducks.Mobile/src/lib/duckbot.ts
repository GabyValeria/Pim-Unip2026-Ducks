import { ApiError } from './erros';

/**
 * conversationId do Duck Bot guardado só durante a sessão (memória). Ao sair da conta
 * ou fechar o app, a próxima pergunta começa uma conversa nova.
 */
let conversa: string | null = null;

export const conversaDuckBot = {
  ler: () => conversa,
  definir: (id: string) => {
    conversa = id;
  },
  limpar: () => {
    conversa = null;
  },
};

/** Mensagem amigável para limite de uso e IA indisponível. */
export function mensagemErroDuckBot(erro: unknown): string {
  if (erro instanceof ApiError) {
    if (erro.status === 429) return 'Você fez muitas perguntas em pouco tempo. Espere um minutinho e pergunte de novo.';
    if (erro.status === 503 || erro.status >= 500) return 'O Duck Bot está descansando agora (IA indisponível). Tente de novo em instantes.';
    if (erro.semConexao) return 'Sem conexão. O Duck Bot precisa de internet para responder.';
    return erro.message;
  }
  return 'Não foi possível falar com o Duck Bot agora.';
}

