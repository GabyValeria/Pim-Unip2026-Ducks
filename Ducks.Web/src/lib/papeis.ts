import type { Papel } from '@/types/api';

/** Papéis da equipe administrativa (entram pelo "Acesso administrativo"). */
export const PAPEIS_EQUIPE: Papel[] = ['Administrador', 'Curador', 'Moderador'];

export const NOME_PAPEL: Record<Papel, string> = {
  Administrador: 'Administrador',
  Curador: 'Curador',
  Moderador: 'Moderador',
  Estudante: 'Aluno'
};

export const temPapel = (papeis: Papel[] | undefined, ...exigidos: Papel[]) => !!papeis && exigidos.some((p) => papeis.includes(p));
export const ehEquipe = (papeis: Papel[] | undefined) => temPapel(papeis, ...PAPEIS_EQUIPE);

/** Página inicial de cada perfil depois do login. */
export function paginaInicial(papeis: Papel[]): string {
  if (papeis.includes('Administrador')) return '/admin';
  if (papeis.includes('Moderador')) return '/moderador';
  if (papeis.includes('Curador')) return '/curador';
  if (papeis.includes('Estudante')) return '/aluno';
  return '/perfil';
}

/** Papéis exigidos por área (o back-end confere de novo em cada rota). */
export const ACESSO_AREA: Record<'aluno' | 'curador' | 'moderador' | 'admin', Papel[]> = {
  aluno: ['Estudante'],
  curador: ['Curador', 'Administrador'],
  moderador: ['Moderador', 'Administrador'],
  admin: ['Administrador']
};

/** Só aceita redirecionamento para páginas internas (evita "open redirect" em ?proximo=). */
export function destinoSeguro(destino: string | null | undefined): string | null {
  if (!destino || !destino.startsWith('/') || destino.startsWith('//') || destino.includes('\\')) return null;
  return destino;
}

export function papelPermiteDestino(papeis: Papel[], destino: string): boolean {
  const area = destino.split('/')[1] as keyof typeof ACESSO_AREA;
  return !(area in ACESSO_AREA) || temPapel(papeis, ...ACESSO_AREA[area]);
}
