import { base64Url, criarToken } from '../testes/apoio';
import { ehSomenteEstudante, expiracaoDoToken, papeisDoToken, validadeDoToken } from './jwt';

describe('jwt', () => {
  it('lê o papel na URI de role do .NET, em string ou array', () => {
    expect(papeisDoToken(criarToken('Estudante'))).toEqual(['Estudante']);
    expect(papeisDoToken(criarToken(['Estudante', 'Estudante']))).toEqual(['Estudante']);
  });

  it('aceita só Estudante (e o nome antigo Aluno)', () => {
    expect(ehSomenteEstudante(criarToken('Estudante'))).toBe(true);
    expect(ehSomenteEstudante(criarToken('Aluno'))).toBe(true);
    expect(ehSomenteEstudante(criarToken('Administrador'))).toBe(false);
    expect(ehSomenteEstudante(criarToken(['Estudante', 'Curador']))).toBe(false);
    expect(ehSomenteEstudante(criarToken([]))).toBe(false);
    expect(ehSomenteEstudante('token-invalido')).toBe(false);
  });

  it('lê a validade (exp) em milissegundos', () => {
    const exp = expiracaoDoToken(criarToken('Estudante', 1, 900));
    expect(exp).toBeGreaterThan(Date.now() + 800_000);
    expect(exp).toBeLessThan(Date.now() + 1_000_000);
  });

  it('decodifica nomes com acento (UTF-8)', () => {
    const corpo = base64Url(JSON.stringify({ role: 'Estudante', name: 'João Ação' }));
    expect(papeisDoToken(`a.${corpo}.b`)).toEqual(['Estudante']);
  });

  it('validade independe do relógio do aparelho (exp − iat)', () => {
    expect(validadeDoToken(criarToken('Estudante', 1, 900))).toBe(900_000);
    const semIat = base64Url(JSON.stringify({ role: 'Estudante', exp: 2_000_000_000 }));
    expect(validadeDoToken(`a.${semIat}.b`)).toBe(0);
  });
});
