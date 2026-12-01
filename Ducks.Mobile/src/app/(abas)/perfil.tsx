import Ionicons from '@expo/vector-icons/Ionicons';
import { useFocusEffect, useRouter, type Href } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { GradeConquistas } from '../../components/GradeConquistas';
import { Avatar } from '../../components/SeletorAvatar';
import { Aviso, Botao, Cartao, Consulta, Linha, ModalConfirmar, Segmentos, Tela, Texto, type NomeIcone } from '../../components/ui';
import { API_URL, LINKS_LEGAIS } from '../../lib/config';
import { alunoApi, contaApi } from '../../lib/endpoints';
import { numero, percentual } from '../../lib/formatacao';
import { aoMudarFila, sincronizar } from '../../lib/offline';
import { lerPerfilLocal, PERFIL_PADRAO, type PerfilLocal } from '../../lib/perfilLocal';
import { useSessao } from '../../lib/sessao';
import { useTema, type PreferenciaTema } from '../../lib/tema';
import type { Conta, ConquistaAluno, DashboardEstudante } from '../../lib/tipos';
import { useConsulta } from '../../lib/useConsulta';

interface DadosPerfil {
  conta: Conta;
  conquistas: ConquistaAluno[];
  dashboard: DashboardEstudante;
}

/**
 * Tela 15 (Perfil): avatar, nome, nível, XP, conquistas, desempenho, editar perfil, trocar senha,
 * privacidade (exportar dados e desativar conta), tema claro/escuro, sincronização offline e links legais.
 */
