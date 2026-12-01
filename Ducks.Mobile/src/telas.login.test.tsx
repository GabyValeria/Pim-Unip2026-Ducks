import { fireEvent, screen, waitFor } from '@testing-library/react-native';
import * as SecureStore from 'expo-secure-store';
import Login from './app/(auth)/login';
import { MENSAGEM_SO_ALUNOS, CHAVE_REFRESH, sessaoEstado } from './lib/sessaoEstado';
import { json, respostaAuth, simularFetch } from './testes/apoio';
import { renderizar } from './testes/renderizar';
import { limparRouterFalso } from './testes/routerFalso';

jest.mock('expo-router', () => jest.requireActual('./testes/routerFalso'));

beforeEach(async () => {
  limparRouterFalso();
  await sessaoEstado.limpar();
});

async function preencher(email: string, senha: string) {
  await renderizar(<Login />);
  await waitFor(() => expect(screen.getByTestId('estado-sessao')).toHaveTextContent('anonimo'));
  await fireEvent.changeText(screen.getByTestId('login-email'), email);
  await fireEvent.changeText(screen.getByTestId('login-senha'), senha);
  await fireEvent.press(screen.getByTestId('login-entrar'));
}

describe('Tela de login', () => {
  it('valida os campos sem chamar a API', async () => {
    const chamadas = simularFetch(() => json(500));
    await preencher('email-invalido', '');
    expect(await screen.findByText(/e-mail válido/i)).toBeTruthy();
    expect(chamadas.filter((c) => c.url.includes('/login'))).toHaveLength(0);
  });

  it('entra com Estudante: envia X-Client-Platform mobile e guarda o refresh no cofre', async () => {
    const chamadas = simularFetch((c) => (c.url.endsWith('/api/auth/login') ? json(200, respostaAuth('Estudante')) : json(404)));
    await preencher('ana@teste.com', 'Senha@123');
    await waitFor(() => expect(screen.getByTestId('estado-sessao')).toHaveTextContent('logado'));
    const login = chamadas.find((c) => c.url.endsWith('/api/auth/login'));
    expect(login?.metodo).toBe('POST');
    expect(login?.corpo).toEqual({ email: 'ana@teste.com', senha: 'Senha@123' });
    expect(login?.cabecalhos['X-Client-Platform']).toBe('mobile');
    expect(await SecureStore.getItemAsync(CHAVE_REFRESH)).toBe('refresh-1');
  });

  it('senha errada (401): mensagem clara e continua deslogado', async () => {
    simularFetch(() => json(401, { message: 'Credenciais inválidas' }));
    await preencher('ana@teste.com', 'errada123');
    expect(await screen.findByText('E-mail ou senha incorretos.')).toBeTruthy();
    expect(screen.getByTestId('estado-sessao')).toHaveTextContent('anonimo');
  });

  it('recusa conta que não é de aluno (Administrador) e faz logout no servidor', async () => {
    const chamadas = simularFetch((c) => (c.url.endsWith('/api/auth/login') ? json(200, respostaAuth('Administrador')) : json(204)));
    await preencher('admin@teste.com', 'Senha@123');
    expect(await screen.findByText(MENSAGEM_SO_ALUNOS)).toBeTruthy();
    expect(screen.getByTestId('estado-sessao')).toHaveTextContent('anonimo');
    expect(await SecureStore.getItemAsync(CHAVE_REFRESH)).toBeNull();
    await waitFor(() => expect(chamadas.some((c) => c.url.endsWith('/api/auth/logout'))).toBe(true));
  });
});
