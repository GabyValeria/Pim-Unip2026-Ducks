import { destinoSeguro, ehEquipe, paginaInicial, papelPermiteDestino } from '@/lib/papeis';
import { montarMenu } from '@/components/layout/menus';

describe('papéis e redirecionamento', () => {
  it('manda cada perfil para o seu painel', () => {
    expect(paginaInicial(['Administrador'])).toBe('/admin');
    expect(paginaInicial(['Moderador'])).toBe('/moderador');
    expect(paginaInicial(['Curador'])).toBe('/curador');
    expect(paginaInicial(['Estudante'])).toBe('/aluno');
  });

  it('separa equipe de aluno', () => {
    expect(ehEquipe(['Curador'])).toBe(true);
    expect(ehEquipe(['Estudante'])).toBe(false);
  });

  it('bloqueia open redirect no ?proximo=', () => {
    expect(destinoSeguro('/aluno/trilhas')).toBe('/aluno/trilhas');
    expect(destinoSeguro('https://site-malicioso.com')).toBeNull();
    expect(destinoSeguro('//site-malicioso.com')).toBeNull();
    expect(destinoSeguro('/\\site-malicioso.com')).toBeNull();
  });

  it('não deixa um aluno ser levado para a área de admin', () => {
    expect(papelPermiteDestino(['Estudante'], '/admin/usuarios')).toBe(false);
    expect(papelPermiteDestino(['Curador'], '/curador/questoes')).toBe(true);
    expect(papelPermiteDestino(['Moderador'], '/curador')).toBe(false);
    expect(papelPermiteDestino(['Administrador'], '/moderador/fila')).toBe(true);
  });

  it('monta o menu conforme o perfil', () => {
    const titulos = (p: Parameters<typeof montarMenu>[0]) => montarMenu(p).map((s) => s.titulo);
    expect(titulos(['Estudante'])).toEqual(['Estudos', 'Conta']);
    expect(titulos(['Curador'])).toEqual(['Curadoria', 'Conta']);
    expect(titulos(['Moderador'])).toEqual(['Moderação', 'Conta']);
    expect(titulos(['Administrador'])).toEqual(['Administração', 'Curadoria', 'Moderação', 'Conta']);
  });
});
