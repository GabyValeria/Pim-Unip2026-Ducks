import { forcaSenha, regras } from './validacao';

describe('validação (mesmas regras da API)', () => {
  it('senha nova: 8 a 128 caracteres', () => {
    expect(regras.senhaNova('')).toBeTruthy();
    expect(regras.senhaNova('1234567')).toMatch(/8/);
    expect(regras.senhaNova('12345678')).toBeNull();
    expect(regras.senhaNova('a'.repeat(128))).toBeNull();
    expect(regras.senhaNova('a'.repeat(129))).toMatch(/128/);
  });

  it('nome: 3 a 100 caracteres (ignorando espaços nas pontas)', () => {
    expect(regras.nome('  Al ')).toMatch(/3/);
    expect(regras.nome('Ana')).toBeNull();
    expect(regras.nome('a'.repeat(101))).toMatch(/100/);
  });

  it('e-mail e confirmação', () => {
    expect(regras.email('ana@ducks.com')).toBeNull();
    expect(regras.email('ana@')).toBeTruthy();
    expect(regras.confirmacao('abcdefgh', 'abcdefgh')).toBeNull();
    expect(regras.confirmacao('abcdefgh', 'abcdefgi')).toMatch(/não conferem/);
  });

  it('força da senha', () => {
    expect(forcaSenha('abc').nivel).toBeLessThanOrEqual(1);
    expect(forcaSenha('Ducks@2026').nivel).toBe(4);
  });
});
