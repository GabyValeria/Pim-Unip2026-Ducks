describe('Google Analytics só com ID válido e consentimento', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.unstubAllEnvs();
    document.head.querySelectorAll('script[data-ducks="ga4"]').forEach((s) => s.remove());
    delete window.gtag;
    window.dataLayer = [];
  });

  it('não carrega nada sem Measurement ID', async () => {
    vi.stubEnv('NEXT_PUBLIC_GA_MEASUREMENT_ID', '');
    const ga = await import('@/lib/analytics');
    ga.ativarAnalytics();
    expect(document.querySelector('script[data-ducks="ga4"]')).toBeNull();
    expect(ga.analyticsAtivo()).toBe(false);
  });

  it('não aceita ID fora do formato G-XXXX', async () => {
    vi.stubEnv('NEXT_PUBLIC_GA_MEASUREMENT_ID', 'UA-123');
    const ga = await import('@/lib/analytics');
    ga.ativarAnalytics();
    expect(document.querySelector('script[data-ducks="ga4"]')).toBeNull();
  });

  it('respeita NEXT_PUBLIC_ANALYTICS_ENABLED=false', async () => {
    vi.stubEnv('NEXT_PUBLIC_GA_MEASUREMENT_ID', 'G-TESTE1234');
    vi.stubEnv('NEXT_PUBLIC_ANALYTICS_ENABLED', 'false');
    const ga = await import('@/lib/analytics');
    ga.ativarAnalytics();
    expect(document.querySelector('script[data-ducks="ga4"]')).toBeNull();
  });

  it('carrega só depois do aceite, envia só o caminho e para ao revogar', async () => {
    vi.stubEnv('NEXT_PUBLIC_GA_MEASUREMENT_ID', 'G-TESTE1234');
    const ga = await import('@/lib/analytics');
    ga.registrarPagina('/antes');
    expect(window.dataLayer).toHaveLength(0);

    ga.ativarAnalytics();
    expect(document.querySelector('script[data-ducks="ga4"]')?.getAttribute('src')).toContain('id=G-TESTE1234');
    ga.registrarPagina('/aluno/trilhas');
    const ultimo = Array.from(window.dataLayer!.at(-1) as ArrayLike<unknown>);
    expect(ultimo[0]).toBe('event');
    expect(ultimo[1]).toBe('page_view');
    expect(JSON.stringify(ultimo[2])).not.toContain('?');

    ga.desativarAnalytics();
    const antes = window.dataLayer!.length;
    ga.registrarEvento('login');
    expect(window.dataLayer!.length).toBe(antes);
    expect(window['ga-disable-G-TESTE1234']).toBe(true);
  });
});
