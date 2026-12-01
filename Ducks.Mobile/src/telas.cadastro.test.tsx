import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import CadastroPasso1 from './app/(auth)/cadastro';
import CadastroPasso2 from './app/(auth)/cadastro-interesses';
import { rascunhoCadastro } from './lib/rascunhoCadastro';
import { sessaoEstado } from './lib/sessaoEstado';
import { json, respostaAuth, simularFetch } from './testes/apoio';
import { renderizar } from './testes/renderizar';
import { limparRouterFalso, router } from './testes/routerFalso';

jest.mock('expo-router', () => jest.requireActual('./testes/routerFalso'));

beforeEach(async () => {
  limparRouterFalso();
  rascunhoCadastro.limpar();
  rascunhoCadastro.definirFinalizando(false);
  await sessaoEstado.limpar();
});

describe('Cadastro, passo 1', () => {
  it('mostra os erros de validação e não avança', async () => {
    simularFetch(() => json(404));
    await renderizar(<CadastroPasso1 />);
    await fireEvent.changeText(screen.getByTestId('cadastro-nome'), 'Jo');
    await fireEvent.changeText(screen.getByTestId('cadastro-email'), 'jo@');
    await fireEvent.changeText(screen.getByTestId('cadastro-senha'), '123');
    await fireEvent.changeText(screen.getByTestId('cadastro-confirmacao'), '456');
    await fireEvent.press(screen.getByTestId('cadastro-continuar'));
    expect(screen.getByText('Informe um e-mail válido.')).toBeTruthy();
    expect(screen.getByText('A senha precisa ter pelo menos 8 caracteres.')).toBeTruthy();
    expect(screen.getByText('As senhas não conferem.')).toBeTruthy();
    expect(screen.getByText('O nome precisa ter pelo menos 3 caracteres.')).toBeTruthy();
    expect(router.push).not.toHaveBeenCalled();
    expect(rascunhoCadastro.ler()).toBeNull();
  });

  it('dados válidos: guarda o rascunho só na memória e vai para o passo 2', async () => {
    simularFetch(() => json(404));
    await renderizar(<CadastroPasso1 />);
    await fireEvent.changeText(screen.getByTestId('cadastro-nome'), '  Joana Lima ');
    await fireEvent.changeText(screen.getByTestId('cadastro-email'), 'joana@teste.com');
    await fireEvent.changeText(screen.getByTestId('cadastro-senha'), 'Senha@2026');
    await fireEvent.changeText(screen.getByTestId('cadastro-confirmacao'), 'Senha@2026');
    await fireEvent.press(screen.getByTestId('cadastro-continuar'));
    expect(router.push).toHaveBeenCalledWith('/cadastro-interesses');
    expect(rascunhoCadastro.ler()).toMatchObject({ nome: 'Joana Lima', email: 'joana@teste.com', senha: 'Senha@2026' });
  });
});

describe('Cadastro, passo 2 (aceite dos termos)', () => {
  beforeEach(() => rascunhoCadastro.definir({ nome: 'Joana Lima', email: 'joana@teste.com', senha: 'Senha@2026' }));

  it('sem aceite não envia o cadastro', async () => {
    const chamadas = simularFetch((c) => (c.url.includes('/materias') ? json(401) : json(500)));
    await renderizar(<CadastroPasso2 />);
    expect(await screen.findByText(/logo depois de criar a conta/)).toBeTruthy();
    await fireEvent.press(screen.getByTestId('cadastro-criar'));
    expect(screen.getByTestId('erro-aceite')).toBeTruthy();
    expect(chamadas.some((c) => c.url.endsWith('/api/auth/registrar'))).toBe(false);
  });

  it('com aceite: registra na API, entra e abre "Conta criada"', async () => {
    const chamadas = simularFetch((c) => {
      if (c.url.includes('/materias')) return json(401);
      if (c.url.endsWith('/api/auth/registrar')) return json(201, respostaAuth('Estudante'));
      return json(404);
    });
    await renderizar(<CadastroPasso2 />);
    await screen.findByText(/logo depois de criar a conta/);
    await fireEvent.press(screen.getByTestId('cadastro-aceite'));
    await fireEvent.press(screen.getByTestId('cadastro-criar'));
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith({ pathname: '/conta-criada', params: { interesses: '1' } }));
    expect(chamadas.find((c) => c.url.endsWith('/api/auth/registrar'))?.corpo).toEqual({ nomeUsuario: 'Joana Lima', email: 'joana@teste.com', senha: 'Senha@2026' });
    expect(screen.getByTestId('estado-sessao')).toHaveTextContent('logado');
    expect(rascunhoCadastro.ler()).toBeNull();
  });

  it('e-mail já usado (409): mensagem clara e mantém o rascunho', async () => {
    simularFetch((c) => (c.url.includes('/materias') ? json(401) : json(409, { message: 'E-mail já cadastrado' })));
    await renderizar(<CadastroPasso2 />);
    await screen.findByText(/logo depois de criar a conta/);
    await fireEvent.press(screen.getByTestId('cadastro-aceite'));
    await fireEvent.press(screen.getByTestId('cadastro-criar'));
    expect(await screen.findByText(/Já existe uma conta com este e-mail/)).toBeTruthy();
    expect(rascunhoCadastro.ler()?.email).toBe('joana@teste.com');
    expect(rascunhoCadastro.finalizando).toBe(false);
  });
});
