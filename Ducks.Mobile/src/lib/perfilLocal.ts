import { local } from './armazenamento';
import { chaveDoUsuario } from './offline';

/**
 * Avatar e interesses escolhidos no cadastro (passo 2).
 * A API ainda não tem campos para isso (pendência de backend no LEIA-ME), então ficam
 * apenas neste aparelho, separados por usuário, e são apagados no logout.
 * Os interesses são usados para ordenar as recomendações e o filtro de matérias.
 */
export type AvatarPadrao = 'roxo' | 'azul' | 'verde';

export interface PerfilLocal {
  avatar: AvatarPadrao | { uri: string };
  interesses: number[];
}

export const PERFIL_PADRAO: PerfilLocal = { avatar: 'roxo', interesses: [] };

export async function lerPerfilLocal(): Promise<PerfilLocal> {
  return (await local.lerJson<PerfilLocal>(chaveDoUsuario('perfil'))) ?? PERFIL_PADRAO;
}

export async function gravarPerfilLocal(perfil: PerfilLocal): Promise<void> {
  await local.gravarJson(chaveDoUsuario('perfil'), perfil);
}
