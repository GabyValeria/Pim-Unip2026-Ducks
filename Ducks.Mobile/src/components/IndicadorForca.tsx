import Ionicons from '@expo/vector-icons/Ionicons';
import { View } from 'react-native';
import { useTema } from '../lib/tema';
import { forcaSenha } from '../lib/validacao';
import { Texto } from './ui';

/** Força da senha e regras (a API exige 8 a 128 caracteres; o resto é orientação). */
export function IndicadorForca({ senha }: { senha: string }) {
  const { cores } = useTema();
  if (!senha) return null;
  const f = forcaSenha(senha);
  const corNivel = [cores.perigo, cores.perigo, '#d97706', cores.sucesso, cores.sucesso][f.nivel];
  return (
    <View style={{ gap: 6 }} accessibilityLabel={`Força da senha: ${f.rotulo}`} testID="forca-senha">
      <View style={{ flexDirection: 'row', gap: 4 }}>
        {[1, 2, 3, 4].map((n) => (
          <View key={n} style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: f.nivel >= n ? corNivel : cores.esqueleto }} />
        ))}
      </View>
      <Texto variante="pequeno" cor={corNivel}>
        Força: {f.rotulo}
      </Texto>
      {f.regras.map((r) => (
        <View key={r.texto} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Ionicons name={r.ok ? 'checkmark-circle' : 'ellipse-outline'} size={16} color={r.ok ? cores.sucesso : cores.textoFraco} />
          <Texto variante="fraco">{r.texto}</Texto>
        </View>
      ))}
    </View>
  );
}
