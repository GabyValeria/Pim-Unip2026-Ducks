import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import { BotaoDuckBot } from '../../components/Globais';
import { BarraProgresso, Botao, Cartao, Chip, Consulta, EstadoVazio, Linha, Mascote, Segmentos, Selo, Tela, Texto } from '../../components/ui';
import { alunoApi } from '../../lib/endpoints';
import { normalizar, percentual } from '../../lib/formatacao';
import { lerPerfilLocal } from '../../lib/perfilLocal';
import { fontes, raio, useTema } from '../../lib/tema';
import type { Materia, Matricula, Trilha } from '../../lib/tipos';
import { useConsulta } from '../../lib/useConsulta';
import { fundoDaTrilha } from '../../lib/visual';

interface DadosCursos {
  trilhas: Trilha[];
  materias: Materia[];
  matriculas: Matricula[];
}


/** Tela 8 (Cursos): busca, filtro por matéria, "Explorar" e "Meus cursos" (matrículas) com progresso. */
export default function Cursos() {
  const router = useRouter();
  const { cores } = useTema();
  const [aba, setAba] = useState<'explorar' | 'meus'>('explorar');
  const [busca, setBusca] = useState('');
  const [materia, setMateria] = useState<number | null>(null);
  const [interesses, setInteresses] = useState<number[]>([]);

  useEffect(() => {
    lerPerfilLocal().then((p) => setInteresses(p.interesses));
  }, []);

  const consulta = useConsulta<DadosCursos>('cursos', async () => {
    const [trilhas, materias, matriculas] = await Promise.all([alunoApi.trilhas(), alunoApi.materias(), alunoApi.matriculas({ pageSize: 100 })]);
    return { trilhas, materias, matriculas: matriculas.items };
  });

  const materiasOrdenadas = useMemo(() => {
    const lista = (consulta.dados?.materias ?? []).filter((m) => m.totalTrilhas > 0);
    // Interesses escolhidos no cadastro aparecem primeiro.
    return [...lista].sort((a, b) => Number(interesses.includes(b.materiaID)) - Number(interesses.includes(a.materiaID)));
  }, [consulta.dados, interesses]);

  const termo = normalizar(busca);

  return (
    <View style={{ flex: 1 }}>
      <Tela atualizando={consulta.atualizando} aoAtualizar={consulta.recarregar} testID="tela-cursos">
        <Segmentos
          opcoes={[
            { valor: 'explorar', rotulo: 'Explorar' },
            { valor: 'meus', rotulo: 'Meus cursos' },
          ]}
          valor={aba}
          aoMudar={setAba}
        />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: cores.superficie, borderWidth: 1.5, borderColor: cores.borda, borderRadius: raio.total, paddingHorizontal: 14, minHeight: 48 }}>
          <Ionicons name="search" size={18} color={cores.textoFraco} />
          <TextInput
            testID="busca-cursos"
            accessibilityLabel="Buscar curso"
            placeholder="O que você quer aprender?"
            placeholderTextColor={cores.textoFraco}
            value={busca}
            onChangeText={setBusca}
            style={{ flex: 1, fontFamily: fontes.texto, fontSize: 15, color: cores.titulo, paddingVertical: 10 }}
            returnKeyType="search"
          />
        </View>
        {aba === 'explorar' && materiasOrdenadas.length > 0 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            <Chip texto="Todas" ativo={materia === null} aoTocar={() => setMateria(null)} />
            {materiasOrdenadas.map((m) => (
              <Chip key={m.materiaID} texto={m.nomeMateria} ativo={materia === m.materiaID} aoTocar={() => setMateria(materia === m.materiaID ? null : m.materiaID)} />
            ))}
          </ScrollView>
        )}
        <Consulta estado={consulta}>
          {({ trilhas, materias, matriculas }) => {
            const porTrilha = new Map(matriculas.filter((m) => m.status !== 'CANCELADA').map((m) => [m.trilhaID, m]));
            const nomeMateria = (id: number) => materias.find((m) => m.materiaID === id)?.nomeMateria ?? '';
            if (aba === 'meus') {
              const meus = matriculas.filter((m) => m.status !== 'CANCELADA' && (!termo || normalizar(m.nomeTrilha).includes(termo)));
              if (!meus.length)
                return <EstadoVazio icone="school-outline" texto={termo ? 'Nenhum dos seus cursos tem esse nome.' : 'Você ainda não se matriculou em nenhum curso.'} acao={!termo ? <Botao titulo="Explorar cursos" compacto aoTocar={() => setAba('explorar')} /> : undefined} />;
              return meus.map((m) => (
                <Cartao key={m.usuarioTrilhaID} aoTocar={() => router.push({ pathname: '/curso/[id]', params: { id: String(m.trilhaID) } })} rotulo={`${m.nomeTrilha}, ${percentual(m.progressoPercentual)} concluído`} testID={`meu-curso-${m.trilhaID}`}>
                  <Linha>
                    <Selo texto={m.status === 'CONCLUIDA' ? 'CONCLUÍDO' : 'EM ANDAMENTO'} tipo={m.status === 'CONCLUIDA' ? 'sucesso' : 'ouro'} />
                  </Linha>
                  <Texto variante="subtitulo">{m.nomeTrilha}</Texto>
                  <Linha estilo={{ justifyContent: 'space-between' }}>
                    <Texto variante="fraco">Progresso</Texto>
                    <Texto variante="rotulo">{percentual(m.progressoPercentual)}</Texto>
                  </Linha>
                  <BarraProgresso percentual={m.progressoPercentual} />
                  <Botao titulo={m.status === 'CONCLUIDA' ? 'Revisar' : 'Continuar'} compacto aoTocar={() => router.push({ pathname: '/mapa/[id]', params: { id: String(m.trilhaID) } })} />
                </Cartao>
              ));
            }
            const lista = trilhas.filter((t) => (materia === null || t.materiaID === materia) && (!termo || normalizar(`${t.nomeTrilha} ${t.descricao}`).includes(termo)));
            if (!lista.length) return <EstadoVazio icone="search-outline" texto={termo || materia ? 'Nenhum curso encontrado com esses filtros.' : 'Ainda não há cursos publicados.'} />;
            return lista.map((t) => {
              const mat = porTrilha.get(t.trilhaID);
              return (
                <Cartao key={t.trilhaID} aoTocar={() => router.push({ pathname: '/curso/[id]', params: { id: String(t.trilhaID) } })} rotulo={`Curso ${t.nomeTrilha}`} estilo={{ padding: 0, overflow: 'hidden' }} testID={`curso-${t.trilhaID}`}>
                  <View style={{ height: 110, backgroundColor: cores.superficieAlt, alignItems: 'center', justifyContent: 'center' }}>
                    <Mascote tamanho={110} fundo={fundoDaTrilha(t.trilhaID)} estilo={{ borderRadius: 0, width: '100%' }} />
                  </View>
                  <View style={{ padding: 16, gap: 6 }}>
                    <Linha>
                      {!!nomeMateria(t.materiaID) && <Selo texto={nomeMateria(t.materiaID)} tipo="roxo" />}
                      {mat && <Selo texto={mat.status === 'CONCLUIDA' ? 'Concluído' : 'Matriculado'} icone="checkmark" tipo="sucesso" />}
                    </Linha>
                    <Texto variante="subtitulo">{t.nomeTrilha}</Texto>
                    <Texto variante="fraco" linhas={2}>
                      {t.descricao}
                    </Texto>
                    {mat && <BarraProgresso percentual={mat.progressoPercentual} rotulo={`Progresso em ${t.nomeTrilha}`} />}
                  </View>
                </Cartao>
              );
            });
          }}
        </Consulta>
      </Tela>
      <BotaoDuckBot />
    </View>
  );
}
