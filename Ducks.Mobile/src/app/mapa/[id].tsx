import Ionicons from '@expo/vector-icons/Ionicons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Animated, Pressable, View } from 'react-native';
import { BarraProgresso, Botao, Cartao, Consulta, Linha, Tela, Texto } from '../../components/ui';
import { percentual } from '../../lib/formatacao';
import { aulasConcluidasPendentes } from '../../lib/offline';
import { fontes, marca, useTema } from '../../lib/tema';
import { useConsulta } from '../../lib/useConsulta';
import { carregarCurso } from '../../lib/curso';

type EstadoNo = 'concluida' | 'atual' | 'futura';

/**
 * Tela 10 (Mapa da trilha): um nó por aula, agrupados por módulo, em zigue-zague.
 * Concluída = ouro, atual = roxo pulsando, futura = cinza (a API não bloqueia aulas fora de ordem,
 * então os nós cinza também abrem a aula).
 */
export default function MapaTrilha() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const trilhaId = Number(id);
  const router = useRouter();
  const [pendentes, setPendentes] = useState<number[]>([]);
  const consulta = useConsulta(Number.isFinite(trilhaId) ? `curso:${trilhaId}` : null, () => carregarCurso(trilhaId));

  useEffect(() => {
    aulasConcluidasPendentes().then(setPendentes);
  }, [consulta.dados]);

  return (
    <Tela atualizando={consulta.atualizando} aoAtualizar={consulta.recarregar} testID="tela-mapa">
      <Stack.Screen options={{ title: consulta.dados?.trilha.nomeTrilha ?? 'Mapa da trilha' }} />
      <Consulta estado={consulta}>
        {({ trilha, matricula, progresso }) => {
          const concluidas = new Set([...(progresso?.modulos.flatMap((m) => m.aulas.filter((a) => a.concluida).map((a) => a.aulaID)) ?? []), ...pendentes]);
          const todas = trilha.modulos.flatMap((m) => m.aulas);
          const atual = todas.find((a) => !concluidas.has(a.aulaID))?.aulaID ?? null;
          const feitas = todas.filter((a) => concluidas.has(a.aulaID)).length;
          let indice = 0;
          return (
            <>
              <Cartao>
                <Texto variante="pequeno">SEU CAMINHO</Texto>
                <Texto variante="subtitulo">
                  {feitas} de {todas.length} aulas concluídas
                </Texto>
                <BarraProgresso percentual={progresso?.percentual ?? (todas.length ? (feitas / todas.length) * 100 : 0)} />
                {!matricula && (
                  <Botao titulo="Matricular-se para registrar o progresso" compacto aoTocar={() => router.replace({ pathname: '/curso/[id]', params: { id: String(trilhaId) } })} />
                )}
                <Legenda />
              </Cartao>
              {trilha.modulos.map((m, mi) => {
                const pm = progresso?.modulos.find((x) => x.moduloID === m.moduloID);
                return (
                  <View key={m.moduloID} style={{ gap: 6 }}>
                    <View style={{ alignItems: 'center', gap: 2, marginTop: 8 }}>
                      <Texto variante="pequeno">MÓDULO {mi + 1}</Texto>
                      <Texto variante="subtitulo" centro>
                        {m.titulo}
                      </Texto>
                      {pm && <Texto variante="fraco">{percentual(pm.percentual)}</Texto>}
                    </View>
                    {m.aulas.map((a) => {
                      const estado: EstadoNo = concluidas.has(a.aulaID) ? 'concluida' : a.aulaID === atual ? 'atual' : 'futura';
                      const deslocamento = [0, 60, 0, -60][indice++ % 4];
                      return (
                        <View key={a.aulaID} style={{ alignItems: 'center', transform: [{ translateX: deslocamento }] }}>
                          <No estado={estado} titulo={a.titulo} aoTocar={() => router.push({ pathname: '/aula/[id]', params: { id: String(a.aulaID), trilhaId: String(trilhaId) } })} testID={`no-${a.aulaID}`} />
                        </View>
                      );
                    })}
                    {pm?.simulados.map((s) => (
                      <View key={s.provaID} style={{ alignItems: 'center' }}>
                        <Botao titulo={`Simulado: ${s.titulo}`} icone={s.aprovado ? 'ribbon' : 'document-text'} tipo={s.aprovado ? 'contorno' : 'primario'} compacto aoTocar={() => router.push({ pathname: '/simulado/[id]', params: { id: String(s.provaID) } })} />
                      </View>
                    ))}
                  </View>
                );
              })}
              {todas.length === 0 && <Texto centro>Este curso ainda não tem aulas publicadas.</Texto>}
            </>
          );
        }}
      </Consulta>
    </Tela>
  );
}

function No({ estado, titulo, aoTocar, testID }: { estado: EstadoNo; titulo: string; aoTocar: () => void; testID?: string }) {
  const { cores, reduzirMovimento } = useTema();
  const pulso = useState(() => new Animated.Value(1))[0];

  useEffect(() => {
    if (estado !== 'atual' || reduzirMovimento) return;
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(pulso, { toValue: 1.12, duration: 700, useNativeDriver: true }),
        Animated.timing(pulso, { toValue: 1, duration: 700, useNativeDriver: true }),
      ])
    );
    anim.start();
    return () => anim.stop();
  }, [estado, pulso, reduzirMovimento]);

  const fundo = estado === 'concluida' ? marca.ouro : estado === 'atual' ? marca.roxo : cores.bloqueado;
  const icone = estado === 'concluida' ? 'checkmark' : estado === 'atual' ? 'play' : 'book-outline';
  const corIcone = estado === 'concluida' ? '#1c1c1c' : '#ffffff';
  const nomeEstado = estado === 'concluida' ? 'concluída' : estado === 'atual' ? 'aula atual' : 'próxima aula';
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${titulo}, ${nomeEstado}`} onPress={aoTocar} style={{ alignItems: 'center', gap: 4, maxWidth: 180 }} testID={testID}>
      <Animated.View
        style={{
          width: 68,
          height: 68,
          borderRadius: 34,
          backgroundColor: fundo,
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: 4,
          borderColor: estado === 'atual' ? '#d9c8ff' : 'transparent',
          transform: [{ scale: pulso }],
          shadowColor: '#000',
          shadowOpacity: 0.15,
          shadowRadius: 6,
          shadowOffset: { width: 0, height: 3 },
          elevation: 3,
        }}
      >
        <Ionicons name={icone} size={28} color={corIcone} />
      </Animated.View>
      <Texto variante="pequeno" centro linhas={2} cor={estado === 'futura' ? cores.textoFraco : cores.titulo} estilo={{ fontFamily: fontes.textoMedio }}>
        {titulo}
      </Texto>
    </Pressable>
  );
}

function Legenda() {
  const { cores } = useTema();
  const itens = [
    { cor: marca.ouro, texto: 'Concluída' },
    { cor: marca.roxo, texto: 'Atual' },
    { cor: cores.bloqueado, texto: 'Próximas' },
  ];
  return (
    <Linha gap={14}>
      {itens.map((i) => (
        <Linha key={i.texto} gap={6}>
          <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: i.cor }} />
          <Texto variante="fraco">{i.texto}</Texto>
        </Linha>
      ))}
    </Linha>
  );
}
