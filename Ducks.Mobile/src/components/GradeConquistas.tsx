import Ionicons from '@expo/vector-icons/Ionicons';
import { View } from 'react-native';
import { data, numero } from '../lib/formatacao';
import { useTema } from '../lib/tema';
import type { ConquistaAluno } from '../lib/tipos';
import { Texto } from './ui';

/** Grade de conquistas: ganhas em ouro; bloqueadas em cinza com o XP que falta (dados da API). */
export function GradeConquistas({ conquistas, totalXP }: { conquistas: ConquistaAluno[]; totalXP: number }) {
  const { cores } = useTema();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {conquistas.map((c) => {
        const ganha = !!c.conquistadaEm;
        const falta = Math.max(0, c.xpNecessario - totalXP);
        return (
          <View
            key={c.conquistaID}
            accessible
            accessibilityLabel={`${c.nome}. ${ganha ? `Conquistada em ${data(c.conquistadaEm)}` : `Bloqueada${falta ? `, faltam ${falta} XP` : ''}`}. ${c.descricao}`}
            style={{ width: '31%', flexGrow: 1, minWidth: 96, alignItems: 'center', gap: 4, paddingVertical: 10, paddingHorizontal: 6, borderRadius: 16, backgroundColor: ganha ? cores.alertaFundo : cores.superficieAlt, borderWidth: 1, borderColor: ganha ? cores.destaque : cores.borda }}
            testID={`conquista-${c.conquistaID}`}
          >
            <View style={{ width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: ganha ? cores.destaque : cores.bloqueado }}>
              <Ionicons name={ganha ? 'trophy' : 'lock-closed'} size={22} color={ganha ? '#1c1c1c' : '#ffffff'} />
            </View>
            <Texto variante="rotulo" centro linhas={2} cor={ganha ? cores.titulo : cores.textoFraco} estilo={{ fontSize: 13, lineHeight: 17 }}>
              {c.nome}
            </Texto>
            <Texto variante="pequeno" centro>
              {ganha ? data(c.conquistadaEm) : falta ? `Faltam ${numero(falta)} XP` : 'Quase lá'}
            </Texto>
          </View>
        );
      })}
    </View>
  );
}
