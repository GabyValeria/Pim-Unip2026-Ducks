import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

/**
 * Onde cada dado fica guardado no aparelho:
 * - cofre (expo-secure-store: Keychain no iOS, Keystore no Android): refresh token e dados da conta;
 * - AsyncStorage: cópias de consultas (cache), fila offline e preferências, sempre separadas por usuário.
 * O JWT (15 min) fica só na memória.
 *
 * Na versão web (usada apenas no teste automatizado) não existe cofre: usa sessionStorage,
 * que some ao fechar a aba.
 */

function armazenamentoWeb(): Storage | null {
  try {
    return typeof sessionStorage !== 'undefined' ? sessionStorage : null;
  } catch {
    return null;
  }
}

export const cofre = {
  async ler(chave: string): Promise<string | null> {
    try {
      if (Platform.OS === 'web') return armazenamentoWeb()?.getItem(chave) ?? null;
      return await SecureStore.getItemAsync(chave);
    } catch {
      return null;
    }
  },
  async gravar(chave: string, valor: string): Promise<void> {
    try {
      if (Platform.OS === 'web') {
        armazenamentoWeb()?.setItem(chave, valor);
        return;
      }
      await SecureStore.setItemAsync(chave, valor, { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY });
    } catch {
      // Sem cofre disponível: a sessão vale só enquanto o app estiver aberto.
    }
  },
  async apagar(chave: string): Promise<void> {
    try {
      if (Platform.OS === 'web') {
        armazenamentoWeb()?.removeItem(chave);
        return;
      }
      await SecureStore.deleteItemAsync(chave);
    } catch {
      // nada a fazer
    }
  },
};

export const local = {
  async lerJson<T>(chave: string): Promise<T | null> {
    try {
      const texto = await AsyncStorage.getItem(chave);
      return texto ? (JSON.parse(texto) as T) : null;
    } catch {
      return null;
    }
  },
  async gravarJson(chave: string, valor: unknown): Promise<void> {
    try {
      await AsyncStorage.setItem(chave, JSON.stringify(valor));
    } catch {
      // Sem espaço: o app continua funcionando online.
    }
  },
  async apagar(chave: string): Promise<void> {
    try {
      await AsyncStorage.removeItem(chave);
    } catch {
      // nada a fazer
    }
  },
  /** Apaga todas as chaves que começam com o prefixo (ex.: tudo de um usuário). */
  async apagarPrefixo(prefixo: string): Promise<void> {
    try {
      const chaves = await AsyncStorage.getAllKeys();
      const alvo = chaves.filter((c) => c.startsWith(prefixo));
      if (alvo.length) await AsyncStorage.multiRemove(alvo);
    } catch {
      // nada a fazer
    }
  },
};
