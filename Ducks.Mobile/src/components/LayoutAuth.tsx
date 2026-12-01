import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { raio, useTema } from '../lib/tema';
import { Logo, Texto } from './ui';

/** Moldura das telas de entrada (Figma): logo, cartão branco arredondado e rodapé. */
export function LayoutAuth({
  children,
  titulo,
  subtitulo,
  etapa,
  voltar,
  topo,
}: {
  children: ReactNode;
  titulo: string;
  subtitulo?: string;
  etapa?: string;
  voltar?: boolean;
  topo?: ReactNode;
}) {
  const { cores } = useTema();
  const router = useRouter();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: cores.fundo }} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, padding: 16, gap: 16, justifyContent: 'center' }} keyboardShouldPersistTaps="handled">
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 44 }}>
            {voltar ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Voltar"
                onPress={() => (router.canGoBack() ? router.back() : router.replace('/login'))}
                hitSlop={8}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44, minWidth: 44 }}
              >
                <Ionicons name="arrow-back" size={22} color={cores.primaria} />
                <Texto variante="rotulo" cor={cores.primaria}>
                  Voltar
                </Texto>
              </Pressable>
            ) : (
              <Logo tamanho={26} />
            )}
            {!!etapa && (
              <Texto variante="pequeno" cor={cores.primaria}>
                {etapa}
              </Texto>
            )}
          </View>
          {topo}
          <View style={{ backgroundColor: cores.superficie, borderRadius: raio.g, padding: 20, gap: 16, borderWidth: 1, borderColor: cores.borda }}>
            <View style={{ gap: 4 }}>
              <Texto variante="tituloGrande">{titulo}</Texto>
              {!!subtitulo && <Texto>{subtitulo}</Texto>}
            </View>
            {children}
          </View>
          <Texto variante="pequeno" centro>
            © 2026 Ducks · Plataforma educacional gamificada
          </Texto>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function LinkTexto({ texto, acao, aoTocar, testID }: { texto: string; acao: string; aoTocar: () => void; testID?: string }) {
  const { cores } = useTema();
  return (
    <Pressable testID={testID} accessibilityRole="link" accessibilityLabel={`${texto} ${acao}`} onPress={aoTocar} style={{ minHeight: 44, justifyContent: 'center', alignItems: 'center' }} hitSlop={6}>
      <Texto centro>
        {texto}{' '}
        <Texto variante="rotulo" cor={cores.primaria}>
          {acao}
        </Texto>
      </Texto>
    </Pressable>
  );
}
