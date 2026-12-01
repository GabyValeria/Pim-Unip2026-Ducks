import Ionicons from '@expo/vector-icons/Ionicons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { BotaoDuckBot } from '../../components/Globais';
import { Aviso, BarraProgresso, Botao, Cartao, Consulta, Linha, Mascote, ModalConfirmar, Selo, Tela, Texto } from '../../components/ui';
import { alunoApi } from '../../lib/endpoints';
import { textoDoErro } from '../../lib/erros';
import { percentual, plural } from '../../lib/formatacao';
import { aulasConcluidasPendentes } from '../../lib/offline';
import { useTema } from '../../lib/tema';
import { carregarCurso, type DadosCurso } from '../../lib/curso';
import { useConsulta } from '../../lib/useConsulta';
import { fundoDaTrilha } from '../../lib/visual';

/** Tela 9 (Detalhe do curso): capa, descrição, módulos expansíveis, matricular/continuar/cancelar e progresso. */
export default function DetalheCurso() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const trilhaId = Number(id);
  const router = useRouter();
  const { cores } = useTema();
  // null = padrão (primeiro módulo aberto)
  const [abertosEscolhidos, setAbertos] = useState<number[] | null>(null);
  const [acao, setAcao] = useState<'matricular' | 'cancelar' | null>(null);
  const [confirmarCancelar, setConfirmarCancelar] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [pendentes, setPendentes] = useState<number[]>([]);

  const consulta = useConsulta<DadosCurso>(Number.isFinite(trilhaId) ? `curso:${trilhaId}` : null, () => carregarCurso(trilhaId));

  useEffect(() => {
    aulasConcluidasPendentes().then(setPendentes);
  }, [consulta.dados]);

  const primeiroModulo = consulta.dados?.trilha.modulos[0]?.moduloID;
  const abertos = abertosEscolhidos ?? (primeiroModulo ? [primeiroModulo] : []);

  async function matricular() {
    setErro(null);
    setAcao('matricular');
    try {
      await alunoApi.matricular(trilhaId);
      await consulta.recarregar();
    } catch (e) {
      setErro(textoDoErro(e));
    } finally {
      setAcao(null);
    }
  }

  async function cancelar() {
    setErro(null);
    setAcao('cancelar');
    try {
      await alunoApi.cancelarMatricula(trilhaId);
      setConfirmarCancelar(false);
      await consulta.recarregar();
    } catch (e) {
      setConfirmarCancelar(false);
      setErro(textoDoErro(e));
    } finally {
      setAcao(null);
    }
  }

  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen options={{ title: consulta.dados?.trilha.nomeTrilha ?? 'Curso' }} />
      <Tela atualizando={consulta.atualizando} aoAtualizar={consulta.recarregar} testID="tela-curso">
        <Consulta estado={consulta}>
          {({ trilha, matricula, progresso }) => {
            const concluidas = new Set([...(progresso?.modulos.flatMap((m) => m.aulas.filter((a) => a.concluida).map((a) => a.aulaID)) ?? []), ...pendentes]);
            const totalAulas = trilha.modulos.reduce((s, m) => s + m.aulas.length, 0);
            const pct = progresso?.percentual ?? matricula?.progressoPercentual ?? 0;
            return (
              <>
                <Mascote tamanho={180} fundo={fundoDaTrilha(trilha.trilhaID)} estilo={{ width: '100%', borderRadius: 26 }} />
                <Texto variante="tituloGrande">{trilha.nomeTrilha}</Texto>
                <Linha>
                  <Selo texto={plural(trilha.modulos.length, 'módulo', 'módulos')} icone="layers-outline" />
                  <Selo texto={plural(totalAulas, 'aula', 'aulas')} icone="play-circle-outline" />
                  {matricula && <Selo texto={matricula.status === 'CONCLUIDA' ? 'Concluído' : 'Matriculado'} icone="checkmark" tipo="sucesso" />}
                </Linha>
                <Texto>{trilha.descricao}</Texto>

                {matricula ? (
                  <Cartao>
                    <Linha estilo={{ justifyContent: 'space-between' }}>
                      <Texto variante="rotulo">Seu progresso</Texto>
                      <Texto variante="rotulo">{percentual(pct)}</Texto>
                    </Linha>
                    <BarraProgresso percentual={pct} />
                    {progresso && <Texto variante="fraco">{progresso.itensConcluidos} de {progresso.totalItens} itens concluídos (aulas e simulados)</Texto>}
                    <Botao titulo={matricula.status === 'CONCLUIDA' ? 'Revisar no mapa' : 'Continuar'} icone="map" aoTocar={() => router.push({ pathname: '/mapa/[id]', params: { id: String(trilhaId) } })} testID="curso-continuar" />
                    {matricula.status !== 'CONCLUIDA' && <Botao titulo="Cancelar matrícula" tipo="texto" compacto aoTocar={() => setConfirmarCancelar(true)} testID="curso-cancelar" />}
                  </Cartao>
                ) : (
                  <Botao titulo="Matricular-se" icone="add-circle" aoTocar={matricular} carregando={acao === 'matricular'} testID="curso-matricular" />
                )}
                <Aviso texto={erro} />

                <Texto variante="subtitulo">Conteúdo do curso</Texto>
                {trilha.modulos.map((m, i) => {
                  const aberto = abertos.includes(m.moduloID);
                  const pm = progresso?.modulos.find((x) => x.moduloID === m.moduloID);
                  return (
                    <Cartao key={m.moduloID} estilo={{ padding: 0, gap: 0 }}>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityState={{ expanded: aberto }}
                        accessibilityLabel={`Módulo ${i + 1}: ${m.titulo}`}
                        onPress={() => setAbertos(aberto ? abertos.filter((x) => x !== m.moduloID) : [...abertos, m.moduloID])}
                        style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16, minHeight: 56 }}
                        testID={`modulo-${m.moduloID}`}
                      >
                        <View style={{ flex: 1, gap: 2 }}>
                          <Texto variante="pequeno">MÓDULO {i + 1}</Texto>
                          <Texto variante="rotulo">{m.titulo}</Texto>
                          {pm && <Texto variante="fraco">{percentual(pm.percentual)} concluído</Texto>}
                        </View>
                        <Ionicons name={aberto ? 'chevron-up' : 'chevron-down'} size={22} color={cores.textoFraco} />
                      </Pressable>
                      {aberto && (
                        <View style={{ paddingHorizontal: 16, paddingBottom: 12, gap: 4 }}>
                          {!!m.descricao && <Texto variante="fraco">{m.descricao}</Texto>}
                          {m.aulas.length === 0 && <Texto variante="fraco">Este módulo ainda não tem aulas publicadas.</Texto>}
                          {m.aulas.map((a) => {
                            const feita = concluidas.has(a.aulaID);
                            return (
                              <Pressable
                                key={a.aulaID}
                                accessibilityRole="button"
                                accessibilityLabel={`Aula ${a.titulo}${feita ? ', concluída' : ''}`}
                                onPress={() => router.push({ pathname: '/aula/[id]', params: { id: String(a.aulaID), trilhaId: String(trilhaId) } })}
                                style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, borderTopWidth: 1, borderTopColor: cores.borda }}
                                testID={`aula-${a.aulaID}`}
                              >
                                <Ionicons name={feita ? 'checkmark-circle' : 'play-circle-outline'} size={22} color={feita ? '#d4a600' : cores.primaria} />
                                <Texto estilo={{ flex: 1 }}>{a.titulo}</Texto>
                              </Pressable>
                            );
                          })}
                          {pm?.simulados.map((s) => (
                            <Pressable
                              key={s.provaID}
                              accessibilityRole="button"
                              accessibilityLabel={`Simulado ${s.titulo}${s.aprovado ? ', aprovado' : ''}`}
                              onPress={() => router.push({ pathname: '/simulado/[id]', params: { id: String(s.provaID) } })}
                              style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 48, borderTopWidth: 1, borderTopColor: cores.borda }}
                            >
                              <Ionicons name={s.aprovado ? 'ribbon' : 'document-text-outline'} size={22} color={s.aprovado ? '#d4a600' : cores.primaria} />
                              <Texto estilo={{ flex: 1 }}>{s.titulo}</Texto>
                            </Pressable>
                          ))}
                        </View>
                      )}
                    </Cartao>
                  );
                })}
                {!!progresso?.simuladosDaTrilha.length && (
                  <>
                    <Texto variante="subtitulo">Simulados do curso</Texto>
                    {progresso.simuladosDaTrilha.map((s) => (
                      <Cartao key={s.provaID} aoTocar={() => router.push({ pathname: '/simulado/[id]', params: { id: String(s.provaID) } })} rotulo={`Simulado ${s.titulo}`} estilo={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                        <Ionicons name={s.aprovado ? 'ribbon' : 'document-text-outline'} size={24} color={s.aprovado ? '#d4a600' : cores.primaria} />
                        <View style={{ flex: 1 }}>
                          <Texto variante="rotulo">{s.titulo}</Texto>
                          <Texto variante="fraco">{s.melhorNota != null ? `Melhor nota ${percentual(s.melhorNota)}` : 'Ainda não feito'}</Texto>
                        </View>
                      </Cartao>
                    ))}
                  </>
                )}
                {!matricula && <Texto variante="fraco">Matricule-se para registrar seu progresso e ganhar XP ao concluir as aulas.</Texto>}
              </>
            );
          }}
        </Consulta>
      </Tela>
      <BotaoDuckBot />
      <ModalConfirmar
        visivel={confirmarCancelar}
        titulo="Cancelar matrícula?"
        texto="Você sai do curso. Pode se matricular de novo quando quiser."
        confirmar="Cancelar matrícula"
        cancelar="Continuar matriculado"
        perigo
        carregando={acao === 'cancelar'}
        aoConfirmar={cancelar}
        aoCancelar={() => setConfirmarCancelar(false)}
      />
    </View>
  );
}
