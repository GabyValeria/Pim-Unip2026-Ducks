/** Regras de validação dos formulários, iguais às do back-end (DataAnnotations dos DTOs). */
export type Erros<T extends string = string> = Partial<Record<T, string>>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const regras = {
  obrigatorio: (valor: string, msg = 'Campo obrigatório.') => (valor.trim() ? null : msg),
  email: (valor: string) => {
    const v = valor.trim();
    if (!v) return 'Informe seu e-mail.';
    if (v.length > 150 || !EMAIL.test(v)) return 'Informe um e-mail válido.';
    return null;
  },
  /** Cadastro, troca e redefinição: 8 a 128 caracteres (RegistrarUsuarioDto / RedefinirSenhaDto). */
  senhaNova: (valor: string) => {
    if (!valor) return 'Crie uma senha.';
    if (valor.length < 8) return 'A senha precisa ter pelo menos 8 caracteres.';
    if (valor.length > 128) return 'A senha pode ter no máximo 128 caracteres.';
    return null;
  },
  confirmacao: (senha: string, confirmacao: string) => (senha === confirmacao ? null : 'As senhas não conferem.'),
  tamanho: (valor: string, min: number, max: number, nome = 'O campo') => {
    const v = valor.trim();
    if (v.length < min) return `${nome} precisa ter pelo menos ${min} caracteres.`;
    if (v.length > max) return `${nome} pode ter no máximo ${max} caracteres.`;
    return null;
  },
  maximo: (valor: string, max: number) => (valor.trim().length > max ? `Use no máximo ${max} caracteres.` : null),
  inteiro: (valor: string, min: number, max: number, opcional = false) => {
    if (!valor.trim()) return opcional ? null : 'Campo obrigatório.';
    const n = Number(valor);
    if (!Number.isInteger(n)) return 'Informe um número inteiro.';
    if (n < min || n > max) return `Informe um valor entre ${min} e ${max}.`;
    return null;
  },
  url: (valor: string, opcional = true) => {
    const v = valor.trim();
    if (!v) return opcional ? null : 'Informe o link.';
    try {
      const u = new URL(v);
      return u.protocol === 'https:' || u.protocol === 'http:' ? null : 'Use um link que comece com http:// ou https://.';
    } catch {
      return 'Informe um link completo, como https://exemplo.com.';
    }
  }
};

/** Junta os erros não nulos. Retorna {} quando está tudo certo. */
export function validar<T extends string>(campos: Record<T, string | null>): Erros<T> {
  const erros: Erros<T> = {};
  for (const [campo, erro] of Object.entries(campos) as [T, string | null][]) if (erro) erros[campo] = erro;
  return erros;
}

export const temErros = (erros: object) => Object.keys(erros).length > 0;
