import { Montserrat_700Bold } from '@expo-google-fonts/montserrat/700Bold';
import { Montserrat_800ExtraBold } from '@expo-google-fonts/montserrat/800ExtraBold';
import { Poppins_400Regular } from '@expo-google-fonts/poppins/400Regular';
import { Poppins_500Medium } from '@expo-google-fonts/poppins/500Medium';
import { Poppins_600SemiBold } from '@expo-google-fonts/poppins/600SemiBold';
import { useFonts } from 'expo-font';
import { Stack, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ProvedorConquistas } from '../components/Conquistas';
import { FaixasGlobais } from '../components/Globais';
import { iniciarMonitorConexao } from '../lib/offline';
import { rascunhoCadastro } from '../lib/rascunhoCadastro';
import { ProvedorResumo } from '../lib/resumo';
import { ProvedorSessao, useSessao } from '../lib/sessao';
import { fontes, ProvedorTema, useTema } from '../lib/tema';

// Mantém a splash nativa (mascote sobre #503783) até as fontes e a sessão estarem prontas.
SplashScreen.preventAutoHideAsync().catch(() => undefined);

/** Rotas abertas sem login. */
const ROTAS_PUBLICAS = new Set(['(auth)', 'redefinir-senha']);

function Navegacao() {
  const { cores, escuro } = useTema();
  const { estado } = useSessao();
  const segmentos = useSegments();
  const router = useRouter();

  useEffect(() => iniciarMonitorConexao(), []);

  useEffect(() => {
    if (estado === 'carregando') return;
    void SplashScreen.hideAsync().catch(() => undefined);
    const primeiro = segmentos[0] as string | undefined;
    const publica = !primeiro || ROTAS_PUBLICAS.has(primeiro);
    if (estado === 'anonimo' && !publica) router.replace('/login');
    else if (estado === 'logado' && primeiro === '(auth)' && !rascunhoCadastro.finalizando) router.replace('/inicio');
  }, [estado, segmentos, router]);

  return (
    <View style={{ flex: 1, backgroundColor: cores.fundo }}>
      <StatusBar style={escuro ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: cores.superficie },
          headerTintColor: cores.titulo,
          headerTitleStyle: { fontFamily: fontes.titulo, fontSize: 17 },
          headerBackButtonDisplayMode: 'minimal',
          contentStyle: { backgroundColor: cores.fundo },
          headerShadowVisible: false,
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false, animation: 'fade' }} />
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="(abas)" options={{ headerShown: false }} />
        <Stack.Screen name="conta-criada" options={{ headerShown: false, gestureEnabled: false }} />
        <Stack.Screen name="redefinir-senha" options={{ title: 'Nova senha' }} />
        <Stack.Screen name="curso/[id]" options={{ title: 'Curso' }} />
        <Stack.Screen name="mapa/[id]" options={{ title: 'Mapa da trilha' }} />
        <Stack.Screen name="aula/[id]" options={{ title: 'Aula' }} />
        <Stack.Screen name="simulados" options={{ title: 'Provas e simulados' }} />
        <Stack.Screen name="gerar-prova" options={{ title: 'Gerar prova' }} />
        <Stack.Screen name="simulado/[id]" options={{ title: 'Simulado' }} />
        <Stack.Screen name="prova/[id]" options={{ title: 'Atividade', gestureEnabled: true }} />
        <Stack.Screen name="resultado/[id]" options={{ title: 'Resultado' }} />
        <Stack.Screen name="duckbot" options={{ title: 'Duck Bot', presentation: 'modal' }} />
        <Stack.Screen name="notificacoes" options={{ title: 'Notificações' }} />
        <Stack.Screen name="conquistas" options={{ title: 'Conquistas' }} />
        <Stack.Screen name="desempenho" options={{ title: 'Meu desempenho' }} />
        <Stack.Screen name="editar-perfil" options={{ title: 'Editar perfil' }} />
        <Stack.Screen name="trocar-senha" options={{ title: 'Trocar senha' }} />
        <Stack.Screen name="privacidade" options={{ title: 'Privacidade e dados' }} />
        <Stack.Screen name="desativar-conta" options={{ title: 'Desativar conta' }} />
      </Stack>
      <FaixasGlobais />
    </View>
  );
}

function ComResumo() {
  const { estado } = useSessao();
  return (
    <ProvedorResumo ativo={estado === 'logado'}>
      <ProvedorConquistas>
        <Navegacao />
      </ProvedorConquistas>
    </ProvedorResumo>
  );
}

export default function LayoutRaiz() {
  const [fontesProntas, erroFontes] = useFonts({
    Poppins_400Regular,
    Poppins_500Medium,
    Poppins_600SemiBold,
    Montserrat_700Bold,
    Montserrat_800ExtraBold,
  });
  if (!fontesProntas && !erroFontes) return null;
  return (
    <SafeAreaProvider>
      <ProvedorTema>
        <ProvedorSessao>
          <ComResumo />
        </ProvedorSessao>
      </ProvedorTema>
    </SafeAreaProvider>
  );
}
