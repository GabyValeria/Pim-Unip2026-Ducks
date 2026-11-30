import { regras, temErros, validar } from '@/lib/validacao';
import { urlSegura, normalizar, iniciais } from '@/lib/formatacao';
import { nomeAcaoAuditoria } from '@/components/admin/auditoria';

describe('validação dos formulários', () => {
  it('segue as regras do back-end', () => {
    expect(regras.email('ana@exemplo.com')).toBeNull();
    expect(regras.email('ana@')).not.toBeNull();
    expect(regras.senhaNova('1234567')).not.toBeNull();
    expect(regras.senhaNova('12345678')).toBeNull();
    expect(regras.inteiro('', 1, 10, true)).toBeNull();
    expect(regras.inteiro('11', 1, 10)).not.toBeNull();
    expect(regras.confirmacao('a', 'b')).not.toBeNull();
  });

  it('junta só os campos com erro', () => {
    const r = validar({ a: null, b: 'erro' });
    expect(r).toEqual({ b: 'erro' });
    expect(temErros(r)).toBe(true);
    expect(temErros(validar({ a: null }))).toBe(false);
  });
});

describe('formatação', () => {
  it('só aceita links http(s)', () => {
    expect(urlSegura('https://exemplo.com/aula')).toBe('https://exemplo.com/aula');
    expect(urlSegura('javascript:alert(1)')).toBeNull();
    expect(urlSegura('')).toBeNull();
  });
  it('busca sem acento e iniciais', () => {
    expect(normalizar('Ação ÉPICA')).toBe('acao epica');
    expect(iniciais('Maria da Silva')).toBe('MS');
  });
  it('mostra ações da auditoria em português', () => {
    expect(nomeAcaoAuditoria('TRILHA_CRIADA')).toBe('Trilha criada');
    expect(nomeAcaoAuditoria('QUESTAO_EXCLUIDA')).toBe('Questão excluída');
    expect(nomeAcaoAuditoria('PAPEL_ATRIBUIDO')).toBe('Perfil atribuído');
  });
});
