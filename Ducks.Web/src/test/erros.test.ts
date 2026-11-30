import { erroDaResposta, mensagemPadrao, traduzirValidacao } from '@/lib/api/erros';

describe('erroDaResposta', () => {
  it('usa o detail do ProblemDetails', () => {
    const e = erroDaResposta(400, { title: 'Regra', detail: 'A senha atual não confere.' });
    expect(e.message).toBe('A senha atual não confere.');
    expect(e.status).toBe(400);
  });

  it('traduz erros de validação por campo (PascalCase -> camelCase)', () => {
    const e = erroDaResposta(400, { errors: { NomeUsuario: ['The NomeUsuario field is required.'], 'dto.Email': ['The Email field is not a valid e-mail address.'] } });
    expect(e.camposComErro).toEqual({ nomeUsuario: 'Campo obrigatório.', email: 'Informe um e-mail válido.' });
    expect(e.message).toBe('Revise os campos destacados.');
  });

  it('nunca mostra detalhes internos de erro 500', () => {
    const e = erroDaResposta(500, { detail: 'SqlException: Invalid column name', title: 'Erro' });
    expect(e.message).toBe(mensagemPadrao(500));
    expect(e.message).not.toContain('Sql');
  });

  it('mostra a mensagem preparada pela API no 503 da IA', () => {
    const e = erroDaResposta(503, { sucesso: false, mensagemErro: 'Integração de IA não configurada no servidor.' });
    expect(e.message).toBe('Integração de IA não configurada no servidor.');
  });

  it('tem mensagens padrão em português para 401, 403, 404, 409 e 429', () => {
    for (const s of [401, 403, 404, 409, 429]) expect(erroDaResposta(s, null).message).toBe(mensagemPadrao(s));
    expect(mensagemPadrao(0)).toMatch(/conectar/);
  });
});

describe('traduzirValidacao', () => {
  it('traduz tamanho e faixa', () => {
    expect(traduzirValidacao("The field Senha must be a string with a minimum length of '8' and a maximum length of '128'.")).toBe('Use entre 8 e 128 caracteres.');
    expect(traduzirValidacao('The field Peso must be between 1 and 100.')).toBe('Informe um valor entre 1 e 100.');
  });
});
