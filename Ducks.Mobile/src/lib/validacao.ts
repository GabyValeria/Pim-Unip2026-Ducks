/** Regras dos formulários, iguais às dos DTOs da API (DataAnnotations). */
export type Erros<T extends string = string> = Partial<Record<T, string>>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const SENHA_MIN = 8;
export const SENHA_MAX = 128;
export const NOME_MIN = 3;
export const NOME_MAX = 100;

export const regras = {
  email: (valor: string) => {
    const v = valor.trim();
    if (!v) return 'Informe seu e-mail.';
    if (v.length > 150 || !EMAIL.test(v)) return 'Informe um e-mail válido.';
    return null;
  },
  /** Login: só exige preenchimento (contas antigas podem ter senha curta). */
  senhaLogin: (valor: string) => (valor ? null : 'Informe sua senha.'),
  /** Cadastro, troca e redefinição: 8 a 128 caracteres (RegistrarUsuarioDto / TrocarSenhaDto). */
  senhaNova: (valor: string) => {
    if (!valor) return 'Crie uma senha.';
    if (valor.length < SENHA_MIN) return `A senha precisa ter pelo menos ${SENHA_MIN} caracteres.`;
    if (valor.length > SENHA_MAX) return `A senha pode ter no máximo ${SENHA_MAX} caracteres.`;
    return null;
  },
  confirmacao: (senha: string, confirmacao: string) => (!confirmacao ? 'Repita a senha.' : senha === confirmacao ? null : 'As senhas não conferem.'),
  nome: (valor: string) => {
    const v = valor.trim();
    if (v.length < NOME_MIN) return `O nome precisa ter pelo menos ${NOME_MIN} caracteres.`;
    if (v.length > NOME_MAX) return `O nome pode ter no máximo ${NOME_MAX} caracteres.`;
    return null;
  },
};

/** Junta os erros não nulos. Retorna {} quando está tudo certo. */
export function validar<T extends string>(campos: Record<T, string | null>): Erros<T> {
  const erros: Erros<T> = {};
  for (const [campo, erro] of Object.entries(campos) as [T, string | null][]) if (erro) erros[campo] = erro;
  return erros;
}

export const temErros = (erros: object) => Object.keys(erros).length > 0;

export interface ForcaSenha {
  nivel: 0 | 1 | 2 | 3 | 4;
  rotulo: string;
  regras: { texto: string; ok: boolean }[];
}

/** Indicador de força (orientação ao aluno; a API só exige 8 a 128 caracteres). */
export function forcaSenha(senha: string): ForcaSenha {
  const lista = [
    { texto: `Pelo menos ${SENHA_MIN} caracteres`, ok: senha.length >= SENHA_MIN },
    { texto: 'Letras maiúsculas e minúsculas', ok: /[a-z]/.test(senha) && /[A-Z]/.test(senha) },
    { texto: 'Pelo menos um número', ok: /\d/.test(senha) },
    { texto: 'Pelo menos um símbolo (!@#…)', ok: /[^A-Za-z0-9]/.test(senha) },
  ];
  const pontos = senha ? lista.filter((r) => r.ok).length : 0;
  const nivel = (senha.length < SENHA_MIN ? Math.min(pontos, 1) : pontos) as ForcaSenha['nivel'];
  const rotulo = ['Muito fraca', 'Fraca', 'Média', 'Boa', 'Forte'][nivel];
  return { nivel, rotulo, regras: lista };
}
