import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect, useRouter, type Href } from 'expo-router';
import { useCallback } from 'react';
import { View } from 'react-native';
import { Aviso, Cartao, EstadoVazio, EsqueletoLista, Tela, Texto } from '../components/ui';
import { useResumo } from '../lib/resumo';
import { useTema } from '../lib/tema';

/** Notificações montadas a partir da situação real do aluno na API (igual ao site). */
export default function Notificacoes() {
  const router = useRouter();
  const { cores } = useTema();
  const { notificacoes, carregandoNotificacoes, erroNotificacoes, recarregar, marcarLidas } = useResumo();

  useFocusEffect(
    useCallback(() => {
      marcarLidas();
    }, [marcarLidas])
  );

  return (
    <Tela atualizando={carregandoNotificacoes && notificacoes.length > 0} aoAtualizar={recarregar} testID="tela-notificacoes">
      {erroNotificacoes && <Aviso tipo="alerta" texto="Não deu para atualizar as notificações agora. Puxe para tentar de novo." />}
      {carregandoNotificacoes && !notificacoes.length ? (
        <EsqueletoLista quantidade={2} />
      ) : notificacoes.length ? (
        notificacoes.map((n) => (
          <Cartao key={n.id} aoTocar={() => router.push(n.destino as Href)} rotulo={`${n.titulo}. ${n.texto}`} estilo={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
            <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: cores.infoFundo, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name={n.icone} size={22} color={cores.primaria} />
            </View>
            <View style={{ flex: 1 }}>
              <Texto variante="rotulo">{n.titulo}</Texto>
              <Texto variante="fraco">{n.texto}</Texto>
            </View>
            <Ionicons name="chevron-forward" size={18} color={cores.textoFraco} />
          </Cartao>
        ))
      ) : (
        <EstadoVazio icone="notifications-off-outline" texto="Tudo em dia! Nenhuma notificação por enquanto." />
      )}
    </Tela>
  );
}
