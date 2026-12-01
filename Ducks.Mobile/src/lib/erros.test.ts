import { erroDaResposta, mensagemPadrao, traduzirValidacao } from './erros';

describe('erroDaResposta', () => {
  it('usa o detail do ProblemDetails', () => {
    const e = erroDaResposta(400, { title: 'Regra', detail: 'A senha atual não confere.', status: 400 });
    expect(e.message).toBe('A senha atual não confere.');
    expect(e.status).toBe(400);
  });

  it('traduz erros de validação por campo (errors)', () => {
    const e = erroDaResposta(400, { errors: { Senha: ["The field Senha must be a string or array type with a minimum length of '8' and a maximum length of '128'."], NomeUsuario: ['The NomeUsuario field is required.'] } });
    expect(e.camposComErro).toEqual({ senha: 'Use entre 8 e 128 caracteres.', nomeUsuario: 'Campo obrigatório.' });
    expect(e.message).toBe('Revise os campos destacados.');
  });

  it('em 5xx nunca mostra detalhes internos, mas guarda o traceId', () => {
    const e = erroDaResposta(500, { detail: 'SqlException: timeout', traceId: 'abc-123' });
    expect(e.message).toBe(mensagemPadrao(500));
    expect(e.traceId).toBe('abc-123');
    expect(e.erroServidor).toBe(true);
  });

  it('403 e 429 têm mensagens próprias', () => {
    expect(erroDaResposta(403, { detail: 'Forbidden' }).message).toBe(mensagemPadrao(403));
    expect(erroDaResposta(429, null).message).toMatch(/Muitas tentativas/);
  });

  it('status 0 é "sem conexão"', () => {
    expect(erroDaResposta(0, null).semConexao).toBe(true);
  });

  it('traduz mensagens comuns do ASP.NET', () => {
    expect(traduzirValidacao('The Email field is not a valid e-mail address.')).toBe('Informe um e-mail válido.');
  });
});
