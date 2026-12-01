import Ionicons from '@expo/vector-icons/Ionicons';
import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import type { AvatarPadrao, PerfilLocal } from '../lib/perfilLocal';
import { useTema } from '../lib/tema';
import { Mascote, Texto } from './ui';

const OPCOES: { valor: AvatarPadrao; rotulo: string }[] = [
  { valor: 'roxo', rotulo: 'Pato no fundo roxo' },
  { valor: 'azul', rotulo: 'Pato no fundo azul' },
  { valor: 'verde', rotulo: 'Pato no fundo verde' },
];

/** Avatar opcional: um dos patos do Ducks ou uma foto da galeria (a foto fica só no aparelho). */
export function SeletorAvatar({ valor, aoMudar }: { valor: PerfilLocal['avatar']; aoMudar: (v: PerfilLocal['avatar']) => void }) {
  const { cores } = useTema();
  const [erro, setErro] = useState<string | null>(null);

  async function escolherFoto() {
    setErro(null);
    try {
      const permissao = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permissao.granted) {
        setErro('Sem permissão para abrir a galeria. Você pode usar um dos patos.');
        return;
      }
      const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.7 });
      if (!r.canceled && r.assets[0]) aoMudar({ uri: r.assets[0].uri });
    } catch {
      setErro('Não foi possível abrir a galeria.');
    }
  }

  const foto = typeof valor === 'object' ? valor.uri : null;
  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
        {OPCOES.map((o) => {
          const ativo = valor === o.valor;
          return (
            <Pressable
              key={o.valor}
              accessibilityRole="radio"
              accessibilityLabel={o.rotulo}
              accessibilityState={{ selected: ativo }}
              onPress={() => aoMudar(o.valor)}
              style={{ borderRadius: 32, borderWidth: 3, borderColor: ativo ? cores.destaque : 'transparent', padding: 2 }}
            >
              <Mascote tamanho={52} fundo={o.valor} estilo={{ borderRadius: 26 }} />
            </Pressable>
          );
        })}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Escolher foto da galeria"
          onPress={escolherFoto}
          style={{ width: 60, height: 60, borderRadius: 30, borderWidth: foto ? 3 : 1.5, borderColor: foto ? cores.destaque : cores.borda, alignItems: 'center', justifyContent: 'center', overflow: 'hidden', backgroundColor: cores.superficieAlt }}
        >
          {foto ? <Image source={{ uri: foto }} style={{ width: '100%', height: '100%' }} /> : <Ionicons name="add" size={26} color={cores.titulo} />}
        </Pressable>
      </View>
      {!!erro && <Texto variante="fraco">{erro}</Texto>}
    </View>
  );
}

/** Mostra o avatar escolhido (ou o pato roxo). */
export function Avatar({ valor, tamanho = 72 }: { valor: PerfilLocal['avatar']; tamanho?: number }) {
  if (typeof valor === 'object')
    return <Image source={{ uri: valor.uri }} style={{ width: tamanho, height: tamanho, borderRadius: tamanho / 2 }} accessibilityLabel="Sua foto" />;
  return <Mascote tamanho={tamanho} fundo={valor} estilo={{ borderRadius: tamanho / 2 }} />;
}
