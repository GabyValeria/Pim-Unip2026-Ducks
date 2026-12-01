import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView } from 'react-native';
import { CartaoSimulado } from '../components/CartaoSimulado';
import { Aviso, Botao, Cartao, Chip, Consulta, EstadoVazio, Mascote, Tela, Texto } from '../components/ui';
import { alunoApi } from '../lib/endpoints';
import { textoDoErro } from '../lib/erros';
import type { Materia, SimuladoEstudante, Trilha } from '../lib/tipos';
import { escolherSimulado } from '../lib/simulados';
import { useConsulta } from '../lib/useConsulta';

interface DadosGerar {
  materias: Materia[];
  trilhas: Trilha[];
  simulados: SimuladoEstudante[];
}

/**
 * "Gerar prova" (atalho do Início), igual ao site: o aluno escolhe prova geral ou um tema (matéria)
 * e o app separa os simulados publicados daquele tema. "Começar" escolhe o melhor para agora:
 * a tentativa em andamento, depois um que ainda não fez, depois o de menor nota com tentativas sobrando.
 * A API não monta provas sob medida por aluno (pendência de backend registrada no LEIA-ME).
 */
export default function GerarProva() {
  const router = useRouter();
  const [tema, setTema] = useState<number | 'geral'>('geral');
  const [iniciando, setIniciando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const consulta = useConsulta<DadosGerar>('gerar-prova', async () => {
    const [materias, trilhas, simulados] = await Promise.all([alunoApi.materias(), alunoApi.trilhas(), alunoApi.simulados({ pageSize: 100 })]);
    return { materias, trilhas, simulados: simulados.items };
  });

  async function comecar(s: SimuladoEstudante) {
    setErro(null);
    setIniciando(true);
    try {
      const t = await alunoApi.iniciarTentativa(s.provaID);
      router.replace({ pathname: '/prova/[id]', params: { id: String(t.provaUsuarioID) } });
    } catch (e) {
      setErro(textoDoErro(e));
    } finally {
      setIniciando(false);
    }
  }

  return (
    <Tela atualizando={consulta.atualizando} aoAtualizar={consulta.recarregar} testID="tela-gerar-prova">
      <Cartao estilo={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Mascote tamanho={64} fundo="roxo" />
        <Texto estilo={{ flex: 1 }}>Escolha uma prova geral ou um tema. Correção automática, explicação de cada questão e XP ao final.</Texto>
      </Cartao>
      <Consulta estado={consulta}>
        {({ materias, trilhas, simulados }) => {
          const comSimulado = materias.filter((m) => simulados.some((s) => trilhas.some((t) => t.trilhaID === s.trilhaID && t.materiaID === m.materiaID)));
          const daMateria = (id: number) => {
            const ids = new Set(trilhas.filter((t) => t.materiaID === id).map((t) => t.trilhaID));
            return simulados.filter((s) => s.trilhaID != null && ids.has(s.trilhaID));
          };
          const lista = tema === 'geral' ? simulados.filter((s) => s.trilhaID == null) : daMateria(tema);
          const listaFinal = tema === 'geral' && !lista.length ? simulados : lista;
          const sugerido = escolherSimulado(listaFinal);
          return (
            <>
              <Texto variante="subtitulo">Tema</Texto>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                <Chip texto="Geral" ativo={tema === 'geral'} aoTocar={() => setTema('geral')} testID="tema-geral" />
                {comSimulado.map((m) => (
                  <Chip key={m.materiaID} texto={m.nomeMateria} ativo={tema === m.materiaID} aoTocar={() => setTema(m.materiaID)} testID={`tema-${m.materiaID}`} />
                ))}
              </ScrollView>
              <Aviso texto={erro} />
              {sugerido ? (
                <Botao titulo={sugerido.tentativaEmAndamentoID ? 'Continuar prova em andamento' : `Começar: ${sugerido.titulo}`} icone="play" aoTocar={() => comecar(sugerido)} carregando={iniciando} testID="comecar-prova" />
              ) : (
                <EstadoVazio icone="document-text-outline" texto="Não há provas disponíveis neste tema agora (ou as tentativas acabaram)." />
              )}
              {listaFinal.length > 0 && <Texto variante="subtitulo">Provas deste tema</Texto>}
              {listaFinal.map((s) => (
                <CartaoSimulado key={s.provaID} s={s} aoTocar={() => router.push({ pathname: '/simulado/[id]', params: { id: String(s.provaID) } })} />
              ))}
            </>
          );
        }}
      </Consulta>
    </Tela>
  );
}
