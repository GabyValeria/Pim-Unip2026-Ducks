import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router/js-tabs';
import type { ColorValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CabecalhoApp } from '../../components/Globais';
import { useResumo } from '../../lib/resumo';
import { fontes, useTema } from '../../lib/tema';

type NomeIcone = keyof typeof Ionicons.glyphMap;

function icone(ativo: NomeIcone, inativo: NomeIcone) {
  function IconeAba({ color, size, focused }: { color: ColorValue; size: number; focused: boolean }) {
    return <Ionicons name={focused ? ativo : inativo} color={color as string} size={size} />;
  }
  return IconeAba;
}

/** 4 abas do Figma: Início, Cursos, Desafios e Perfil. */
export default function LayoutAbas() {
  const { cores } = useTema();
  const { xp, naoLidas } = useResumo();
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        header: () => <CabecalhoApp xp={xp} notificacoes={naoLidas} />,
        tabBarActiveTintColor: cores.primaria,
        tabBarInactiveTintColor: cores.textoFraco,
        tabBarStyle: { backgroundColor: cores.superficie, borderTopColor: cores.borda, minHeight: 60 + insets.bottom, paddingTop: 6 },
        tabBarLabelStyle: { fontFamily: fontes.textoMedio, fontSize: 12 },
        sceneStyle: { backgroundColor: cores.fundo },
      }}
    >
      <Tabs.Screen name="inicio" options={{ title: 'Início', tabBarIcon: icone('home', 'home-outline'), tabBarButtonTestID: 'aba-inicio' }} />
      <Tabs.Screen name="cursos" options={{ title: 'Cursos', tabBarIcon: icone('book', 'book-outline'), tabBarButtonTestID: 'aba-cursos' }} />
      <Tabs.Screen name="desafios" options={{ title: 'Desafios', tabBarIcon: icone('flag', 'flag-outline'), tabBarButtonTestID: 'aba-desafios' }} />
      <Tabs.Screen name="perfil" options={{ title: 'Perfil', tabBarIcon: icone('person', 'person-outline'), tabBarButtonTestID: 'aba-perfil' }} />
    </Tabs>
  );
}
