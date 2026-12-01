import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { View } from 'react-native';
import { useConquistas } from '../../components/Conquistas';
import { Aviso, BarraProgresso, Botao, Cartao, Consulta, EstadoVazio, Linha, Segmentos, Selo, Tela, Texto } from '../../components/ui';
import { alunoApi } from '../../lib/endpoints';
import { ApiError, textoDoErro } from '../../lib/erros';
import { data, numero } from '../../lib/formatacao';
import { useResumo } from '../../lib/resumo';
import { useTema } from '../../lib/tema';
import type { DesafioEstudante, ProgressoDesafio, TipoRequisito } from '../../lib/tipos';
import { useConsulta } from '../../lib/useConsulta';

type Situacao = 'disponiveis' | 'participando' | 'concluidos';

const META: Record<TipoRequisito, (n: number) => string> = {
  NENHUM: () => 'Basta participar e concluir',
  AULAS_CONCLUIDAS: (n) => `Concluir ${n} aula(s)`,
  SIMULADOS_APROVADOS: (n) => `Ser aprovado em ${n} simulado(s)`,
  TRILHAS_CONCLUIDAS: (n) => `Concluir ${n} curso(s)`,
  XP_TOTAL: (n) => `Chegar a ${numero(n)} XP`,
};

interface DadosDesafios {
  itens: DesafioEstudante[];
  progresso: Record<number, ProgressoDesafio>;
}

/** Tela 14 (Desafios): vigentes, participando e concluídos; meta, progresso, participar, concluir e XP. */
export default function Desafios() {
  const { cores } = useTema();
  const { mostrar, verificar } = useConquistas();
  const { recarregar: recarregarResumo } = useResumo();
  const [situacao, setSituacao] = useState<Situacao>('disponiveis');
  const [ocupado, setOcupado] = useState<number | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  const consulta = useConsulta<DadosDesafios>(`desafios:${situacao}`, async () => {
    const r = await alunoApi.desafios({ situacao, pageSize: 50 });
    const progresso: Record<number, ProgressoDesafio> = {};
    const comParticipacao = r.items.filter((d) => d.statusParticipacao);
    const lista = await Promise.allSettled(comParticipacao.map((d) => alunoApi.progressoDesafio(d.desafioID)));
    lista.forEach((p, i) => {
      if (p.status === 'fulfilled') progresso[comParticipacao[i].desafioID] = p.value;
    });
    return { itens: r.items, progresso };
  });

  async function participar(d: DesafioEstudante) {
    setErro(null);
    setOcupado(d.desafioID);
    try {
      await alunoApi.participarDesafio(d.desafioID);
      await consulta.recarregar();
      void recarregarResumo();
    } catch (e) {
      if (e instanceof ApiError && e.status === 409) await consulta.recarregar();
      else setErro(textoDoErro(e));
    } finally {
      setOcupado(null);
    }
  }

  async function concluir(d: DesafioEstudante) {
    setErro(null);
    setOcupado(d.desafioID);
    try {
      const r = await alunoApi.concluirDesafio(d.desafioID);
      mostrar({ titulo: r.nomeConquista ?? `Desafio concluído: ${d.nome}`, descricao: r.nomeConquista ? `Você concluiu o desafio "${d.nome}".` : d.descricao, xp: r.xpGanho });
      await consulta.recarregar();
      void recarregarResumo();
      void verificar();
    } catch (e) {
      setErro(textoDoErro(e));
    } finally {
      setOcupado(null);
    }
  }

  return (
    <Tela atualizando={consulta.atualizando} aoAtualizar={consulta.recarregar} testID="tela-desafios">
      <Segmentos
        opcoes={[
          { valor: 'disponiveis', rotulo: 'Vigentes' },
          { valor: 'participando', rotulo: 'Participando' },
          { valor: 'concluidos', rotulo: 'Concluídos' },
        ]}
        valor={situacao}
        aoMudar={setSituacao}
      />
      <Aviso texto={erro} />
      <Consulta estado={consulta}>
        {({ itens, progresso }) =>
          itens.length ? (
            itens.map((d) => {
              const p = progresso[d.desafioID];
              const concluido = d.statusParticipacao === 'CONCLUIDO';
              return (
                <Cartao key={d.desafioID} testID={`desafio-${d.desafioID}`}>
                  <Linha estilo={{ justifyContent: 'space-between', flexWrap: 'nowrap' }}>
                    <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: concluido ? cores.destaque : cores.infoFundo, alignItems: 'center', justifyContent: 'center' }}>
                      <Ionicons name={concluido ? 'trophy' : 'flag'} size={22} color={concluido ? '#1c1c1c' : cores.primaria} />
                    </View>
                    <Selo texto={`+${d.recompensaXP} XP`} icone="star" tipo="ouro" />
                  </Linha>
                  <Texto variante="subtitulo">{d.nome}</Texto>
                  <Texto>{d.descricao}</Texto>
                  <Linha gap={6}>
                    <Ionicons name="locate-outline" size={16} color={cores.primaria} />
                    <Texto variante="fraco">Meta: {META[d.tipoRequisito]?.(d.metaRequisito) ?? `${d.metaRequisito}`}</Texto>
                  </Linha>
                  {!!d.nomeConquista && (
                    <Linha gap={6}>
                      <Ionicons name="ribbon-outline" size={16} color={cores.primaria} />
                      <Texto variante="fraco">Medalha: {d.nomeConquista}</Texto>
                    </Linha>
                  )}
                  {!!d.fimEm && <Texto variante="fraco">Até {data(d.fimEm)}</Texto>}
                  {p && !concluido && (
                    <>
                      <Linha estilo={{ justifyContent: 'space-between' }}>
                        <Texto variante="fraco">Progresso</Texto>
                        <Texto variante="rotulo">
                          {numero(p.atual)} de {numero(p.meta)}
                        </Texto>
                      </Linha>
                      <BarraProgresso percentual={p.percentual} rotulo={`Progresso do desafio ${d.nome}`} />
                    </>
                  )}
                  {concluido ? (
                    <Selo texto={`Concluído em ${data(d.concluidoEm)}`} icone="checkmark-circle" tipo="sucesso" />
                  ) : !d.statusParticipacao ? (
                    <Botao titulo="Participar" icone="add" compacto aoTocar={() => participar(d)} carregando={ocupado === d.desafioID} desativado={!d.vigente} testID={`participar-${d.desafioID}`} />
                  ) : p?.podeConcluir ? (
                    <Botao titulo="Concluir e ganhar XP" icone="trophy" compacto aoTocar={() => concluir(d)} carregando={ocupado === d.desafioID} testID={`concluir-${d.desafioID}`} />
                  ) : (
                    <Texto variante="fraco">Continue estudando: o botão de concluir aparece quando a meta for cumprida.</Texto>
                  )}
                  {!d.vigente && !concluido && <Texto variante="fraco">Este desafio não está mais vigente.</Texto>}
                </Cartao>
              );
            })
          ) : (
            <EstadoVazio
              icone="flag-outline"
              texto={situacao === 'disponiveis' ? 'Não há desafios vigentes agora. Volte mais tarde!' : situacao === 'participando' ? 'Você não está participando de nenhum desafio.' : 'Você ainda não concluiu desafios.'}
              acao={situacao !== 'disponiveis' ? <Botao titulo="Ver desafios vigentes" compacto tipo="contorno" aoTocar={() => setSituacao('disponiveis')} /> : undefined}
            />
          )
        }
      </Consulta>
    </Tela>
  );
}
