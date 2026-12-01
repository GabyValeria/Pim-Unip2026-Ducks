import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Botao, Cartao, Consulta, Linha, Mascote, Selo, Tela, Texto } from '../../components/ui';
import { alunoApi } from '../../lib/endpoints';
import { percentual } from '../../lib/formatacao';
import { useTema } from '../../lib/tema';
import type { Tentativa } from '../../lib/tipos';
import { useConsulta } from '../../lib/useConsulta';

/** Resultado do simulado (Figma "Atividade" final): nota, XP, acertos e a explicação de cada questão. */
export default function Resultado() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const tentativaId = Number(id);
  const router = useRouter();
  const { cores } = useTema();
  const [aberta, setAberta] = useState<number | null>(null);
  const consulta = useConsulta<Tentativa>(Number.isFinite(tentativaId) ? `tentativa:${tentativaId}` : null, () => alunoApi.tentativa(tentativaId));

  return (
    <Tela atualizando={consulta.atualizando} aoAtualizar={consulta.recarregar} testID="tela-resultado">
      <Consulta estado={consulta}>
        {(t) => {
          const r = t.resultado;
          if (t.status !== 'CONCLUIDA' || !r)
            return (
              <Cartao>
                <Texto>Esta prova ainda está em andamento.</Texto>
                <Botao titulo="Voltar para a prova" aoTocar={() => router.replace({ pathname: '/prova/[id]', params: { id: String(t.provaUsuarioID) } })} />
              </Cartao>
            );
          return (
            <>
              <Cartao estilo={{ alignItems: 'center', backgroundColor: r.aprovado ? cores.roxoCartao : cores.superficie, borderColor: r.aprovado ? cores.roxoCartao : cores.borda }} testID="resultado-resumo">
                <Mascote tamanho={96} />
                <Texto variante="titulo" centro cor={r.aprovado ? '#fff' : undefined}>
                  {r.aprovado ? 'Excelente, Quack! Você foi aprovado!' : 'Quase lá! Revise e tente de novo.'}
                </Texto>
                <Texto variante="tituloGrande" cor={r.aprovado ? cores.destaque : cores.primaria} testID="resultado-nota">
                  {percentual(r.notaPercentual)}
                </Texto>
                {r.xpGanho > 0 && <Selo texto={`+${r.xpGanho} XP`} icone="star" tipo="ouro" />}
                {r.tempoEsgotado && <Selo texto="Finalizada pelo tempo" icone="timer-outline" tipo="perigo" />}
                <Texto variante="fraco" centro cor={r.aprovado ? '#efe7ff' : undefined}>
                  {t.titulo} · tentativa {t.numeroTentativa}
                </Texto>
              </Cartao>
              <Linha gap={10} estilo={{ flexWrap: 'nowrap' }}>
                <Numero rotulo="Acertos" valor={r.acertos} cor={cores.sucesso} />
                <Numero rotulo="Erros" valor={r.erros} cor={cores.perigo} />
                <Numero rotulo="Em branco" valor={r.emBranco} cor={cores.textoFraco} />
              </Linha>
              <Texto variante="subtitulo">Correção com explicações</Texto>
              {r.feedback.map((f) => {
                const aberto = aberta === f.questaoID;
                return (
                  <Cartao key={f.questaoID} estilo={{ gap: 6 }}>
                    <Pressable accessibilityRole="button" accessibilityState={{ expanded: aberto }} onPress={() => setAberta(aberto ? null : f.questaoID)} style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start', minHeight: 44 }}>
                      <Ionicons name={f.correta ? 'checkmark-circle' : 'close-circle'} size={24} color={f.correta ? cores.sucesso : cores.perigo} />
                      <View style={{ flex: 1, gap: 2 }}>
                        <Texto variante="pequeno">QUESTÃO {f.ordem}</Texto>
                        <Texto variante="rotulo">{f.enunciado}</Texto>
                      </View>
                      <Ionicons name={aberto ? 'chevron-up' : 'chevron-down'} size={20} color={cores.textoFraco} />
                    </Pressable>
                    {aberto && (
                      <View style={{ gap: 6, paddingLeft: 34 }}>
                        {!f.alternativaSelecionadaID && <Texto variante="fraco">Você deixou em branco.</Texto>}
                        <Texto>
                          <Texto variante="rotulo">Resposta correta: </Texto>
                          {f.textoAlternativaCorreta}
                        </Texto>
                        {!f.correta && !!f.explicacaoAlternativaSelecionada && <Texto variante="fraco">Sobre a sua resposta: {f.explicacaoAlternativaSelecionada}</Texto>}
                        {!!f.explicacaoAlternativaCorreta && <Texto variante="fraco">Por que está certa: {f.explicacaoAlternativaCorreta}</Texto>}
                        {!!f.explicacaoQuestao && <Texto variante="fraco">{f.explicacaoQuestao}</Texto>}
                      </View>
                    )}
                  </Cartao>
                );
              })}
              <Botao titulo="Tentar de novo" icone="refresh" aoTocar={() => router.replace({ pathname: '/simulado/[id]', params: { id: String(t.provaID) } })} />
              <Botao titulo="Voltar ao início" tipo="contorno" aoTocar={() => router.replace('/inicio')} />
            </>
          );
        }}
      </Consulta>
    </Tela>
  );
}

function Numero({ rotulo, valor, cor }: { rotulo: string; valor: number; cor: string }) {
  return (
    <Cartao estilo={{ flex: 1, alignItems: 'center', padding: 12, gap: 0 }}>
      <Texto variante="titulo" cor={cor}>
        {valor}
      </Texto>
      <Texto variante="pequeno">{rotulo}</Texto>
    </Cartao>
  );
}
