import { View } from 'react-native';
import type { Materia } from '../lib/tipos';
import { Chip } from './ui';

/** Chips de matérias (interesses do aluno). */
export function SeletorInteresses({ materias, selecionadas, aoMudar }: { materias: Materia[]; selecionadas: number[]; aoMudar: (ids: number[]) => void }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {materias.map((m) => {
        const ativo = selecionadas.includes(m.materiaID);
        return (
          <Chip
            key={m.materiaID}
            texto={m.nomeMateria}
            ativo={ativo}
            testID={`interesse-${m.materiaID}`}
            aoTocar={() => aoMudar(ativo ? selecionadas.filter((id) => id !== m.materiaID) : [...selecionadas, m.materiaID])}
          />
        );
      })}
    </View>
  );
}