export default function Perfil() {
  const router = useRouter();
  const { cores, preferencia, definirPreferencia } = useTema();
  const { sair } = useSessao();
  const [perfil, setPerfil] = useState<PerfilLocal>(PERFIL_PADRAO);
  const [confirmarSair, setConfirmarSair] = useState(false);
  const [saindo, setSaindo] = useState(false);
  const [pendentes, setPendentes] = useState(0);
  const [sincronizando, setSincronizando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);

  const consulta = useConsulta<DadosPerfil>('perfil', async () => {
    const [conta, conquistas, dashboard] = await Promise.all([contaApi.obter(), contaApi.conquistas(), alunoApi.dashboard()]);
    return { conta, conquistas, dashboard };
  });

  useFocusEffect(
    useCallback(() => {
      lerPerfilLocal().then(setPerfil);
    }, [])
  );
  useEffect(() => aoMudarFila(setPendentes), []);

  async function sincronizarAgora() {
    setAviso(null);
    setSincronizando(true);
    const n = await sincronizar();
    setSincronizando(false);
    setAviso(n ? `${n} ação(ões) enviada(s).` : 'Nada foi enviado: verifique sua conexão.');
  }

  async function confirmarSaida() {
    setSaindo(true);
    await sair();
    setSaindo(false);
    setConfirmarSair(false);
  }

  const abrir = (url: string) => void WebBrowser.openBrowserAsync(url).catch(() => undefined);

  return (
    <Tela atualizando={consulta.atualizando} aoAtualizar={consulta.recarregar} testID="tela-perfil">
      <Consulta estado={consulta}>
        {({ conta, conquistas, dashboard: d }) => {
          const ganhas = conquistas.filter((c) => c.conquistadaEm).length;
          return (
            <>
              <Cartao estilo={{ alignItems: 'center', backgroundColor: cores.roxoCartao, borderColor: cores.roxoCartao }}>
                <View style={{ borderWidth: 3, borderColor: cores.destaque, borderRadius: 50, padding: 2 }}>
                  <Avatar valor={perfil.avatar} tamanho={84} />
                </View>
                <Texto variante="titulo" cor="#fff" centro testID="perfil-nome">
                  {conta.nomeUsuario}
                </Texto>
                <Texto variante="fraco" cor="#efe7ff">
                  {conta.email}
                </Texto>
                <Linha gap={16} estilo={{ justifyContent: 'center' }}>
                  <Texto variante="rotulo" cor="#fff">
                    Nível {conta.nivelAtualID}
                  </Texto>
                  <Texto variante="rotulo" cor={cores.destaque}>
                    {numero(conta.totalXP)} XP
                  </Texto>
                  <Texto variante="rotulo" cor="#fff">
                    {ganhas}/{conquistas.length} conquistas
                  </Texto>
                </Linha>
                <Botao titulo="Editar perfil" icone="create-outline" compacto tipo="contorno" aoTocar={() => router.push('/editar-perfil')} testID="editar-perfil" />
              </Cartao>

              <Linha estilo={{ justifyContent: 'space-between' }}>
                <Texto variante="subtitulo">Conquistas</Texto>
                <Botao titulo="Ver todas" tipo="texto" compacto aoTocar={() => router.push('/conquistas')} />
              </Linha>
              <GradeConquistas conquistas={conquistas.slice(0, 6)} totalXP={conta.totalXP} />

              <Linha estilo={{ justifyContent: 'space-between' }}>
                <Texto variante="subtitulo">Desempenho</Texto>
                <Botao titulo="Detalhes" tipo="texto" compacto aoTocar={() => router.push('/desempenho')} />
              </Linha>
              <Cartao>
                <Linha estilo={{ justifyContent: 'space-around' }}>
                  <Mini valor={numero(d.aulasConcluidas)} rotulo="Aulas" />
                  <Mini valor={numero(d.trilhasConcluidas)} rotulo="Cursos" />
                  <Mini valor={numero(d.simuladosRealizados)} rotulo="Simulados" />
                  <Mini valor={percentual(d.mediaSimulados)} rotulo="Média" />
                </Linha>
              </Cartao>
            </>
          );
        }}
      </Consulta>

      <Texto variante="subtitulo">Aparência</Texto>
      <Segmentos<PreferenciaTema>
        opcoes={[
          { valor: 'sistema', rotulo: 'Automático' },
          { valor: 'claro', rotulo: 'Claro' },
          { valor: 'escuro', rotulo: 'Escuro' },
        ]}
        valor={preferencia}
        aoMudar={definirPreferencia}
      />

      <Texto variante="subtitulo">Conta e segurança</Texto>
      <Cartao estilo={{ padding: 0, gap: 0 }}>
        <ItemMenu icone="key-outline" texto="Trocar senha" destino="/trocar-senha" />
        <ItemMenu icone="shield-checkmark-outline" texto="Privacidade e meus dados (LGPD)" destino="/privacidade" />
        <ItemMenu icone="notifications-outline" texto="Notificações" destino="/notificacoes" />
        <ItemMenu icone="document-text-outline" texto="Provas e histórico" destino="/simulados" ultimo />
      </Cartao>

      <Texto variante="subtitulo">Sincronização</Texto>
      <Cartao>
        <Texto>{pendentes ? `${pendentes} ação(ões) feitas sem internet esperando para enviar.` : 'Tudo sincronizado com o servidor.'}</Texto>
        {pendentes > 0 && <Botao titulo="Sincronizar agora" icone="sync" compacto tipo="primario" aoTocar={sincronizarAgora} carregando={sincronizando} testID="sincronizar" />}
        <Aviso tipo="info" texto={aviso} />
      </Cartao>

      <Texto variante="subtitulo">Sobre</Texto>
      <Cartao estilo={{ padding: 0, gap: 0 }}>
        <ItemMenu icone="reader-outline" texto="Termos de Uso" aoTocar={() => abrir(LINKS_LEGAIS.termos)} externo />
        <ItemMenu icone="lock-closed-outline" texto="Política de Privacidade" aoTocar={() => abrir(LINKS_LEGAIS.privacidade)} externo />
        <ItemMenu icone="information-circle-outline" texto="Política de Cookies" aoTocar={() => abrir(LINKS_LEGAIS.cookies)} externo ultimo />
      </Cartao>

      <Botao titulo="Sair da conta" icone="log-out-outline" tipo="perigo" aoTocar={() => setConfirmarSair(true)} testID="sair" />
      <Texto variante="pequeno" centro>
        Ducks Mobile 1.0.0 · API: {API_URL.replace(/^https?:\/\//, '')}
      </Texto>

      <ModalConfirmar
        visivel={confirmarSair}
        titulo="Sair da conta?"
        texto={pendentes ? `Atenção: ${pendentes} ação(ões) sem internet ainda não foram enviadas e serão descartadas.` : 'Os dados salvos neste aparelho serão apagados.'}
        confirmar="Sair"
        cancelar="Ficar"
        perigo
        carregando={saindo}
        aoConfirmar={confirmarSaida}
        aoCancelar={() => setConfirmarSair(false)}
      />
    </Tela>
  );
}

function Mini({ valor, rotulo }: { valor: string; rotulo: string }) {
  return (
    <View style={{ alignItems: 'center', minWidth: 64 }}>
      <Texto variante="subtitulo">{valor}</Texto>
      <Texto variante="pequeno">{rotulo}</Texto>
    </View>
  );
}

function ItemMenu({ icone, texto, destino, aoTocar, externo, ultimo }: { icone: NomeIcone; texto: string; destino?: Href; aoTocar?: () => void; externo?: boolean; ultimo?: boolean }) {
  const { cores } = useTema();
  const router = useRouter();
  return (
    <Pressable
      accessibilityRole={externo ? 'link' : 'button'}
      accessibilityLabel={externo ? `${texto}, abre no navegador` : texto}
      onPress={aoTocar ?? (() => destino && router.push(destino))}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, minHeight: 56, borderBottomWidth: ultimo ? 0 : 1, borderBottomColor: cores.borda, opacity: pressed ? 0.7 : 1 })}
    >
      <Ionicons name={icone} size={22} color={cores.primaria} />
      <Texto estilo={{ flex: 1 }}>{texto}</Texto>
      <Ionicons name={externo ? 'open-outline' : 'chevron-forward'} size={18} color={cores.textoFraco} />
    </Pressable>
  );
}
