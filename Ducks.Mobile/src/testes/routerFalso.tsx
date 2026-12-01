/* Substituto do expo-router nos testes de tela: registra navegações sem precisar do app inteiro. */
import { useEffect } from 'react';

export const router = {
  push: jest.fn(),
  replace: jest.fn(),
  back: jest.fn(),
  navigate: jest.fn(),
  canGoBack: jest.fn(() => true),
};
export const parametros: Record<string, string> = {};
export const redirecionamentos: unknown[] = [];

export const useRouter = () => router;
export const useLocalSearchParams = () => parametros;
export const useNavigation = () => ({ dispatch: jest.fn(), setOptions: jest.fn() });
export const usePreventRemove = () => undefined;
export const useFocusEffect = (efeito: () => void | (() => void)) => {
  useEffect(efeito, [efeito]);
};
export function Redirect({ href }: { href: unknown }) {
  redirecionamentos.push(href);
  return null;
}
export const Stack = { Screen: () => null };
export const Link = ({ children }: { children: React.ReactNode }) => children;

export function limparRouterFalso() {
  Object.values(router).forEach((f) => f.mockClear());
  Object.keys(parametros).forEach((k) => delete parametros[k]);
  redirecionamentos.length = 0;
}
