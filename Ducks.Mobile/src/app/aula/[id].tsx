import Ionicons from '@expo/vector-icons/Ionicons';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useConquistas } from '../../components/Conquistas';
import { ConfirmarSaida } from '../../components/ConfirmarSaida';
import { BotaoDuckBot } from '../../components/Globais';
import { Markdown } from '../../components/Markdown';
import { MidiaAula } from '../../components/MidiaAula';
import { Aviso, Botao, Cartao, Consulta, Linha, Selo, Tela, Texto } from '../../components/ui';
import { carregarCurso } from '../../lib/curso';
import { alunoApi } from '../../lib/endpoints';
import { ApiError, textoDoErro } from '../../lib/erros';
import { aulasConcluidasPendentes, enfileirarConclusaoAula } from '../../lib/offline';
import { useResumo } from '../../lib/resumo';
import { useTema } from '../../lib/tema';
import type { Aula, ConclusaoAula } from '../../lib/tipos';
import { useConsulta } from '../../lib/useConsulta';

interface DadosAula {
  aula: Aula;
  concluida: boolean;
  matriculado: boolean;
  trilhaId: number | null;
  proxima: { aulaID: number; titulo: string } | null;
  indice: number;
  total: number;
}

/**
 * Tela 11 (Conteúdo da aula): texto (markdown) e/ou link/vídeo, "Concluir aula" (com fila offline)
 * e "Perguntar ao Duck Bot" com o contexto da aula (lessonId/moduleId).
 */
