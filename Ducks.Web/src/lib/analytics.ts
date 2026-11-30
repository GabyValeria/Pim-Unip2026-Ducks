import { analyticsConfigurado, config } from '@/lib/config';

/**
 * Google Analytics 4 com controle de consentimento.
 * - Nada é carregado sem um Measurement ID válido em NEXT_PUBLIC_GA_MEASUREMENT_ID.
 * - O script do Google só é inserido DEPOIS que o visitante aceita os cookies de análise.
 * - Ao revogar, o envio é bloqueado e os cookies _ga são apagados.
 * - Só enviamos o caminho da página (sem ?query, que pode ter token de redefinição de senha)
 *   e eventos sem dados pessoais (nada de nome, e-mail ou ID do usuário).
 */
type Gtag = (...args: unknown[]) => void;
declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: Gtag;
    [chave: `ga-disable-${string}`]: boolean | undefined;
  }
}

let carregado = false;
let ativo = false;

// O gtag.js exige o objeto "arguments" original (não um array), como no snippet oficial do Google.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function gtag(..._args: unknown[]) {
  window.dataLayer = window.dataLayer || [];
  // eslint-disable-next-line prefer-rest-params
  window.dataLayer.push(arguments);
}

export function ativarAnalytics() {
  if (!analyticsConfigurado() || typeof window === 'undefined') return;
  const id = config.gaMeasurementId;
  window[`ga-disable-${id}`] = false;
  ativo = true;
  if (carregado) {
    window.gtag?.('consent', 'update', { analytics_storage: 'granted' });
    return;
  }
  carregado = true;
  window.gtag = gtag as Gtag;
  gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
  gtag('js', new Date());
  gtag('config', id, { send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false });
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(id)}`;
  script.dataset.ducks = 'ga4';
  document.head.appendChild(script);
}

export function desativarAnalytics() {
  if (typeof window === 'undefined') return;
  ativo = false;
  if (!config.gaMeasurementId) return;
  window[`ga-disable-${config.gaMeasurementId}`] = true;
  window.gtag?.('consent', 'update', { analytics_storage: 'denied' });
  // Remove os cookies do GA (_ga e _ga_<ID>) no domínio atual e no domínio pai
  const dominios = [location.hostname, `.${location.hostname.split('.').slice(-2).join('.')}`];
  for (const cookie of document.cookie.split(';')) {
    const nome = cookie.split('=')[0].trim();
    if (nome === '_ga' || nome.startsWith('_ga_') || nome === '_gid') {
      for (const dominio of dominios) document.cookie = `${nome}=; Max-Age=0; path=/; domain=${dominio}`;
      document.cookie = `${nome}=; Max-Age=0; path=/`;
    }
  }
}

export const analyticsAtivo = () => ativo;

/** Visualização de página: só o caminho (ex.: /aluno/trilhas), nunca a query string. */
export function registrarPagina(caminho: string) {
  if (!ativo || !window.gtag) return;
  window.gtag('event', 'page_view', { page_path: caminho, page_location: `${location.origin}${caminho}`, page_title: document.title });
}

/** Eventos de uso sem dados pessoais. Ex.: registrarEvento('login', { method: 'aluno' }) */
export function registrarEvento(nome: string, parametros: Record<string, string | number | boolean> = {}) {
  if (!ativo || !window.gtag) return;
  window.gtag('event', nome, parametros);
}
