import { Redirect } from 'expo-router';
import { useEffect, useState } from 'react';
import { Animated, Text, View } from 'react-native';
import { Mascote } from '../components/ui';
import { useSessao } from '../lib/sessao';
import { fontes, marca, useTema } from '../lib/tema';

/**
 * Tela 1 (Splash): mascote sobre o roxo #503783 e o logo "Ducks".
 * Continua a splash nativa (expo-splash-screen) enquanto a sessão é restaurada
 * e segue para o Início (logado) ou para o Login.
 */
export default function Splash() {
  const { estado } = useSessao();
  const { reduzirMovimento } = useTema();
  const escala = useState(() => new Animated.Value(reduzirMovimento ? 1 : 0.85))[0];
  const [pronto, setPronto] = useState(false);

  useEffect(() => {
    if (reduzirMovimento) return;
    Animated.spring(escala, { toValue: 1, friction: 5, useNativeDriver: true }).start();
    const t = setTimeout(() => setPronto(true), 700);
    return () => clearTimeout(t);
  }, [escala, reduzirMovimento]);

  const podeSeguir = pronto || reduzirMovimento;
  if (podeSeguir && estado === 'logado') return <Redirect href="/inicio" />;
  if (podeSeguir && estado === 'anonimo') return <Redirect href="/login" />;

  return (
    <View style={{ flex: 1, backgroundColor: marca.roxoPato, alignItems: 'center', justifyContent: 'center', gap: 16 }} testID="splash">
      <Animated.View style={{ transform: [{ scale: escala }] }}>
        <Mascote tamanho={160} />
      </Animated.View>
      <Text accessibilityRole="header" style={{ fontFamily: fontes.tituloForte, fontSize: 40, color: marca.ouro }}>
        Ducks
      </Text>
      <Text style={{ fontFamily: fontes.texto, fontSize: 15, color: '#ffffff' }}>Aprenda, pratique e evolua</Text>
    </View>
  );
}
