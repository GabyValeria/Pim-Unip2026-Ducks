/**
 * Erro padronizado de qualquer chamada à API, com mensagem pronta para mostrar ao aluno.
 * Mesma lógica de Ducks.Web/src/lib/api/erros.ts, com o caso "sem conexão" do celular.
 */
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

  /** Sem internet ou servidor inalcançável (status 0). */
  get semConexao(): boolean {
    return this.status === 0;
  }

  get erroServidor(): boolean {
    return this.status >= 500;
  }
}

export function mensagemPadrao(status: number): string {
  if (status === 0) return 'Sem conexão com o servidor. Verifique sua internet e tente de novo.';
  if (status === 400) return 'Dados inválidos. Revise as informações e tente de novo.';
  if (status === 401) return 'Sua sessão expirou. Entre novamente.';
  if (status === 403) return 'Você não tem permissão para esta ação.';
  if (status === 404) return 'Informação não encontrada.';
  if (status === 409) return 'Esta ação já foi feita ou conflita com o estado atual. Atualize e tente de novo.';
  if (status === 429) return 'Muitas tentativas em pouco tempo. Aguarde um pouco e tente de novo.';
  if (status === 503) return 'O serviço está temporariamente indisponível. Tente de novo em instantes.';
  if (status >= 500) return 'O servidor encontrou um erro. Tente de novo em instantes.';
  return 'Não foi possível concluir a solicitação.';
}

/** "NomeUsuario" -> "nomeUsuario" (as chaves de erro do ASP.NET vêm em PascalCase). */
function chaveCampo(chave: string): string {
  const ultima = chave.split('.').pop() || chave;
  return ultima.charAt(0).toLowerCase() + ultima.slice(1);
}

/** Mensagens de validação padrão do ASP.NET vêm em inglês: traduz as mais comuns. */
export function traduzirValidacao(msg: string): string {
  if (/field is required/i.test(msg)) return 'Campo obrigatório.';
  if (/not a valid e-mail/i.test(msg)) return 'Informe um e-mail válido.';
  const tamanho = msg.match(/minimum length of '?(\d+)'? and a maximum length of '?(\d+)'?/i);
  if (tamanho) return `Use entre ${tamanho[1]} e ${tamanho[2]} caracteres.`;
  const maximo = msg.match(/maximum length of '?(\d+)'?/i);
  if (maximo) return `Use no máximo ${maximo[1]} caracteres.`;
  if (/could not be converted|JSON value/i.test(msg)) return 'Valor em formato inválido.';
  return msg;
}

/**
 * Converte o corpo de erro (ProblemDetails, ValidationProblemDetails ou { message })
 * em mensagem e erros por campo. Erros 5xx nunca mostram detalhes internos, só o traceId.
 */
export function erroDaResposta(status: number, corpo: unknown): ApiError {
  const dados = (corpo && typeof corpo === 'object' ? corpo : {}) as Record<string, unknown>;
  const traceId = typeof dados.traceId === 'string' ? dados.traceId : undefined;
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
  if (status === 403) mensagem = mensagemPadrao(403);
  else if (status === 429) mensagem = mensagemPadrao(429);
  else if (typeof corpo === 'string' && corpo.trim()) mensagem = corpo.trim();
  else if (typeof dados.detail === 'string' && dados.detail) mensagem = dados.detail;
  else if (typeof dados.message === 'string') mensagem = dados.message;
  else if (typeof dados.mensagem === 'string') mensagem = dados.mensagem;
  else if (Object.keys(campos).length) mensagem = 'Revise os campos destacados.';
  else if (typeof dados.title === 'string' && status !== 400) mensagem = dados.title;

  return new ApiError(mensagem || mensagemPadrao(status), status, campos, traceId);
}

/** Texto para mostrar de qualquer erro (inclusive os que não vieram da API). */
export function textoDoErro(erro: unknown): string {
  if (erro instanceof ApiError) return erro.message;
  return 'Algo deu errado. Tente de novo.';
}
