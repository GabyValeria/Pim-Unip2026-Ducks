import { lerPayload, papeisDoToken, usuarioDoToken } from '@/lib/api/sessao';

const b64 = (obj: object) => Buffer.from(JSON.stringify(obj)).toString('base64url');
const token = (payload: object) => `${b64({ alg: 'HS256' })}.${b64(payload)}.assinatura`;

describe('leitura do JWT', () => {
  it('lê as claims com nomes completos do ASP.NET', () => {
    const t = token({
      'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier': '7',
      'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name': 'Ana Júlia',
      'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress': 'ana@exemplo.com',
      'http://schemas.microsoft.com/ws/2008/06/identity/claims/role': ['Curador', 'Moderador']
    });
    expect(usuarioDoToken(t)).toEqual({ id: 7, nome: 'Ana Júlia', email: 'ana@exemplo.com', papeis: ['Curador', 'Moderador'] });
  });

  it('trata "Aluno" como Estudante e ignora papéis desconhecidos', () => {
    expect(papeisDoToken({ role: 'Aluno' })).toEqual(['Estudante']);
    expect(papeisDoToken({ role: ['SuperUsuario', 'Administrador'] })).toEqual(['Administrador']);
    expect(papeisDoToken({})).toEqual([]);
  });

  it('devolve null para token inválido', () => {
    expect(lerPayload('abc')).toBeNull();
    expect(usuarioDoToken('x.y.z')).toBeNull();
  });
});
