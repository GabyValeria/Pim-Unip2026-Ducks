import Ionicons from '@expo/vector-icons/Ionicons';
import { View } from 'react-native';
import { percentual } from '../lib/formatacao';
import { useTema } from '../lib/tema';
import type { SimuladoEstudante } from '../lib/tipos';
import { Cartao, Linha, Selo, Texto, type NomeIcone } from './ui';

export function CartaoSimulado({ s, aoTocar }: { s: SimuladoEstudante; aoTocar: () => void }) {
  const { cores } = useTema();
  const aprovado = s.melhorNota != null && s.melhorNota >= s.notaMinimaAprovacao;
  const info: [NomeIcone, string][] = [
    ['help-circle-outline', `${s.numeroQuestoes} questões`],
    ['timer-outline', s.tempoLimiteMinutos ? `${s.tempoLimiteMinutos} min` : 'Sem limite de tempo'],
    ['star-outline', `Até ${s.recompensaXP} XP · aprovação com ${s.notaMinimaAprovacao}%`],
    ['repeat-outline', s.tentativasRestantes == null ? 'Tentativas ilimitadas' : `${s.tentativasRestantes} tentativa(s) restante(s)`],
  ];
  return (
    <Cartao aoTocar={aoTocar} rotulo={`${s.tentativaEmAndamentoID ? 'Continuar' : 'Abrir'} simulado ${s.titulo}`} testID={`simulado-${s.provaID}`}>
      <Linha>
        {!!s.tentativaEmAndamentoID && <Selo texto="Em andamento" icone="time-outline" tipo="ouro" />}
        {s.melhorNota != null && <Selo texto={`Melhor nota ${percentual(s.melhorNota)}`} tipo={aprovado ? 'sucesso' : 'perigo'} />}
      </Linha>
      <Texto variante="subtitulo">{s.titulo}</Texto>
      {!!s.descricao && (
        <Texto variante="fraco" linhas={2}>
          {s.descricao}
        </Texto>
      )}
      <View style={{ gap: 2 }}>
        {info.map(([icone, texto]) => (
          <Linha key={texto} gap={6}>
            <Ionicons name={icone} size={16} color={cores.primaria} />
            <Texto variante="fraco">{texto}</Texto>
          </Linha>
        ))}
      </View>
    </Cartao>
  );
}
