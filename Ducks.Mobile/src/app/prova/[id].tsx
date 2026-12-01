import Ionicons from '@expo/vector-icons/Ionicons';
import { Redirect, Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useConquistas } from '../../components/Conquistas';
import { ConfirmarSaida } from '../../components/ConfirmarSaida';
import { Aviso, BarraProgresso, Botao, Consulta, Linha, ModalConfirmar, Tela, Texto } from '../../components/ui';
import { alunoApi } from '../../lib/endpoints';
import { ApiError, textoDoErro } from '../../lib/erros';
import { duracao } from '../../lib/formatacao';
import { enfileirarRespostas, respostasPendentes } from '../../lib/offline';
import { useResumo } from '../../lib/resumo';
import { fontes, raio, useTema } from '../../lib/tema';
import type { Tentativa } from '../../lib/tipos';
import { useConsulta } from '../../lib/useConsulta';

const LETRAS = 'ABCDEFGH';
const ESPERA_SALVAR_MS = 700;

/**
 * Tela 12 (Atividade / quiz): uma questão por vez, barra de progresso, alternativas e cronômetro.
 * - Respostas: PUT .../respostas com debounce; sem conexão vão para a fila offline.
 * - Cronômetro: usa o tempoRestanteSegundos do servidor (não o relógio do celular) e finaliza sozinho ao zerar.
 * - Finalizar: envia o que faltar e POST .../finalizar (correção automática), depois abre o resultado.
 */
export default function Prova() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const tentativaId = Number(id);
  const consulta = useConsulta<Tentativa>(Number.isFinite(tentativaId) ? `tentativa:${tentativaId}` : null, () => alunoApi.tentativa(tentativaId), { recarregarAoFocar: false });

  if (consulta.dados?.status === 'CONCLUIDA') return <Redirect href={{ pathname: '/resultado/[id]', params: { id: String(tentativaId) } }} />;

  return (
    <Tela semRolagem testID="tela-prova">
      <Stack.Screen options={{ title: consulta.dados?.titulo ?? 'Atividade' }} />
      <View style={{ flex: 1, padding: consulta.dados ? 0 : 16 }}>
        <Consulta estado={consulta}>{(t) => <Questionario tentativa={t} />}</Consulta>
      </View>
    </Tela>
  );
}

