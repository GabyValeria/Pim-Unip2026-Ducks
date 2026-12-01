import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Animated, Image, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { aoAcordarServidor } from '../lib/http';
import { aoMudarConexao, aoMudarFila } from '../lib/offline';
import { fontes, raio, useTema } from '../lib/tema';
import { numero } from '../lib/formatacao';
import { BotaoIcone, Logo } from './ui';

/**
 * Faixas globais (aparecem por cima de todas as telas):
 * - "Sem conexão" com o número de ações esperando para enviar;
 * - "Acordando o servidor…" enquanto o cliente HTTP repete chamadas ao banco serverless.
 */
export function FaixasGlobais() {
  const { cores } = useTema();
  const insets = useSafeAreaInsets();
  const [online, setOnline] = useState(true);
  const [pendentes, setPendentes] = useState(0);
  const [acordando, setAcordando] = useState(false);

  useEffect(() => aoMudarConexao(setOnline), []);
  useEffect(() => aoMudarFila(setPendentes), []);
  useEffect(() => aoAcordarServidor(setAcordando), []);

  if (online && !acordando) return null;
  const texto = !online
    ? `Sem conexão${pendentes ? ` · ${pendentes} ${pendentes === 1 ? 'ação pendente' : 'ações pendentes'} para enviar` : ''}`
    : 'Acordando o servidor…';
  return (
    <View
      testID={!online ? 'faixa-offline' : 'faixa-acordando'}
      accessibilityRole="alert"
      accessibilityLiveRegion="polite"
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        paddingBottom: Math.max(insets.bottom, 8) + 56,
        paddingTop: 8,
        alignItems: 'center',
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: !online ? '#2b2b33' : cores.roxoCartao, paddingHorizontal: 16, paddingVertical: 10, borderRadius: raio.total, maxWidth: '92%' }}>
        <Ionicons name={!online ? 'cloud-offline' : 'cafe'} size={18} color="#fff" />
        <Text style={{ color: '#fff', fontFamily: fontes.textoMedio, fontSize: 14, flexShrink: 1 }}>{texto}</Text>
      </View>
    </View>
  );
}

/** Cabeçalho branco das abas (Figma): logo, chip de XP e sino de notificações. */
export function CabecalhoApp({ xp, notificacoes }: { xp: number | null; notificacoes: number }) {
  const { cores } = useTema();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ backgroundColor: cores.superficie, paddingTop: insets.top + 6, paddingBottom: 8, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderBottomColor: cores.borda }}>
      <Logo tamanho={24} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        <View accessibilityLabel={`${xp ?? 0} pontos de experiência`} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: cores.alertaFundo, borderRadius: raio.total, paddingHorizontal: 10, paddingVertical: 6 }} testID="chip-xp">
          <Ionicons name="star" size={16} color="#d4a600" />
          <Text style={{ fontFamily: fontes.textoForte, color: cores.titulo, fontSize: 13 }} maxFontSizeMultiplier={1.4}>
            {numero(xp ?? 0)} XP
          </Text>
        </View>
        <BotaoIcone icone="notifications-outline" rotulo="Notificações" selo={notificacoes} aoTocar={() => router.push('/notificacoes')} testID="sino" />
      </View>
    </View>
  );
}

/** Botão flutuante do Duck Bot (mascote). Envia lessonId/moduleId quando aberto de uma aula. */
export function BotaoDuckBot({ aulaId, moduloId, titulo }: { aulaId?: number; moduloId?: number; titulo?: string }) {
  const { cores, reduzirMovimento } = useTema();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const balanco = useState(() => new Animated.Value(0))[0];

  useEffect(() => {
    if (reduzirMovimento) return;
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(balanco, { toValue: 1, duration: 1400, useNativeDriver: true }),
        Animated.timing(balanco, { toValue: 0, duration: 1400, useNativeDriver: true }),
      ])
    );
    anim.start();
    return () => anim.stop();
  }, [balanco, reduzirMovimento]);

  const sobe = balanco.interpolate({ inputRange: [0, 1], outputRange: [0, -4] });
  const params: Record<string, string> = {};
  if (aulaId) params.aulaId = String(aulaId);
  if (moduloId) params.moduloId = String(moduloId);
  if (titulo) params.titulo = titulo;

  return (
    <Animated.View style={{ position: 'absolute', right: 16, bottom: 16 + (insets.bottom > 0 ? 0 : 0), transform: [{ translateY: sobe }] }}>
      <Pressable
        testID="botao-duckbot"
        accessibilityRole="button"
        accessibilityLabel={aulaId ? 'Perguntar ao Duck Bot sobre esta aula' : 'Abrir o Duck Bot'}
        onPress={() => router.push({ pathname: '/duckbot', params })}
        style={({ pressed }) => ({
          width: 64,
          height: 64,
          borderRadius: 32,
          backgroundColor: cores.destaque,
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: 3,
          borderColor: cores.roxoCartao,
          shadowColor: '#000',
          shadowOpacity: 0.2,
          shadowRadius: 8,
          shadowOffset: { width: 0, height: 4 },
          elevation: 6,
          opacity: pressed ? 0.85 : 1,
        })}
      >
        <Image source={require('../../assets/mascote.png')} style={{ width: 46, height: 46 }} />
      </Pressable>
    </Animated.View>
  );
}
