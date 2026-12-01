import Constants from 'expo-constants';

/**
 * Configuração central do app.
 *
 * Endereço da Ducks.Api (nesta ordem):
 * 1. EXPO_PUBLIC_API_URL (arquivo .env, ver .env.example). Padrão do projeto: a API no Azure.
 * 2. Só em desenvolvimento (__DEV__) e sem a variável: o IP do computador que roda o "npx expo start",
 *    na porta 5058 (a mesma do launchSettings da API).
 * 3. Fora de desenvolvimento e sem a variável: a API no Azure.
 *
 * Fora de __DEV__ o endereço precisa ser https:// (a única exceção é o teste automatizado
 * da versão web, que usa um proxy em http://localhost e liga EXPO_PUBLIC_TESTE_E2E=1).
 */
export const API_AZURE = 'https://ducks-api-cxcjgnd2b0hnhnas.brazilsouth-01.azurewebsites.net';
export const SITE_URL = 'https://ducksplataforma.vercel.app';
export const PORTA_API_LOCAL = 5058;

export function resolverEnderecoApi(
  doEnv: string | undefined,
  hostUri: string | undefined,
  dev: boolean,
  testeE2E = false
): string {
  const limpo = doEnv?.trim().replace(/\/+$/, '');
  if (limpo) {
    const local = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(limpo);
    if (!dev && !limpo.startsWith('https://') && !(testeE2E && local)) {
      // Endereço inseguro numa versão publicada: ignora e usa o Azure.
      return API_AZURE;
    }
    return limpo;
  }
  if (dev) {
    const host = hostUri?.split(':')[0];
    if (host) return `http://${host}:${PORTA_API_LOCAL}`;
    return `http://localhost:${PORTA_API_LOCAL}`;
  }
  return API_AZURE;
}

export const API_URL = resolverEnderecoApi(
  process.env.EXPO_PUBLIC_API_URL,
  Constants.expoConfig?.hostUri ?? undefined,
  typeof __DEV__ !== 'undefined' && __DEV__,
  process.env.EXPO_PUBLIC_TESTE_E2E === '1'
);

/** Tempo máximo de cada chamada (o prompt pede 15 s). O Duck Bot pode demorar mais. */
export const TEMPO_LIMITE_MS = 15_000;
export const TEMPO_LIMITE_IA_MS = 45_000;
/** Banco serverless do Azure: até 2 novas tentativas, esperando 2 s entre elas. */
export const RETENTATIVAS = 2;
export const ESPERA_RETENTATIVA_MS = 2_000;

/** Páginas legais do site (o app abre no navegador interno). */
export const LINKS_LEGAIS = {
  termos: `${SITE_URL}/termos`,
  privacidade: `${SITE_URL}/privacidade`,
  cookies: `${SITE_URL}/cookies`,
  site: SITE_URL,
};