function Questionario({ tentativa }: { tentativa: Tentativa }) {
  const router = useRouter();
  const { cores } = useTema();
  const { verificar } = useConquistas();
  const { recarregar: recarregarResumo } = useResumo();
  const id = tentativa.provaUsuarioID;

  const [respostas, setRespostas] = useState<Record<string, number>>(() => {
    const r: Record<string, number> = {};
    tentativa.questoes.forEach((q) => {
      if (q.alternativaSelecionadaID) r[q.questaoID] = q.alternativaSelecionadaID;
    });
    return r;
  });
  const [indice, setIndice] = useState(() => Math.max(0, tentativa.questoes.findIndex((q) => !q.alternativaSelecionadaID)));
  const [restante, setRestante] = useState<number | null>(tentativa.tempoRestanteSegundos ?? null);
  const [salvando, setSalvando] = useState<'salvo' | 'salvando' | 'offline' | null>(null);
  const [confirmar, setConfirmar] = useState(false);
  const [finalizando, setFinalizando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [encerrada, setEncerrada] = useState(false);
  /** Finalizada: libera a saída (o modal de sair não pode bloquear a ida ao resultado). */
  const [concluida, setConcluida] = useState(false);

  const sujas = useRef<Set<string>>(new Set());
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** Momento (relógio do aparelho) em que o tempo do servidor acaba; definido ao montar e a cada resposta salva. */
  const prazo = useRef<number | null>(null);
  const respostasRef = useRef(respostas);
  useEffect(() => {
    respostasRef.current = respostas;
  }, [respostas]);
  const finalizou = useRef(false);

  // Respostas que ficaram na fila offline (app fechado sem internet) voltam para a tela.
  useEffect(() => {
    respostasPendentes(id).then((p) => {
      if (Object.keys(p).length) setRespostas((r) => ({ ...r, ...p }));
    });
  }, [id]);

  const ajustarTempo = useCallback((segundos: number | null | undefined) => {
    if (segundos == null) return;
    prazo.current = Date.now() + segundos * 1000;
    setRestante(segundos);
  }, []);

  const salvarAgora = useCallback(async () => {
    if (!sujas.current.size) return;
    const ids = [...sujas.current];
    sujas.current.clear();
    const lote = ids.map((q) => ({ questaoID: Number(q), alternativaID: respostasRef.current[q] }));
    setSalvando('salvando');
    try {
      const r = await alunoApi.responder(id, lote);
      ajustarTempo(r.tempoRestanteSegundos);
      setSalvando('salvo');
    } catch (e) {
      if (e instanceof ApiError && (e.semConexao || e.erroServidor)) {
        await enfileirarRespostas(id, Object.fromEntries(lote.map((l) => [String(l.questaoID), l.alternativaID])));
        setSalvando('offline');
      } else if (e instanceof ApiError && e.status === 409) {
        // Tempo esgotado ou tentativa já finalizada no servidor.
        setEncerrada(true);
      } else {
        ids.forEach((q) => sujas.current.add(q));
        setErro(textoDoErro(e));
        setSalvando(null);
      }
    }
  }, [id, ajustarTempo]);

  function escolher(questaoId: number, alternativaId: number) {
    setErro(null);
    setRespostas((r) => ({ ...r, [questaoId]: alternativaId }));
    sujas.current.add(String(questaoId));
    if (temporizador.current) clearTimeout(temporizador.current);
    temporizador.current = setTimeout(() => void salvarAgora(), ESPERA_SALVAR_MS);
  }

  useEffect(
    () => () => {
      if (temporizador.current) clearTimeout(temporizador.current);
      void salvarAgora();
    },
    [salvarAgora]
  );

  const finalizar = useCallback(async () => {
    if (finalizou.current) return;
    finalizou.current = true;
    setConfirmar(false);
    setErro(null);
    setFinalizando(true);
    try {
      if (temporizador.current) clearTimeout(temporizador.current);
      // Garante que todas as respostas da tela estão no servidor antes de corrigir.
      const todas = Object.entries(respostasRef.current).map(([questaoID, alternativaID]) => ({ questaoID: Number(questaoID), alternativaID }));
      if (todas.length) {
        try {
          await alunoApi.responder(id, todas);
        } catch (e) {
          if (!(e instanceof ApiError && e.status === 409)) throw e;
        }
      }
      sujas.current.clear();
      try {
        await alunoApi.finalizar(id);
      } catch (e) {
        if (!(e instanceof ApiError && e.status === 409)) throw e; // 409 = já finalizada (ex.: tempo)
      }
      void recarregarResumo();
      void verificar();
      setConcluida(true);
    } catch (e) {
      finalizou.current = false;
      setErro(e instanceof ApiError && e.semConexao ? 'Sem conexão. Suas respostas estão salvas no aparelho; conecte-se para finalizar.' : textoDoErro(e));
    } finally {
      setFinalizando(false);
    }
  }, [id, recarregarResumo, verificar]);

  useEffect(() => {
    if (concluida) router.replace({ pathname: '/resultado/[id]', params: { id: String(id) } });
  }, [concluida, id, router]);

  // Cronômetro baseado no servidor.
  useEffect(() => {
    const inicial = tentativa.tempoRestanteSegundos;
    if (inicial == null) return;
    if (prazo.current == null) prazo.current = Date.now() + inicial * 1000;
    const t = setInterval(() => {
      if (prazo.current == null) return;
      const s = Math.max(0, Math.round((prazo.current - Date.now()) / 1000));
      setRestante(s);
      if (s <= 0) {
        clearInterval(t);
        void finalizar();
      }
    }, 1000);
    return () => clearInterval(t);
  }, [finalizar, tentativa.tempoRestanteSegundos]);

  useEffect(() => {
    if (!encerrada) return;
    const t = setTimeout(() => void finalizar(), 0);
    return () => clearTimeout(t);
  }, [encerrada, finalizar]);

  const questoes = tentativa.questoes;
  const q = questoes[indice];
  const respondidas = questoes.filter((x) => respostas[x.questaoID]).length;
  const emBranco = questoes.length - respondidas;
  const ultima = indice === questoes.length - 1;
  const pouco = restante != null && restante <= 60;

  if (!q) return <Texto>Esta prova não tem questões.</Texto>;

  return (
    <View style={{ flex: 1 }}>
      <ConfirmarSaida ativo={!finalizando && !concluida} />
      <View style={{ padding: 16, gap: 8, backgroundColor: cores.superficie, borderBottomWidth: 1, borderBottomColor: cores.borda }}>
        <Linha estilo={{ justifyContent: 'space-between' }}>
          <Texto variante="pequeno" cor={cores.primaria}>
            QUESTÃO {indice + 1} DE {questoes.length}
          </Texto>
          {restante != null && (
            <View accessibilityLabel={`Tempo restante ${duracao(restante)}`} accessibilityLiveRegion={pouco ? 'polite' : 'none'} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: pouco ? cores.perigoFundo : cores.superficieAlt, borderRadius: raio.total, paddingHorizontal: 10, paddingVertical: 4 }} testID="cronometro">
              <Ionicons name="timer-outline" size={16} color={pouco ? cores.perigo : cores.titulo} />
              <Text style={{ fontFamily: fontes.textoForte, color: pouco ? cores.perigo : cores.titulo }}>{duracao(restante)}</Text>
            </View>
          )}
        </Linha>
        <BarraProgresso percentual={(respondidas / questoes.length) * 100} cor={cores.primaria} rotulo={`${respondidas} de ${questoes.length} respondidas`} />
        <Texto variante="pequeno">
          {respondidas} de {questoes.length} respondidas
          {salvando === 'salvando' ? ' · salvando…' : salvando === 'salvo' ? ' · salvo' : salvando === 'offline' ? ' · salvo no aparelho (sem conexão)' : ''}
        </Texto>
      </View>

      <ScrollView contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 32 }}>
        <Texto variante="subtitulo" testID="enunciado">
          {q.enunciado}
        </Texto>
        <View accessibilityRole="radiogroup" style={{ gap: 10 }}>
          {q.alternativas.map((a, i) => {
            const marcada = respostas[q.questaoID] === a.alternativaID;
            return (
              <Pressable
                key={a.alternativaID}
                accessibilityRole="radio"
                accessibilityState={{ checked: marcada }}
                accessibilityLabel={`Alternativa ${LETRAS[i]}: ${a.texto}`}
                onPress={() => escolher(q.questaoID, a.alternativaID)}
                testID={`alternativa-${i}`}
                style={({ pressed }) => ({
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 12,
                  minHeight: 56,
                  padding: 12,
                  borderRadius: raio.m,
                  borderWidth: 2,
                  borderColor: marcada ? cores.primaria : cores.borda,
                  backgroundColor: marcada ? cores.infoFundo : cores.superficie,
                  opacity: pressed ? 0.85 : 1,
                })}
              >
                <View style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: marcada ? cores.primaria : cores.superficieAlt }}>
                  <Text style={{ fontFamily: fontes.textoForte, color: marcada ? cores.sobrePrimaria : cores.titulo }}>{LETRAS[i]}</Text>
                </View>
                <Text style={{ flex: 1, fontFamily: fontes.texto, fontSize: 16, lineHeight: 22, color: cores.titulo }}>{a.texto}</Text>
              </Pressable>
            );
          })}
        </View>
        <Aviso texto={erro} testID="prova-erro" />
        <Linha gap={10} estilo={{ flexWrap: 'nowrap' }}>
          <Botao titulo="Voltar" tipo="contorno" icone="arrow-back" aoTocar={() => setIndice((i) => Math.max(0, i - 1))} desativado={indice === 0} estilo={{ flex: 1 }} testID="questao-anterior" />
          {ultima ? (
            <Botao titulo="Finalizar" icone="flag" aoTocar={() => (emBranco ? setConfirmar(true) : void finalizar())} carregando={finalizando} estilo={{ flex: 1 }} testID="finalizar-prova" />
          ) : (
            <Botao titulo="Próxima" icone="arrow-forward" tipo="primario" aoTocar={() => setIndice((i) => Math.min(questoes.length - 1, i + 1))} estilo={{ flex: 1 }} testID="proxima-questao" />
          )}
        </Linha>
        {!ultima && <Botao titulo="Finalizar agora" tipo="texto" compacto aoTocar={() => (emBranco ? setConfirmar(true) : void finalizar())} />}
        {/* Mapa das questões para pular direto */}
        <Linha gap={8}>
          {questoes.map((x, i) => (
            <Pressable
              key={x.questaoID}
              accessibilityRole="button"
              accessibilityLabel={`Ir para a questão ${i + 1}${respostas[x.questaoID] ? ', respondida' : ''}`}
              onPress={() => setIndice(i)}
              style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: i === indice ? cores.primaria : cores.borda, backgroundColor: respostas[x.questaoID] ? cores.destaque : cores.superficie }}
            >
              <Text style={{ fontFamily: fontes.textoForte, color: respostas[x.questaoID] ? '#1c1c1c' : cores.titulo }}>{i + 1}</Text>
            </Pressable>
          ))}
        </Linha>
      </ScrollView>
      <ModalConfirmar
        visivel={confirmar}
        titulo="Finalizar a prova?"
        texto={`Você deixou ${emBranco} ${emBranco === 1 ? 'questão' : 'questões'} em branco. Elas contam como erro.`}
        confirmar="Finalizar mesmo assim"
        cancelar="Voltar para a prova"
        aoConfirmar={() => void finalizar()}
        aoCancelar={() => setConfirmar(false)}
      />
    </View>
  );
}
