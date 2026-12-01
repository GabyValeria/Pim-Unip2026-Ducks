import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter, type Href } from 'expo-router';
import { useEffect } from 'react';
import { View } from 'react-native';
import { useConquistas } from '../../components/Conquistas';
import { BotaoDuckBot } from '../../components/Globais';
import { BarraProgresso, Botao, Cartao, Consulta, Esqueleto, EstadoVazio, Linha, Mascote, Selo, Tela, Texto, type NomeIcone } from '../../components/ui';
import { alunoApi, contaApi } from '../../lib/endpoints';
import { data, numero, percentual } from '../../lib/formatacao';
import { useResumo } from '../../lib/resumo';
import { useSessao } from '../../lib/sessao';
import { raio, useTema } from '../../lib/tema';
import type { ConquistaAluno, DashboardEstudante, Recomendacao } from '../../lib/tipos';
import { useConsulta } from '../../lib/useConsulta';

interface DadosInicio {
  dashboard: DashboardEstudante;
  conquistas: ConquistaAluno[];
}

/** Destino de cada recomendação do dashboard. */
export function destinoRecomendacao(r: Recomendacao): Href {
  const tipo = r.tipo.toUpperCase();
  if (tipo === 'TRILHA') return { pathname: '/curso/[id]', params: { id: String(r.referenciaID) } };
  if (tipo === 'SIMULADO') return { pathname: '/simulado/[id]', params: { id: String(r.referenciaID) } };
  if (tipo === 'AULA') return { pathname: '/aula/[id]', params: { id: String(r.referenciaID) } };
  return '/desafios';
}

const ICONE_RECOMENDACAO: Record<string, NomeIcone> = { TRILHA: 'book-outline', DESAFIO: 'flag-outline', SIMULADO: 'document-text-outline', AULA: 'play-circle-outline' };

