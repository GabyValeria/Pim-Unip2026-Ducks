/** Erro padronizado de qualquer chamada à API, com mensagem pronta para mostrar ao usuário. */
export class ApiError extends Error {
  readonly status: number;
  readonly camposComErro: Record<string, string>;
  readonly traceId?: string;

  constructor(mensagem: string, status = 0, camposComErro: Record<string, string> = {}, traceId?: string) {
    super(mensagem);
    this.name = 'ApiError';
    this.status = status;
    this.camposComErro = camposComErro;
    this.traceId = traceId;
  }
}

export function mensagemPadrao(status: number): string {
  if (status === 0) return 'Não foi possível conectar ao servidor. Verifique sua conexão e se a API está em execução.';
  if (status === 400) return 'Dados inválidos. Revise as informações e tente novamente.';
  if (status === 401) return 'Sua sessão expirou. Entre novamente.';
  if (status === 403) return 'Você não tem permissão para esta ação.';
  if (status === 404) return 'Informação não encontrada.';
  if (status === 409) return 'A operação conflita com o estado atual dos dados. Atualize a página e tente novamente.';
  if (status === 429) return 'Muitas tentativas em pouco tempo. Aguarde alguns minutos e tente novamente.';
  if (status === 503) return 'O serviço está temporariamente indisponível. Tente novamente em instantes.';
  if (status >= 500) return 'O servidor encontrou um erro. Tente novamente mais tarde.';
  return 'Não foi possível concluir a solicitação.';
}

/** Primeira letra minúscula: "NomeUsuario" -> "nomeUsuario" (as chaves de erro do ASP.NET vêm em PascalCase). */
function chaveCampo(chave: string): string {
  const ultima = chave.split('.').pop() || chave;
  return ultima.charAt(0).toLowerCase() + ultima.slice(1);
}

/** Mensagens de validação padrão do ASP.NET vêm em inglês: traduzimos as mais comuns. */
export function traduzirValidacao(msg: string): string {
  if (/field is required/i.test(msg)) return 'Campo obrigatório.';
  if (/not a valid e-mail/i.test(msg)) return 'Informe um e-mail válido.';
  const tamanho = msg.match(/minimum length of '?(\d+)'? and a maximum length of '?(\d+)'?/i);
  if (tamanho) return `Use entre ${tamanho[1]} e ${tamanho[2]} caracteres.`;
  const maximo = msg.match(/maximum length of '?(\d+)'?/i);
  if (maximo) return `Use no máximo ${maximo[1]} caracteres.`;
  const faixa = msg.match(/must be between (-?\d+) and (-?\d+)/i);
  if (faixa) return `Informe um valor entre ${faixa[1]} e ${faixa[2]}.`;
  if (/could not be converted|JSON value/i.test(msg)) return 'Valor em formato inválido.';
  return msg;
}

/**
 * Converte o corpo de erro da API (ProblemDetails, ValidationProblemDetails ou { message })
 * em mensagem e erros por campo. Erros 500 nunca exibem detalhes internos.
 */
export function erroDaResposta(status: number, corpo: unknown): ApiError {
  const dados = (corpo && typeof corpo === 'object' ? corpo : {}) as Record<string, unknown>;
  const traceId = typeof dados.traceId === 'string' ? dados.traceId : undefined;
  // 5xx nunca mostra detalhes internos; só a mensagem preparada pela própria API para o usuário (ex.: IA indisponível).
  if (status >= 500) {
    const preparada = typeof dados.mensagemErro === 'string' && dados.mensagemErro ? dados.mensagemErro : null;
    return new ApiError(preparada || mensagemPadrao(status), status, {}, traceId);
  }

  const campos: Record<string, string> = {};
  if (dados.errors && typeof dados.errors === 'object') {
    for (const [chave, lista] of Object.entries(dados.errors as Record<string, unknown>)) {
      const primeira = Array.isArray(lista) ? lista[0] : lista;
      if (typeof primeira === 'string' && chave !== '$' && chave !== 'dto') campos[chaveCampo(chave)] = traduzirValidacao(primeira);
    }
  }

  let mensagem: string | undefined;
  if (typeof corpo === 'string' && corpo.trim()) mensagem = corpo.trim();
  else if (typeof dados.detail === 'string' && dados.detail) mensagem = dados.detail;
  else if (typeof dados.message === 'string') mensagem = dados.message;
  else if (typeof dados.mensagemErro === 'string' && dados.mensagemErro) mensagem = dados.mensagemErro;
  else if (Object.keys(campos).length) mensagem = 'Revise os campos destacados.';
  else if (typeof dados.title === 'string' && status !== 400) mensagem = dados.title;

  return new ApiError(mensagem || mensagemPadrao(status), status, campos, traceId);
}
