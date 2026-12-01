import Ionicons from '@expo/vector-icons/Ionicons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { Aviso, Botao, Cartao, Consulta, Linha, Mascote, Selo, Tela, Texto, type NomeIcone } from '../../components/ui';
import { alunoApi } from '../../lib/endpoints';
import { textoDoErro } from '../../lib/erros';
import { dataHora, percentual } from '../../lib/formatacao';
import { useTema } from '../../lib/tema';
import type { SimuladoEstudante, TentativaResumo } from '../../lib/tipos';
import { useConsulta } from '../../lib/useConsulta';

/** Detalhe do simulado: regras, melhor nota, tentativas anteriores e iniciar/continuar. */
export default function DetalheSimulado() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const provaId = Number(id);
  const router = useRouter();
  const { cores } = useTema();
  const [iniciando, setIniciando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const consulta = useConsulta<{ s: SimuladoEstudante; tentativas: TentativaResumo[] }>(Number.isFinite(provaId) ? `simulado:${provaId}` : null, async () => {
    const [s, t] = await Promise.all([alunoApi.simulado(provaId), alunoApi.tentativas({ provaID: provaId, pageSize: 20 })]);
    return { s, tentativas: t.items };
  });

  async function iniciar() {
    setErro(null);
    setIniciando(true);
    try {
      // Cria a tentativa (201) ou devolve a que está em andamento (200).
      const t = await alunoApi.iniciarTentativa(provaId);
      router.push({ pathname: '/prova/[id]', params: { id: String(t.provaUsuarioID) } });
    } catch (e) {
      setErro(textoDoErro(e));
    } finally {
      setIniciando(false);
    }
  }

  return (
    <Tela atualizando={consulta.atualizando} aoAtualizar={consulta.recarregar} testID="tela-simulado">
      <Stack.Screen options={{ title: consulta.dados?.s.titulo ?? 'Simulado' }} />
      <Consulta estado={consulta}>
        {({ s, tentativas }) => {
          const semTentativas = s.tentativasRestantes != null && s.tentativasRestantes <= 0 && !s.tentativaEmAndamentoID;
          const regras: [NomeIcone, string][] = [
            ['help-circle-outline', `${s.numeroQuestoes} questões de múltipla escolha`],
            ['timer-outline', s.tempoLimiteMinutos ? `${s.tempoLimiteMinutos} minutos (o relógio é do servidor e a prova finaliza sozinha ao zerar)` : 'Sem limite de tempo'],
            ['checkmark-done-outline', `Aprovação com ${s.notaMinimaAprovacao}% de acertos`],
            ['star-outline', `Até ${s.recompensaXP} XP`],
            ['repeat-outline', s.tentativasRestantes == null ? 'Tentativas ilimitadas' : `${s.tentativasRestantes} tentativa(s) restante(s)`],
            ['save-outline', 'Suas respostas são salvas automaticamente, até sem internet'],
          ];
          return (
            <>
              <Linha estilo={{ flexWrap: 'nowrap' }} gap={12}>
                <Mascote tamanho={72} fundo="verde" />
                <View style={{ flex: 1 }}>
                  <Texto variante="titulo">{s.titulo}</Texto>
                  {s.melhorNota != null && <Selo texto={`Melhor nota ${percentual(s.melhorNota)}`} tipo={s.melhorNota >= s.notaMinimaAprovacao ? 'sucesso' : 'perigo'} />}
                </View>
              </Linha>
              {!!s.descricao && <Texto>{s.descricao}</Texto>}
              <Cartao>
                {regras.map(([icone, texto]) => (
                  <Linha key={texto} gap={8} estilo={{ flexWrap: 'nowrap', alignItems: 'flex-start' }}>
                    <Ionicons name={icone} size={18} color={cores.primaria} />
                    <Texto estilo={{ flex: 1 }}>{texto}</Texto>
                  </Linha>
                ))}
              </Cartao>
              <Aviso texto={erro} />
              {semTentativas ? (
                <Aviso tipo="info" texto="Você já usou todas as tentativas deste simulado." />
              ) : (
                <Botao titulo={s.tentativaEmAndamentoID ? 'Continuar prova' : tentativas.length ? 'Fazer de novo' : 'Começar prova'} icone="play" aoTocar={iniciar} carregando={iniciando} testID="iniciar-prova" />
              )}
              {tentativas.length > 0 && <Texto variante="subtitulo">Suas tentativas</Texto>}
              {tentativas.map((t) => (
                <Cartao key={t.provaUsuarioID} aoTocar={() => router.push({ pathname: t.status === 'CONCLUIDA' ? '/resultado/[id]' : '/prova/[id]', params: { id: String(t.provaUsuarioID) } })} rotulo={`Tentativa ${t.numeroTentativa}`}>
                  <Linha estilo={{ justifyContent: 'space-between' }}>
                    <Texto variante="rotulo">Tentativa {t.numeroTentativa}</Texto>
                    {t.status === 'EM_ANDAMENTO' ? <Selo texto="Em andamento" tipo="ouro" /> : <Selo texto={percentual(t.notaPercentual)} tipo={t.aprovado ? 'sucesso' : 'perigo'} />}
                  </Linha>
                  <Texto variante="fraco">{dataHora(t.iniciadoEm)}</Texto>
                </Cartao>
              ))}
            </>
          );
        }}
      </Consulta>
    </Tela>
  );
}
