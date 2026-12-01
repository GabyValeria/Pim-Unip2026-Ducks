import { API_AZURE, resolverEnderecoApi } from './config';

describe('endereço da API', () => {
  it('usa EXPO_PUBLIC_API_URL quando existe (sem barra no fim)', () => {
    expect(resolverEnderecoApi('https://minha.api/', undefined, false)).toBe('https://minha.api');
  });

  it('sem variável: Azure fora de desenvolvimento', () => {
    expect(resolverEnderecoApi(undefined, '192.168.0.10:8081', false)).toBe(API_AZURE);
  });

  it('sem variável em __DEV__: IP do computador do Expo na porta 5058', () => {
    expect(resolverEnderecoApi(undefined, '192.168.0.10:8081', true)).toBe('http://192.168.0.10:5058');
    expect(resolverEnderecoApi('', undefined, true)).toBe('http://localhost:5058');
  });

  it('exige https:// fora de __DEV__ (http é trocado pelo Azure)', () => {
    expect(resolverEnderecoApi('http://api.insegura.com', undefined, false)).toBe(API_AZURE);
    expect(resolverEnderecoApi('http://192.168.0.5:5058', undefined, true)).toBe('http://192.168.0.5:5058');
  });

  it('teste E2E web pode usar proxy em http://localhost', () => {
    expect(resolverEnderecoApi('http://localhost:8099', undefined, false, true)).toBe('http://localhost:8099');
    expect(resolverEnderecoApi('http://exemplo.com', undefined, false, true)).toBe(API_AZURE);
  });
});
