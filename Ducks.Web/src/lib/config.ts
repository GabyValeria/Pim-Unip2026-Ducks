/**
 * Configuração pública do site (lida das variáveis NEXT_PUBLIC_*, ver .env.example).
 * Nada aqui é segredo: estes valores vão para o navegador.
 */
const limpar = (valor: string | undefined) => (valor || '').trim();

export const config = {
  /** Vazio = mesmo endereço do site (o Next repassa /api para a Ducks.Api). */
  apiUrl: limpar(process.env.NEXT_PUBLIC_API_URL).replace(/\/$/, ''),
  /** Tempo máximo de espera por uma resposta da API (ms). */
  tempoLimiteRequisicao: 20000,
  gaMeasurementId: limpar(process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID),
  analyticsHabilitado: limpar(process.env.NEXT_PUBLIC_ANALYTICS_ENABLED) !== 'false',
  controladorNome: limpar(process.env.NEXT_PUBLIC_CONTROLADOR_NOME),
  contatoPrivacidade: limpar(process.env.NEXT_PUBLIC_CONTATO_PRIVACIDADE)
};

/** GA4 só é usado com um Measurement ID no formato oficial (G-XXXXXXXX) e sem ter sido desligado. */
export function analyticsConfigurado(): boolean {
  return config.analyticsHabilitado && /^G-[A-Z0-9]{4,}$/i.test(config.gaMeasurementId);
}