/** Tela 7 (Início / Dashboard) com GET /api/educacional/dashboard. */
export default function Inicio() {
  const router = useRouter();
  const { cores } = useTema();
  const { usuario } = useSessao();
  const { definirXp } = useResumo();
  const { verificar } = useConquistas();

  const consulta = useConsulta<DadosInicio>('inicio', async () => {
    const [dashboard, conquistas] = await Promise.all([alunoApi.dashboard(), contaApi.conquistas()]);
    return { dashboard, conquistas };
  });

  useEffect(() => {
    if (consulta.dados) definirXp(consulta.dados.dashboard.totalXP);
  }, [consulta.dados, definirXp]);

  useEffect(() => {
    void verificar();
  }, [verificar]);

  const primeiroNome = usuario?.nome.split(' ')[0] ?? 'aluno';

  return (
    <View style={{ flex: 1 }}>
      <Tela atualizando={consulta.atualizando} aoAtualizar={consulta.recarregar} testID="tela-inicio">
        <View>
          <Texto variante="fraco">Olá, {primeiroNome}!</Texto>
          <Texto variante="tituloGrande">Pronto para subir de nível?</Texto>
        </View>
        <Consulta
          estado={consulta}
          esqueleto={
            <View style={{ gap: 14 }}>
              <Esqueleto altura={150} raioBorda={raio.g} />
              <Esqueleto altura={110} raioBorda={raio.m} />
              <Esqueleto altura={110} raioBorda={raio.m} />
            </View>
          }
        >
          {({ dashboard: d, conquistas }) => {
            const proxima = conquistas.find((c) => !c.conquistadaEm && c.xpNecessario > d.totalXP) ?? null;
            const anterior = [...conquistas].reverse().find((c) => c.xpNecessario <= d.totalXP)?.xpNecessario ?? 0;
            const progressoNivel = proxima ? ((d.totalXP - anterior) / Math.max(1, proxima.xpNecessario - anterior)) * 100 : 100;
            const continuar = d.matriculas.find((m) => m.status === 'EM_ANDAMENTO') ?? null;
            const recomendacoes = d.recomendacoes;
            return (
              <>
                {/* Nível e XP */}
                <Cartao estilo={{ backgroundColor: cores.roxoCartao, borderColor: cores.roxoCartao }}>
                  <Linha estilo={{ justifyContent: 'space-between' }}>
                    <View style={{ flex: 1, gap: 2 }}>
                      <Texto variante="pequeno" cor="#e9ddff">
                        NÍVEL {d.nivelAtualID}
                      </Texto>
                      <Texto variante="tituloGrande" cor="#ffffff">
                        {numero(d.totalXP)} XP
                      </Texto>
                    </View>
                    <Mascote tamanho={64} />
                  </Linha>
                  <BarraProgresso percentual={progressoNivel} rotulo="Progresso até a próxima conquista" />
                  <Texto variante="fraco" cor="#f3ecff">
                    {proxima ? `Faltam ${numero(proxima.xpNecessario - d.totalXP)} XP para "${proxima.nome}"` : 'Você já tem todas as conquistas por XP!'}
                  </Texto>
                </Cartao>

                <Linha gap={10} estilo={{ flexWrap: 'nowrap' }}>
                  <Estatistica icone="checkmark-done" valor={d.aulasConcluidas} rotulo="Aulas" />
                  <Estatistica icone="document-text" valor={d.simuladosRealizados} rotulo="Simulados" />
                  <Estatistica icone="trophy" valor={d.totalConquistas} rotulo="Conquistas" />
                </Linha>

                {/* Continuar de onde parou */}
                <Texto variante="subtitulo">Continuar de onde parou</Texto>
                {continuar ? (
                  <Cartao testID="continuar">
                    <Selo texto="EM ANDAMENTO" tipo="ouro" />
                    <Texto variante="subtitulo">{continuar.nomeTrilha}</Texto>
                    <Linha estilo={{ justifyContent: 'space-between' }}>
                      <Texto variante="fraco">Progresso do curso</Texto>
                      <Texto variante="rotulo">{percentual(continuar.progressoPercentual)}</Texto>
                    </Linha>
                    <BarraProgresso percentual={continuar.progressoPercentual} />
                    <Botao titulo="Continuar" icone="play" aoTocar={() => router.push({ pathname: '/mapa/[id]', params: { id: String(continuar.trilhaID) } })} testID="botao-continuar" />
                  </Cartao>
                ) : (
                  <Cartao>
                    <EstadoVazio icone="book-outline" texto="Você ainda não começou nenhum curso." acao={<Botao titulo="Explorar cursos" compacto aoTocar={() => router.push('/cursos')} />} />
                  </Cartao>
                )}

                {/* Atalhos */}
                <Linha gap={10} estilo={{ flexWrap: 'nowrap' }}>
                  <Atalho icone="sparkles" titulo="Gerar prova" aoTocar={() => router.push('/gerar-prova')} testID="atalho-gerar-prova" />
                  <Atalho icone="flag" titulo="Desafios" aoTocar={() => router.push('/desafios')} />
                  <Atalho icone="document-text" titulo="Simulados" aoTocar={() => router.push('/simulados')} />
                </Linha>

                {/* Conquistas recentes */}
                <Linha estilo={{ justifyContent: 'space-between' }}>
                  <Texto variante="subtitulo">Conquistas recentes</Texto>
                  <Botao titulo="Ver todas" tipo="texto" compacto aoTocar={() => router.push('/conquistas')} />
                </Linha>
                {d.ultimasConquistas.length ? (
                  d.ultimasConquistas.slice(0, 3).map((c) => (
                    <Cartao key={c.conquistaID} estilo={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                      <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: cores.destaque, alignItems: 'center', justifyContent: 'center' }}>
                        <Ionicons name="trophy" size={22} color="#1c1c1c" />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Texto variante="rotulo">{c.nome}</Texto>
                        <Texto variante="fraco">{data(c.conquistadaEm)}</Texto>
                      </View>
                    </Cartao>
                  ))
                ) : (
                  <Texto variante="fraco">Conclua aulas e simulados para ganhar suas primeiras conquistas.</Texto>
                )}

                {/* Recomendações */}
                {recomendacoes.length > 0 && <Texto variante="subtitulo">Recomendados para você</Texto>}
                {recomendacoes.map((r) => (
                  <Cartao key={`${r.tipo}-${r.referenciaID}`} aoTocar={() => router.push(destinoRecomendacao(r))} rotulo={`${r.titulo}. ${r.motivo}`} estilo={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <Ionicons name={ICONE_RECOMENDACAO[r.tipo.toUpperCase()] ?? 'star-outline'} size={26} color={cores.primaria} />
                    <View style={{ flex: 1 }}>
                      <Texto variante="rotulo">{r.titulo}</Texto>
                      <Texto variante="fraco">{r.motivo}</Texto>
                    </View>
                    <Ionicons name="chevron-forward" size={20} color={cores.textoFraco} />
                  </Cartao>
                ))}

                {/* Atividades */}
                <Texto variante="subtitulo">Atividades recentes</Texto>
                {d.ultimasAtividades.length ? (
                  <Cartao>
                    {d.ultimasAtividades.slice(0, 5).map((a, i) => (
                      <View key={`${a.tipo}-${a.referenciaID}-${i}`} style={{ paddingVertical: 6, borderTopWidth: i ? 1 : 0, borderTopColor: cores.borda }}>
                        <Texto variante="corpo">{a.descricao}</Texto>
                        <Texto variante="fraco">
                          {data(a.data)}
                          {a.nota != null ? ` · nota ${percentual(a.nota)}` : ''}
                        </Texto>
                      </View>
                    ))}
                  </Cartao>
                ) : (
                  <Texto variante="fraco">Suas aulas concluídas e provas aparecem aqui.</Texto>
                )}
              </>
            );
          }}
        </Consulta>
      </Tela>
      <BotaoDuckBot />
    </View>
  );
}

function Estatistica({ icone, valor, rotulo }: { icone: NomeIcone; valor: number; rotulo: string }) {
  const { cores } = useTema();
  return (
    <Cartao estilo={{ flex: 1, alignItems: 'center', padding: 12, gap: 2 }}>
      <Ionicons name={icone} size={20} color={cores.primaria} />
      <Texto variante="subtitulo">{numero(valor)}</Texto>
      <Texto variante="pequeno">{rotulo}</Texto>
    </Cartao>
  );
}

function Atalho({ icone, titulo, aoTocar, testID }: { icone: NomeIcone; titulo: string; aoTocar: () => void; testID?: string }) {
  const { cores } = useTema();
  return (
    <Cartao aoTocar={aoTocar} rotulo={titulo} testID={testID} estilo={{ flex: 1, alignItems: 'center', padding: 12, gap: 6, minHeight: 88, justifyContent: 'center' }}>
      <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: cores.infoFundo, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={icone} size={20} color={cores.primaria} />
      </View>
      <Texto variante="rotulo" centro>
        {titulo}
      </Texto>
    </Cartao>
  );
}