export default function ConteudoAula() {
  const { id, trilhaId: trilhaParam } = useLocalSearchParams<{ id: string; trilhaId?: string }>();
  const aulaId = Number(id);
  const router = useRouter();
  const { cores } = useTema();
  const { verificar } = useConquistas();
  const { recarregar: recarregarResumo } = useResumo();
  const [concluindo, setConcluindo] = useState(false);
  const [resultado, setResultado] = useState<ConclusaoAula | null>(null);
  const [naFila, setNaFila] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [precisaMatricula, setPrecisaMatricula] = useState(false);

  const consulta = useConsulta<DadosAula>(Number.isFinite(aulaId) ? `aula:${aulaId}:${trilhaParam ?? ''}` : null, async () => {
    const aula = await alunoApi.aula(aulaId);
    // Aberta sem a trilha (ex.: recomendação do Início): descobre a trilha pelo módulo da aula.
    const trilhaId = trilhaParam ? Number(trilhaParam) : await alunoApi.modulo(aula.moduloID).then((m) => m.trilhaID, () => null);
    let concluida = false;
    let matriculado = false;
    let proxima: DadosAula['proxima'] = null;
    let indice = 0;
    let total = 0;
    if (trilhaId) {
      const curso = await carregarCurso(trilhaId);
      matriculado = !!curso.matricula;
      const todas = curso.trilha.modulos.flatMap((m) => m.aulas);
      total = todas.length;
      indice = Math.max(0, todas.findIndex((a) => a.aulaID === aulaId));
      const seguinte = todas[indice + 1];
      proxima = seguinte ? { aulaID: seguinte.aulaID, titulo: seguinte.titulo } : null;
      concluida = !!curso.progresso?.modulos.some((m) => m.aulas.some((a) => a.aulaID === aulaId && a.concluida));
    }
    return { aula, concluida, matriculado, trilhaId, proxima, indice, total };
  });

  useEffect(() => {
    aulasConcluidasPendentes().then((p) => setNaFila(p.includes(aulaId)));
  }, [aulaId]);

  const jaConcluida = !!consulta.dados?.concluida || !!resultado || naFila;

  async function concluir() {
    setErro(null);
    setPrecisaMatricula(false);
    setConcluindo(true);
    try {
      const r = await alunoApi.concluirAula(aulaId);
      setResultado(r);
      void recarregarResumo();
      void verificar();
    } catch (e) {
      if (e instanceof ApiError && e.semConexao) {
        await enfileirarConclusaoAula(aulaId);
        setNaFila(true);
      } else if (e instanceof ApiError && e.status === 409) {
        // "Já concluída" conta como sucesso.
        setResultado({ aulaID: aulaId, jaConcluida: true, xpGanho: 0, progressoModulo: 0, progressoTrilha: 0, trilhaConcluida: false, xpConclusaoTrilha: 0 });
      } else if (e instanceof ApiError && e.status === 400 && /matricul/i.test(e.message)) {
        setPrecisaMatricula(true);
        setErro(e.message);
      } else setErro(textoDoErro(e));
    } finally {
      setConcluindo(false);
    }
  }

  async function matricularEConcluir() {
    const trilhaId = consulta.dados?.trilhaId ?? (trilhaParam ? Number(trilhaParam) : null);
    if (!trilhaId) return;
    setConcluindo(true);
    try {
      await alunoApi.matricular(trilhaId);
      setConcluindo(false);
      await concluir();
    } catch (e) {
      setErro(textoDoErro(e));
      setConcluindo(false);
    }
  }

  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen options={{ title: consulta.dados?.aula.titulo ?? 'Aula' }} />
      <ConfirmarSaida ativo={!!consulta.dados && !jaConcluida} />
      <Tela atualizando={consulta.atualizando} aoAtualizar={consulta.recarregar} testID="tela-aula">
        <Consulta estado={consulta}>
          {(d) => (
            <>
              {d.total > 0 && (
                <Texto variante="pequeno" cor={cores.primaria}>
                  AULA {d.indice + 1} DE {d.total}
                </Texto>
              )}
              <Texto variante="tituloGrande">{d.aula.titulo}</Texto>
              {jaConcluida && <Selo texto={naFila && !resultado ? 'Concluída (aguardando conexão)' : 'Concluída'} icone="checkmark-circle" tipo="sucesso" />}
              {!!d.aula.urlConteudo && <MidiaAula url={d.aula.urlConteudo} />}
              {d.aula.conteudo ? (
                <Cartao>
                  <Markdown texto={d.aula.conteudo} />
                </Cartao>
              ) : (
                !d.aula.urlConteudo && <Texto variante="fraco">Esta aula ainda não tem texto. Use o Duck Bot para tirar dúvidas sobre o tema.</Texto>
              )}

              {resultado && (
                <Cartao estilo={{ backgroundColor: cores.sucessoFundo, borderColor: cores.sucessoFundo }} testID="aula-concluida">
                  <Linha>
                    <Ionicons name="trophy" size={22} color={cores.sucesso} />
                    <Texto variante="subtitulo">{resultado.jaConcluida ? 'Você já tinha concluído esta aula.' : 'Aula concluída!'}</Texto>
                  </Linha>
                  {resultado.xpGanho > 0 && <Texto variante="rotulo">+{resultado.xpGanho} XP</Texto>}
                  {resultado.trilhaConcluida && <Texto variante="rotulo">Curso concluído! +{resultado.xpConclusaoTrilha} XP de bônus</Texto>}
                </Cartao>
              )}
              {naFila && !resultado && <Aviso tipo="alerta" texto="Sem conexão: a conclusão foi guardada e será enviada assim que a internet voltar." testID="aula-na-fila" />}
              <Aviso texto={erro} />
              {precisaMatricula && <Botao titulo="Matricular-se e concluir" tipo="primario" aoTocar={matricularEConcluir} carregando={concluindo} />}

              {!jaConcluida && !precisaMatricula && <Botao titulo="Concluir aula" icone="checkmark-circle" aoTocar={concluir} carregando={concluindo} testID="concluir-aula" />}
              {jaConcluida && d.proxima && (
                <Botao
                  titulo={`Próxima: ${d.proxima.titulo}`}
                  icone="arrow-forward"
                  aoTocar={() => router.replace({ pathname: '/aula/[id]', params: { id: String(d.proxima?.aulaID), trilhaId: String(d.trilhaId) } })}
                  testID="proxima-aula"
                />
              )}
              {jaConcluida && !d.proxima && d.trilhaId && <Botao titulo="Voltar ao mapa" tipo="contorno" icone="map" aoTocar={() => router.back()} />}
              <Botao
                titulo="Perguntar ao Duck Bot"
                tipo="contorno"
                icone="chatbubbles"
                aoTocar={() => router.push({ pathname: '/duckbot', params: { aulaId: String(d.aula.aulaID), moduloId: String(d.aula.moduloID), titulo: d.aula.titulo } })}
                testID="perguntar-duckbot"
              />
            </>
          )}
        </Consulta>
      </Tela>
      {consulta.dados && <BotaoDuckBot aulaId={consulta.dados.aula.aulaID} moduloId={consulta.dados.aula.moduloID} titulo={consulta.dados.aula.titulo} />}
    </View>
  );
}
