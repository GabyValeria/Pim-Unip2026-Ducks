import Ionicons from '@expo/vector-icons/Ionicons';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { TextInput, View } from 'react-native';
import { CartaoSimulado } from '../components/CartaoSimulado';
import { Botao, Cartao, Consulta, EstadoVazio, Linha, Segmentos, Selo, Tela, Texto } from '../components/ui';
import { alunoApi } from '../lib/endpoints';
import { dataHora, normalizar, percentual } from '../lib/formatacao';
import { fontes, raio, useTema } from '../lib/tema';
import { useConsulta } from '../lib/useConsulta';

/** Lista de simulados publicados e histórico de tentativas (GET /simulados e /tentativas). */
export default function Simulados() {
  const router = useRouter();
  const { cores } = useTema();
  const [aba, setAba] = useState<'disponiveis' | 'historico'>('disponiveis');
  const [busca, setBusca] = useState('');
  const simulados = useConsulta('simulados', () => alunoApi.simulados({ pageSize: 100 }));
  const tentativas = useConsulta(aba === 'historico' ? 'tentativas' : null, () => alunoApi.tentativas({ pageSize: 50 }));
  const termo = normalizar(busca);

  return (
    <Tela atualizando={simulados.atualizando || tentativas.atualizando} aoAtualizar={() => void (aba === 'historico' ? tentativas.recarregar() : simulados.recarregar())} testID="tela-simulados">
      <Segmentos
        opcoes={[
          { valor: 'disponiveis', rotulo: 'Disponíveis' },
          { valor: 'historico', rotulo: 'Meu histórico' },
        ]}
        valor={aba}
        aoMudar={setAba}
      />
      <Botao titulo="Gerar prova" icone="sparkles" tipo="primario" aoTocar={() => router.push('/gerar-prova')} />
      {aba === 'disponiveis' ? (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: cores.superficie, borderWidth: 1.5, borderColor: cores.borda, borderRadius: raio.total, paddingHorizontal: 14, minHeight: 48 }}>
            <Ionicons name="search" size={18} color={cores.textoFraco} />
            <TextInput accessibilityLabel="Buscar simulado" placeholder="Título do simulado" placeholderTextColor={cores.textoFraco} value={busca} onChangeText={setBusca} style={{ flex: 1, fontFamily: fontes.texto, fontSize: 15, color: cores.titulo, paddingVertical: 10 }} />
          </View>
          <Consulta estado={simulados}>
            {(r) => {
              const lista = r.items.filter((s) => !termo || normalizar(`${s.titulo} ${s.descricao ?? ''}`).includes(termo));
              if (!lista.length) return <EstadoVazio icone="document-text-outline" texto={termo ? 'Nenhum simulado com esse nome.' : 'Ainda não há simulados publicados.'} />;
              return lista.map((s) => <CartaoSimulado key={s.provaID} s={s} aoTocar={() => router.push({ pathname: '/simulado/[id]', params: { id: String(s.provaID) } })} />);
            }}
          </Consulta>
        </>
      ) : (
        <Consulta estado={tentativas}>
          {(r) =>
            r.items.length ? (
              r.items.map((t) => (
                <Cartao
                  key={t.provaUsuarioID}
                  aoTocar={() => router.push({ pathname: t.status === 'CONCLUIDA' ? '/resultado/[id]' : '/prova/[id]', params: { id: String(t.provaUsuarioID) } })}
                  rotulo={`${t.titulo}, tentativa ${t.numeroTentativa}`}
                >
                  <Linha>
                    {t.status === 'EM_ANDAMENTO' ? <Selo texto="Em andamento" tipo="ouro" /> : <Selo texto={t.aprovado ? 'Aprovado' : 'Não aprovado'} tipo={t.aprovado ? 'sucesso' : 'perigo'} />}
                    {t.xpGanho > 0 && <Selo texto={`+${t.xpGanho} XP`} tipo="roxo" />}
                  </Linha>
                  <Texto variante="rotulo">{t.titulo}</Texto>
                  <Texto variante="fraco">
                    Tentativa {t.numeroTentativa} · {dataHora(t.iniciadoEm)}
                    {t.notaPercentual != null ? ` · nota ${percentual(t.notaPercentual)} (${t.acertos ?? 0}/${t.totalQuestoes})` : ''}
                  </Texto>
                </Cartao>
              ))
            ) : (
              <EstadoVazio icone="time-outline" texto="Você ainda não fez nenhum simulado." />
            )
          }
        </Consulta>
      )}
    </Tela>
  );
}
