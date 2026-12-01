import Ionicons from '@expo/vector-icons/Ionicons';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Animated, Easing, Modal, View } from 'react-native';
import { local } from '../lib/armazenamento';
import { contaApi } from '../lib/endpoints';
import { chaveDoUsuario } from '../lib/offline';
import { raio, useTema } from '../lib/tema';
import { Botao, Mascote, Texto } from './ui';

/**
 * Tela 16 do Figma: modal animado "Conquista desbloqueada".
 * A API não devolve a conquista no "concluir aula" nem no "finalizar simulado", então depois dessas
 * ações o app compara GET /api/conta/conquistas com as que o aluno já tinha visto.
 * No "concluir desafio" a API já devolve o nome da medalha.
 */

export interface ConquistaParaMostrar {
  titulo: string;
  descricao?: string | null;
  xp?: number | null;
}

interface ValorConquistas {
  /** Confere se surgiu conquista nova e mostra o modal. */
  verificar: () => Promise<void>;
  mostrar: (c: ConquistaParaMostrar) => void;
}

const Contexto = createContext<ValorConquistas>({ verificar: async () => undefined, mostrar: () => undefined });

export function ProvedorConquistas({ children }: { children: ReactNode }) {
  const [fila, setFila] = useState<ConquistaParaMostrar[]>([]);

  const mostrar = useCallback((c: ConquistaParaMostrar) => setFila((f) => [...f, c]), []);

  const verificar = useCallback(async () => {
    try {
      const todas = await contaApi.conquistas();
      const ganhas = todas.filter((c) => c.conquistadaEm);
      const chave = chaveDoUsuario('conquistasVistas');
      const vistas = await local.lerJson<number[]>(chave);
      await local.gravarJson(chave, ganhas.map((c) => c.conquistaID));
      if (!vistas) return; // primeira vez neste aparelho: só registra
      const novas = ganhas.filter((c) => !vistas.includes(c.conquistaID));
      if (novas.length) setFila((f) => [...f, ...novas.map((c) => ({ titulo: c.nome, descricao: c.descricao }))]);
    } catch {
      // Sem conexão: confere na próxima ação.
    }
  }, []);

  const valor = useMemo(() => ({ verificar, mostrar }), [verificar, mostrar]);
  const atual = fila[0] ?? null;

  return (
    <Contexto.Provider value={valor}>
      {children}
      <ModalConquista conquista={atual} aoFechar={() => setFila((f) => f.slice(1))} />
    </Contexto.Provider>
  );
}

export const useConquistas = () => useContext(Contexto);

function ModalConquista({ conquista, aoFechar }: { conquista: ConquistaParaMostrar | null; aoFechar: () => void }) {
  const { cores, reduzirMovimento } = useTema();
  const escala = useState(() => new Animated.Value(0.6))[0];
  const giro = useState(() => new Animated.Value(0))[0];

  useEffect(() => {
    if (!conquista) return;
    if (reduzirMovimento) {
      escala.setValue(1);
      return;
    }
    escala.setValue(0.6);
    giro.setValue(0);
    Animated.parallel([
      Animated.spring(escala, { toValue: 1, friction: 4, useNativeDriver: true }),
      Animated.timing(giro, { toValue: 1, duration: 900, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
    ]).start();
  }, [conquista, escala, giro, reduzirMovimento]);

  const rotacao = giro.interpolate({ inputRange: [0, 1], outputRange: ['-20deg', '0deg'] });

  return (
    <Modal visible={!!conquista} transparent animationType="fade" onRequestClose={aoFechar} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: 'rgba(20,10,40,0.7)', justifyContent: 'center', padding: 24 }}>
        <View accessibilityViewIsModal testID="modal-conquista" style={{ backgroundColor: cores.superficie, borderRadius: raio.g, padding: 24, alignItems: 'center', gap: 12 }}>
          <Animated.View style={{ transform: [{ scale: escala }, { rotate: rotacao }] }}>
            <View style={{ width: 120, height: 120, borderRadius: 60, backgroundColor: cores.destaque, alignItems: 'center', justifyContent: 'center' }}>
              <Mascote tamanho={92} />
            </View>
            <View style={{ position: 'absolute', right: -6, bottom: -6, backgroundColor: cores.primaria, borderRadius: 20, padding: 8 }}>
              <Ionicons name="trophy" size={22} color={cores.sobrePrimaria} />
            </View>
          </Animated.View>
          <Texto variante="pequeno" cor={cores.primaria}>
            CONQUISTA DESBLOQUEADA
          </Texto>
          <Texto variante="titulo" centro>
            {conquista?.titulo ?? ''}
          </Texto>
          {!!conquista?.descricao && <Texto centro>{conquista.descricao}</Texto>}
          {!!conquista?.xp && (
            <Texto variante="subtitulo" cor={cores.primaria}>
              +{conquista.xp} XP
            </Texto>
          )}
          <Botao titulo="Continuar" aoTocar={aoFechar} estilo={{ alignSelf: 'stretch' }} testID="fechar-conquista" />
        </View>
      </View>
    </Modal>
  );
}
