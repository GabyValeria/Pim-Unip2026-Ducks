import { apagarConsentimento, lerConsentimento, salvarConsentimento, VERSAO_POLITICA } from '@/lib/consentimento';

describe('consentimento de cookies (LGPD)', () => {
  beforeEach(() => localStorage.clear());

  it('sem escolha, não há consentimento (banner aparece)', () => {
    expect(lerConsentimento()).toBeNull();
  });

  it('grava a escolha com versão e data', () => {
    salvarConsentimento(false);
    const c = lerConsentimento();
    expect(c?.analiticos).toBe(false);
    expect(c?.versao).toBe(VERSAO_POLITICA);
    expect(c?.registradoEm).toMatch(/^\d{4}-\d\d-\d\d/);
  });

  it('pede de novo quando a política muda de versão', () => {
    localStorage.setItem('ducks.consentimento', JSON.stringify({ versao: '2020-01-01', analiticos: true }));
    expect(lerConsentimento()).toBeNull();
  });

  it('revogação apaga a escolha', () => {
    salvarConsentimento(true);
    apagarConsentimento();
    expect(lerConsentimento()).toBeNull();
  });
});
