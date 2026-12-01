import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { View } from 'react-native';
import { BarraProgresso, Botao, Cartao, Consulta, EstadoVazio, Linha, Tela, Texto, type NomeIcone } from '../components/ui';
import { alunoApi } from '../lib/endpoints';
import { data, numero, percentual } from '../lib/formatacao';
import { useTema } from '../lib/tema';
import type { AtividadeHistorico, DashboardEstudante, Paginado, TentativaResumo } from '../lib/tipos';
import { useConsulta } from '../lib/useConsulta';

interface DadosDesempenho {
  dashboard: DashboardEstudante;
  historico: Paginado<AtividadeHistorico>;
  tentativas: TentativaResumo[];
}

const ICONE_ATIVIDADE: Record<string, NomeIcone> = {
  AULA_CONCLUIDA: 'checkmark-circle-outline',
  TRILHA_CONCLUIDA: 'school-outline',
  SIMULADO_FINALIZADO: 'document-text-outline',
  DESAFIO_CONCLUIDO: 'flag-outline',
};

/** Desempenho e estatísticas: números do dashboard, progresso por curso, notas e histórico paginado. */
export default function Desempenho() {
  const { cores } = useTema();
  const [pagina, setPagina] = useState(1);
  const consulta = useConsulta<DadosDesempenho>(`desempenho:${pagina}`, async () => {
    const [dashboard, historico, tentativas] = await Promise.all([
      alunoApi.dashboard(),
      alunoApi.historico({ page: pagina, pageSize: 15 }),
      alunoApi.tentativas({ status: 'CONCLUIDA', pageSize: 10 }),
    ]);
    return { dashboard, historico, tentativas: tentativas.items };
  });

  return (
    <Tela atualizando={consulta.atualizando} aoAtualizar={consulta.recarregar} testID="tela-desempenho">
      <Consulta estado={consulta}>
        {({ dashboard: d, historico, tentativas }) => {
          const numeros: [NomeIcone, string, string][] = [
            ['star', numero(d.totalXP), 'XP total'],
            ['checkmark-done', numero(d.aulasConcluidas), 'Aulas concluídas'],
            ['school', `${d.trilhasConcluidas}/${d.trilhasConcluidas + d.trilhasEmAndamento}`, 'Cursos concluídos'],
            ['document-text', numero(d.simuladosRealizados), 'Simulados feitos'],
            ['analytics', percentual(d.mediaSimulados), 'Média nos simulados'],
            ['flag', `${d.desafiosConcluidos}`, 'Desafios concluídos'],
          ];
          const totalPaginas = Math.max(1, Math.ceil(historico.total / historico.pageSize));
          return (
            <>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
                {numeros.map(([icone, valor, rotulo]) => (
                  <Cartao key={rotulo} estilo={{ width: '47%', flexGrow: 1, gap: 2 }}>
                    <Ionicons name={icone} size={20} color={cores.primaria} />
                    <Texto variante="titulo">{valor}</Texto>
                    <Texto variante="pequeno">{rotulo}</Texto>
                  </Cartao>
                ))}
              </View>

              {d.matriculas.length > 0 && <Texto variante="subtitulo">Progresso nos cursos</Texto>}
              {d.matriculas.map((m) => (
                <Cartao key={m.usuarioTrilhaID}>
                  <Linha estilo={{ justifyContent: 'space-between' }}>
                    <Texto variante="rotulo" estilo={{ flex: 1 }}>
                      {m.nomeTrilha}
                    </Texto>
                    <Texto variante="rotulo">{percentual(m.progressoPercentual)}</Texto>
                  </Linha>
                  <BarraProgresso percentual={m.progressoPercentual} rotulo={`Progresso em ${m.nomeTrilha}`} />
                </Cartao>
              ))}

              {tentativas.length > 0 && <Texto variante="subtitulo">Últimas notas</Texto>}
              {tentativas.map((t) => (
                <Cartao key={t.provaUsuarioID}>
                  <Linha estilo={{ justifyContent: 'space-between' }}>
                    <Texto variante="rotulo" estilo={{ flex: 1 }}>
                      {t.titulo}
                    </Texto>
                    <Texto variante="rotulo" cor={t.aprovado ? cores.sucesso : cores.perigo}>
                      {percentual(t.notaPercentual)}
                    </Texto>
                  </Linha>
                  <BarraProgresso percentual={t.notaPercentual ?? 0} cor={t.aprovado ? cores.sucesso : cores.perigo} rotulo={`Nota em ${t.titulo}`} />
                </Cartao>
              ))}

              <Texto variante="subtitulo">Histórico de atividades</Texto>
              {historico.items.length ? (
                <Cartao>
                  {historico.items.map((a, i) => (
                    <Linha key={`${a.tipo}-${a.referenciaID}-${i}`} gap={10} estilo={{ flexWrap: 'nowrap', paddingVertical: 6, borderTopWidth: i ? 1 : 0, borderTopColor: cores.borda }}>
                      <Ionicons name={ICONE_ATIVIDADE[a.tipo] ?? 'ellipse-outline'} size={20} color={cores.primaria} />
                      <View style={{ flex: 1 }}>
                        <Texto>{a.descricao}</Texto>
                        <Texto variante="fraco">
                          {data(a.data)}
                          {a.nota != null ? ` · nota ${percentual(a.nota)}` : ''}
                        </Texto>
                      </View>
                    </Linha>
                  ))}
                </Cartao>
              ) : (
                <EstadoVazio icone="time-outline" texto="Nenhuma atividade ainda." />
              )}
              {totalPaginas > 1 && (
                <Linha estilo={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}>
                  <Botao titulo="Anteriores" tipo="contorno" compacto desativado={pagina <= 1} aoTocar={() => setPagina((p) => p - 1)} />
                  <Texto variante="fraco">
                    {pagina} de {totalPaginas}
                  </Texto>
                  <Botao titulo="Próximas" tipo="contorno" compacto desativado={pagina >= totalPaginas} aoTocar={() => setPagina((p) => p + 1)} />
                </Linha>
              )}
            </>
          );
        }}
      </Consulta>
    </Tela>
  );
}
