/* Mocks dos módulos nativos usados nos testes (Jest roda em Node, sem celular). */
import mockAsyncStorage from '@react-native-async-storage/async-storage/jest/async-storage-mock';

jest.mock('@react-native-async-storage/async-storage', () => mockAsyncStorage);

jest.mock('@react-native-community/netinfo', () => ({
  __esModule: true,
  default: {
    addEventListener: jest.fn(() => jest.fn()),
    fetch: jest.fn(() => Promise.resolve({ isConnected: true, isInternetReachable: true })),
  },
}));

// Cofre em memória no lugar do Keychain/Keystore.
jest.mock('expo-secure-store', () => {
  const cofre = new Map<string, string>();
  return {
    WHEN_UNLOCKED_THIS_DEVICE_ONLY: 'WHEN_UNLOCKED_THIS_DEVICE_ONLY',
    getItemAsync: jest.fn((k: string) => Promise.resolve(cofre.get(k) ?? null)),
    setItemAsync: jest.fn((k: string, v: string) => {
      cofre.set(k, v);
      return Promise.resolve();
    }),
    deleteItemAsync: jest.fn((k: string) => {
      cofre.delete(k);
      return Promise.resolve();
    }),
    __cofre: cofre,
  };
});

jest.mock('expo-web-browser', () => ({ openBrowserAsync: jest.fn(() => Promise.resolve({ type: 'opened' })) }));
jest.mock('expo-image-picker', () => ({
  requestMediaLibraryPermissionsAsync: jest.fn(() => Promise.resolve({ granted: false })),
  launchImageLibraryAsync: jest.fn(() => Promise.resolve({ canceled: true, assets: [] })),
}));
jest.mock('react-native-webview', () => ({ WebView: () => null }));

// Sem a variável, os testes usam o Azure como endereço (nenhuma chamada real é feita: fetch é simulado).
process.env.EXPO_PUBLIC_API_URL = 'https://api.teste.ducks';
