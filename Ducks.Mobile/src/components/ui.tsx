import Ionicons from '@expo/vector-icons/Ionicons';
import { useEffect, useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Animated,
  Image,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { ApiError } from '../lib/erros';
import { fontes, raio, useTema, type Cores } from '../lib/tema';

export type NomeIcone = keyof typeof Ionicons.glyphMap;

/* ------------------------------------------------------------------ */
/* Texto                                                               */
/* ------------------------------------------------------------------ */

type VarianteTexto = 'titulo' | 'tituloGrande' | 'subtitulo' | 'corpo' | 'fraco' | 'rotulo' | 'pequeno';

export function Texto({
  children,
  variante = 'corpo',
  cor,
  estilo,
  centro,
  linhas,
  papel,
  testID,
}: {
  children: ReactNode;
  testID?: string;
  variante?: VarianteTexto;
  cor?: string;
  estilo?: StyleProp<TextStyle>;
  centro?: boolean;
  linhas?: number;
  papel?: 'header' | 'text';
}) {
  const { cores } = useTema();
  const base: Record<VarianteTexto, TextStyle> = {
    tituloGrande: { fontFamily: fontes.tituloForte, fontSize: 28, lineHeight: 34, color: cores.titulo },
    titulo: { fontFamily: fontes.titulo, fontSize: 22, lineHeight: 28, color: cores.titulo },
    subtitulo: { fontFamily: fontes.titulo, fontSize: 17, lineHeight: 23, color: cores.titulo },
    corpo: { fontFamily: fontes.texto, fontSize: 15, lineHeight: 22, color: cores.texto },
    fraco: { fontFamily: fontes.texto, fontSize: 13, lineHeight: 19, color: cores.textoFraco },
    rotulo: { fontFamily: fontes.textoForte, fontSize: 14, lineHeight: 20, color: cores.titulo },
    pequeno: { fontFamily: fontes.textoMedio, fontSize: 12, lineHeight: 16, color: cores.textoFraco },
  };
  const ehTitulo = variante === 'titulo' || variante === 'tituloGrande' || variante === 'subtitulo';
  return (
    <Text
      testID={testID}
      accessibilityRole={papel ?? (ehTitulo ? 'header' : undefined)}
      numberOfLines={linhas}
      style={[base[variante], cor ? { color: cor } : null, centro ? { textAlign: 'center' } : null, estilo]}
    >
      {children}
    </Text>
  );
}

/* ------------------------------------------------------------------ */
/* Layout                                                              */
/* ------------------------------------------------------------------ */

export function Tela({
  children,
  atualizando = false,
  aoAtualizar,
  semRolagem,
  estilo,
  bordas = [],
  testID,
}: {
  children: ReactNode;
  atualizando?: boolean;
  aoAtualizar?: () => void;
  semRolagem?: boolean;
  estilo?: StyleProp<ViewStyle>;
  bordas?: ('top' | 'bottom')[];
  testID?: string;
}) {
  const { cores } = useTema();
  if (semRolagem)
    return (
      <SafeAreaView edges={bordas} style={[{ flex: 1, backgroundColor: cores.fundo }, estilo]} testID={testID}>
        {children}
      </SafeAreaView>
    );
  return (
    <SafeAreaView edges={bordas} style={{ flex: 1, backgroundColor: cores.fundo }} testID={testID}>
      <ScrollView
        contentContainerStyle={[{ padding: 16, paddingBottom: 96, gap: 14 }, estilo]}
        keyboardShouldPersistTaps="handled"
        refreshControl={aoAtualizar ? <RefreshControl refreshing={atualizando} onRefresh={aoAtualizar} tintColor={cores.primaria} colors={[cores.primaria]} /> : undefined}
      >
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

export function Cartao({
  children,
  estilo,
  aoTocar,
  rotulo,
  testID,
}: {
  children: ReactNode;
  estilo?: StyleProp<ViewStyle>;
  aoTocar?: () => void;
  rotulo?: string;
  testID?: string;
}) {
  const { cores } = useTema();
  const base: ViewStyle = {
    backgroundColor: cores.superficie,
    borderRadius: raio.m,
    padding: 16,
    borderWidth: 1,
    borderColor: cores.borda,
    gap: 8,
    shadowColor: cores.sombra,
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  };
  if (aoTocar)
    return (
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={rotulo}
        onPress={aoTocar}
        style={({ pressed }) => [base, estilo, pressed && { opacity: 0.85 }]}
      >
        {children}
      </Pressable>
    );
  return (
    <View style={[base, estilo]} testID={testID}>
      {children}
    </View>
  );
}

export function Linha({ children, estilo, gap = 8 }: { children: ReactNode; estilo?: StyleProp<ViewStyle>; gap?: number }) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap, flexWrap: 'wrap' }, estilo]}>{children}</View>;
}

/* ------------------------------------------------------------------ */
/* Botões                                                              */
/* ------------------------------------------------------------------ */

type TipoBotao = 'destaque' | 'primario' | 'contorno' | 'perigo' | 'texto';

function coresBotao(tipo: TipoBotao, c: Cores) {
  switch (tipo) {
    case 'destaque':
      return { fundo: c.destaque, texto: c.sobreDestaque, borda: c.destaque };
    case 'primario':
      return { fundo: c.primaria, texto: c.sobrePrimaria, borda: c.primaria };
    case 'perigo':
      return { fundo: c.perigoFundo, texto: c.perigo, borda: c.perigo };
    case 'texto':
      return { fundo: 'transparent', texto: c.primaria, borda: 'transparent' };
    default:
      return { fundo: c.superficie, texto: c.titulo, borda: c.borda };
  }
}

export function Botao({
  titulo,
  aoTocar,
  tipo = 'destaque',
  desativado = false,
  carregando = false,
  icone,
  testID,
  rotulo,
  dica,
  compacto,
  estilo,
}: {
  titulo: string;
  aoTocar: () => void;
  tipo?: TipoBotao;
  desativado?: boolean;
  carregando?: boolean;
  icone?: NomeIcone;
  testID?: string;
  rotulo?: string;
  dica?: string;
  compacto?: boolean;
  estilo?: StyleProp<ViewStyle>;
}) {
  const { cores } = useTema();
  const c = coresBotao(tipo, cores);
  const bloqueado = desativado || carregando;
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={rotulo ?? titulo}
      accessibilityHint={dica}
      accessibilityState={{ disabled: bloqueado, busy: carregando }}
      onPress={aoTocar}
      disabled={bloqueado}
      hitSlop={compacto ? 6 : 0}
      style={({ pressed }) => [
        {
          minHeight: compacto ? 44 : 50,
          borderRadius: raio.total,
          paddingHorizontal: compacto ? 16 : 22,
          paddingVertical: compacto ? 8 : 12,
          backgroundColor: c.fundo,
          borderWidth: tipo === 'contorno' || tipo === 'perigo' ? 1.5 : 0,
          borderColor: c.borda,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
        },
        bloqueado && { opacity: 0.5 },
        pressed && !bloqueado && { opacity: 0.85, transform: [{ scale: 0.99 }] },
        estilo,
      ]}
    >
      {carregando ? (
        <ActivityIndicator color={c.texto} />
      ) : (
        <>
          {icone && <Ionicons name={icone} size={compacto ? 18 : 20} color={c.texto} />}
          <Text style={{ color: c.texto, fontFamily: fontes.textoForte, fontSize: compacto ? 14 : 16, textAlign: 'center' }}>{titulo}</Text>
        </>
      )}
    </Pressable>
  );
}

export function BotaoIcone({
  icone,
  rotulo,
  aoTocar,
  cor,
  tamanho = 24,
  selo,
  testID,
}: {
  icone: NomeIcone;
  rotulo: string;
  aoTocar: () => void;
  cor?: string;
  tamanho?: number;
  selo?: number;
  testID?: string;
}) {
  const { cores } = useTema();
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={selo ? `${rotulo}, ${selo} nova(s)` : rotulo}
      onPress={aoTocar}
      hitSlop={8}
      style={({ pressed }) => [{ minWidth: 44, minHeight: 44, alignItems: 'center', justifyContent: 'center' }, pressed && { opacity: 0.6 }]}
    >
      <Ionicons name={icone} size={tamanho} color={cor ?? cores.titulo} />
      {!!selo && (
        <View style={{ position: 'absolute', top: 4, right: 2, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: cores.perigo, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }}>
          <Text style={{ color: '#fff', fontSize: 11, fontFamily: fontes.textoForte }} maxFontSizeMultiplier={1.2}>
            {selo > 9 ? '9+' : selo}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

/* ------------------------------------------------------------------ */
/* Campos                                                              */
/* ------------------------------------------------------------------ */

export function Campo({
  rotulo,
  icone,
  erro,
  senha,
  testID,
  onFocus,
  onBlur,
  ...props
}: TextInputProps & { rotulo: string; icone?: NomeIcone; erro?: string | null; senha?: boolean; testID?: string }) {
  const { cores } = useTema();
  const [visivel, setVisivel] = useState(false);
  const [foco, setFoco] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <Text style={{ fontFamily: fontes.textoForte, fontSize: 14, color: cores.titulo }}>{rotulo}</Text>
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          backgroundColor: cores.superficie,
          borderWidth: 1.5,
          borderColor: erro ? cores.perigo : foco ? cores.primaria : cores.borda,
          borderRadius: raio.p,
          paddingHorizontal: 12,
          minHeight: 50,
          gap: 8,
        }}
      >
        {icone && <Ionicons name={icone} size={20} color={cores.textoFraco} />}
        <TextInput
          {...props}
          testID={testID}
          accessibilityLabel={rotulo}
          accessibilityHint={erro ?? undefined}
          placeholderTextColor={cores.textoFraco}
          secureTextEntry={senha && !visivel}
          autoCapitalize={senha ? 'none' : props.autoCapitalize}
          onFocus={(e) => {
            setFoco(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFoco(false);
            onBlur?.(e);
          }}
          style={{ flex: 1, fontFamily: fontes.texto, fontSize: 16, color: cores.titulo, paddingVertical: 10 }}
        />
        {senha && (
          <BotaoIcone icone={visivel ? 'eye-off-outline' : 'eye-outline'} rotulo={visivel ? 'Ocultar senha' : 'Mostrar senha'} aoTocar={() => setVisivel((v) => !v)} tamanho={20} cor={cores.textoFraco} />
        )}
      </View>
      {!!erro && (
        <Text accessibilityLiveRegion="polite" style={{ color: cores.perigo, fontFamily: fontes.textoMedio, fontSize: 13 }}>
          {erro}
        </Text>
      )}
    </View>
  );
}

export function CaixaSelecao({ marcado, aoTrocar, children, testID }: { marcado: boolean; aoTrocar: (v: boolean) => void; children: ReactNode; testID?: string }) {
  const { cores } = useTema();
  return (
    <Pressable
      testID={testID}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: marcado }}
      onPress={() => aoTrocar(!marcado)}
      style={{ flexDirection: 'row', gap: 10, alignItems: 'flex-start', minHeight: 44, paddingVertical: 4 }}
    >
      <View
        style={{
          width: 24,
          height: 24,
          borderRadius: 6,
          borderWidth: 2,
          borderColor: marcado ? cores.primaria : cores.textoFraco,
          backgroundColor: marcado ? cores.primaria : 'transparent',
          alignItems: 'center',
          justifyContent: 'center',
          marginTop: 2,
        }}
      >
        {marcado && <Ionicons name="checkmark" size={16} color={cores.sobrePrimaria} />}
      </View>
      <View style={{ flex: 1 }}>{children}</View>
    </Pressable>
  );
}

/* ------------------------------------------------------------------ */
/* Avisos e estados                                                     */
/* ------------------------------------------------------------------ */

export function Aviso({ texto, tipo = 'erro', testID }: { texto: string | null | undefined; tipo?: 'erro' | 'info' | 'sucesso' | 'alerta'; testID?: string }) {
  const { cores } = useTema();
  if (!texto) return null;
  const mapa = {
    erro: { fundo: cores.perigoFundo, cor: cores.perigo, icone: 'alert-circle' as NomeIcone },
    info: { fundo: cores.infoFundo, cor: cores.primaria, icone: 'information-circle' as NomeIcone },
    sucesso: { fundo: cores.sucessoFundo, cor: cores.sucesso, icone: 'checkmark-circle' as NomeIcone },
    alerta: { fundo: cores.alertaFundo, cor: cores.titulo, icone: 'warning' as NomeIcone },
  }[tipo];
  return (
    <View testID={testID} accessibilityRole="alert" accessibilityLiveRegion="polite" style={{ backgroundColor: mapa.fundo, borderRadius: raio.p, padding: 12, flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
      <Ionicons name={mapa.icone} size={20} color={mapa.cor} />
      <Text style={{ flex: 1, color: cores.titulo, fontFamily: fontes.texto, fontSize: 14, lineHeight: 20 }}>{texto}</Text>
    </View>
  );
}

/** Bloco cinza pulsando enquanto carrega (fica parado com "reduzir movimento"). */
export function Esqueleto({ altura = 16, largura = '100%', raioBorda = 8, estilo }: { altura?: number; largura?: number | `${number}%`; raioBorda?: number; estilo?: StyleProp<ViewStyle> }) {
  const { cores, reduzirMovimento } = useTema();
  const opacidade = useState(() => new Animated.Value(0.6))[0];
  useEffect(() => {
    if (reduzirMovimento) return;
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(opacidade, { toValue: 1, duration: 700, useNativeDriver: true }),
        Animated.timing(opacidade, { toValue: 0.5, duration: 700, useNativeDriver: true }),
      ])
    );
    anim.start();
    return () => anim.stop();
  }, [opacidade, reduzirMovimento]);
  return <Animated.View style={[{ height: altura, width: largura, borderRadius: raioBorda, backgroundColor: cores.esqueleto, opacity: opacidade }, estilo]} />;
}

export function EsqueletoLista({ quantidade = 3 }: { quantidade?: number }) {
  return (
    <View accessibilityLabel="Carregando" accessibilityRole="progressbar" style={{ gap: 14 }} testID="esqueleto">
      {Array.from({ length: quantidade }).map((_, i) => (
        <Cartao key={i}>
          <Esqueleto altura={20} largura="60%" />
          <Esqueleto altura={14} />
          <Esqueleto altura={14} largura="80%" />
        </Cartao>
      ))}
    </View>
  );
}

export function EstadoVazio({ texto, icone = 'leaf-outline', acao }: { texto: string; icone?: NomeIcone; acao?: ReactNode }) {
  const { cores } = useTema();
  return (
    <View style={{ alignItems: 'center', padding: 24, gap: 12 }} testID="estado-vazio">
      <Ionicons name={icone} size={44} color={cores.textoFraco} />
      <Texto centro variante="corpo">
        {texto}
      </Texto>
      {acao}
    </View>
  );
}

export function EstadoErro({ erro, aoTentar }: { erro: ApiError | null; aoTentar: () => void }) {
  const { cores } = useTema();
  if (!erro) return null;
  const offline = erro.semConexao;
  return (
    <View style={{ alignItems: 'center', padding: 24, gap: 12 }} testID={offline ? 'estado-offline' : 'estado-erro'}>
      <Ionicons name={offline ? 'cloud-offline-outline' : 'alert-circle-outline'} size={44} color={offline ? cores.textoFraco : cores.perigo} />
      <Texto centro variante="subtitulo">
        {offline ? 'Você está sem conexão' : 'Não deu para carregar'}
      </Texto>
      <Texto centro>{offline ? 'Ainda não há uma cópia salva desta tela no aparelho. Conecte-se e tente de novo.' : erro.message}</Texto>
      {!!erro.traceId && erro.erroServidor && (
        <Text selectable style={{ color: cores.textoFraco, fontSize: 12, fontFamily: fontes.texto }}>
          Código para o suporte: {erro.traceId}
        </Text>
      )}
      <Botao titulo="Tentar de novo" icone="refresh" tipo="contorno" aoTocar={aoTentar} compacto />
    </View>
  );
}

/** Faixa "mostrando cópia salva" quando a tela veio do cache. */
export function AvisoCopiaLocal({ visivel }: { visivel: boolean }) {
  return visivel ? <Aviso tipo="alerta" texto="Sem conexão: mostrando a última cópia salva no aparelho." /> : null;
}

/** Renderiza carregando (esqueleto) / erro / offline / conteúdo de uma consulta. */
export function Consulta<T>({
  estado,
  children,
  esqueleto,
}: {
  estado: { dados: T | null; carregando: boolean; erro: ApiError | null; doCache: boolean; recarregar: () => void };
  children: (dados: T) => ReactNode;
  esqueleto?: ReactNode;
}) {
  if (estado.carregando && !estado.dados) return <>{esqueleto ?? <EsqueletoLista />}</>;
  if (estado.erro && !estado.dados) return <EstadoErro erro={estado.erro} aoTentar={estado.recarregar} />;
  if (!estado.dados) return null;
  return (
    <>
      <AvisoCopiaLocal visivel={estado.doCache} />
      {children(estado.dados)}
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Peças visuais                                                        */
/* ------------------------------------------------------------------ */

export function BarraProgresso({ percentual, cor, altura = 10, rotulo }: { percentual: number; cor?: string; altura?: number; rotulo?: string }) {
  const { cores } = useTema();
  const valor = Math.max(0, Math.min(100, Math.round(percentual || 0)));
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={rotulo ?? 'Progresso'}
      accessibilityValue={{ min: 0, max: 100, now: valor, text: `${valor}%` }}
      style={{ height: altura, borderRadius: altura / 2, backgroundColor: cores.esqueleto, overflow: 'hidden' }}
    >
      <View style={{ height: '100%', width: `${valor}%`, backgroundColor: cor ?? cores.destaque, borderRadius: altura / 2 }} />
    </View>
  );
}

export function Selo({ texto, icone, tipo = 'neutro' }: { texto: string; icone?: NomeIcone; tipo?: 'neutro' | 'sucesso' | 'perigo' | 'ouro' | 'roxo' }) {
  const { cores } = useTema();
  const mapa = {
    neutro: { fundo: cores.superficieAlt, cor: cores.texto },
    sucesso: { fundo: cores.sucessoFundo, cor: cores.sucesso },
    perigo: { fundo: cores.perigoFundo, cor: cores.perigo },
    ouro: { fundo: cores.alertaFundo, cor: cores.titulo },
    roxo: { fundo: cores.infoFundo, cor: cores.primaria },
  }[tipo];
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: mapa.fundo, borderRadius: raio.total, paddingHorizontal: 10, paddingVertical: 4, alignSelf: 'flex-start' }}>
      {icone && <Ionicons name={icone} size={14} color={mapa.cor} />}
      <Text style={{ color: mapa.cor, fontFamily: fontes.textoForte, fontSize: 12 }}>{texto}</Text>
    </View>
  );
}

export function Chip({ texto, ativo, aoTocar, testID }: { texto: string; ativo: boolean; aoTocar: () => void; testID?: string }) {
  const { cores } = useTema();
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ selected: ativo }}
      onPress={aoTocar}
      style={{
        minHeight: 44,
        justifyContent: 'center',
        paddingHorizontal: 16,
        borderRadius: raio.total,
        backgroundColor: ativo ? cores.primaria : cores.superficie,
        borderWidth: 1.5,
        borderColor: ativo ? cores.primaria : cores.borda,
      }}
    >
      <Text style={{ color: ativo ? cores.sobrePrimaria : cores.titulo, fontFamily: fontes.textoMedio, fontSize: 14 }}>{texto}</Text>
    </Pressable>
  );
}

/** Abas segmentadas ("Cursos | Meus cursos", "Vigentes | Participando | Concluídos"). */
export function Segmentos<T extends string>({ opcoes, valor, aoMudar }: { opcoes: { valor: T; rotulo: string }[]; valor: T; aoMudar: (v: T) => void }) {
  const { cores } = useTema();
  return (
    <View accessibilityRole="tablist" style={{ flexDirection: 'row', backgroundColor: cores.superficieAlt, borderRadius: raio.total, padding: 4, gap: 4 }}>
      {opcoes.map((o) => {
        const ativo = o.valor === valor;
        return (
          <Pressable
            key={o.valor}
            testID={`segmento-${o.valor}`}
            accessibilityRole="tab"
            accessibilityState={{ selected: ativo }}
            onPress={() => aoMudar(o.valor)}
            style={{ flex: 1, minHeight: 44, borderRadius: raio.total, alignItems: 'center', justifyContent: 'center', backgroundColor: ativo ? cores.superficie : 'transparent', paddingHorizontal: 6 }}
          >
            <Text style={{ color: ativo ? cores.primaria : cores.texto, fontFamily: ativo ? fontes.textoForte : fontes.textoMedio, fontSize: 14, textAlign: 'center' }}>{o.rotulo}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const imagensMascote = {
  transparente: require('../../assets/mascote.png'),
  roxo: require('../../assets/patofundoroxo.png'),
  azul: require('../../assets/patofundoazul.png'),
  verde: require('../../assets/patofundoverde.png'),
};

export function Mascote({ tamanho = 96, fundo = 'transparente', estilo }: { tamanho?: number; fundo?: keyof typeof imagensMascote; estilo?: StyleProp<ViewStyle> }) {
  return (
    <View style={[{ width: tamanho, height: tamanho, borderRadius: fundo === 'transparente' ? 0 : raio.g, overflow: 'hidden' }, estilo]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Image source={imagensMascote[fundo]} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
    </View>
  );
}

/** Logo "Ducks" (pato + nome em texto, que segue o tema claro/escuro). */
export function Logo({ tamanho = 28, cor }: { tamanho?: number; cor?: string }) {
  const { cores } = useTema();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }} accessibilityRole="image" accessibilityLabel="Ducks">
      <Image source={imagensMascote.transparente} style={{ width: tamanho * 1.2, height: tamanho * 1.2 }} />
      <Text style={{ fontFamily: fontes.tituloForte, fontSize: tamanho * 0.85, color: cor ?? cores.titulo }} maxFontSizeMultiplier={1.3}>
        Ducks
      </Text>
    </View>
  );
}

/** Modal de confirmação acessível (substitui Alert, que não funciona na versão web). */
export function ModalConfirmar({
  visivel,
  titulo,
  texto,
  confirmar,
  cancelar = 'Cancelar',
  aoConfirmar,
  aoCancelar,
  perigo,
  carregando,
  children,
  mascote = true,
  aoFechar,
}: {
  /** Botão voltar com o modal aberto (padrão: o mesmo que cancelar). */
  aoFechar?: () => void;
  visivel: boolean;
  titulo: string;
  texto?: string;
  confirmar: string;
  cancelar?: string;
  aoConfirmar: () => void;
  aoCancelar: () => void;
  perigo?: boolean;
  carregando?: boolean;
  children?: ReactNode;
  mascote?: boolean;
}) {
  const { cores } = useTema();
  return (
    <Modal visible={visivel} transparent animationType="fade" onRequestClose={aoFechar ?? aoCancelar} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', padding: 24 }}>
        <View accessibilityViewIsModal style={{ backgroundColor: cores.superficie, borderRadius: raio.g, padding: 24, gap: 14, alignItems: 'center' }} testID="modal-confirmar">
          {mascote && <Mascote tamanho={72} />}
          <Texto variante="titulo" centro>
            {titulo}
          </Texto>
          {!!texto && <Texto centro>{texto}</Texto>}
          {children}
          <View style={{ alignSelf: 'stretch', gap: 10 }}>
            <Botao titulo={confirmar} tipo={perigo ? 'perigo' : 'destaque'} aoTocar={aoConfirmar} carregando={carregando} testID="modal-confirmar-sim" />
            <Botao titulo={cancelar} tipo="contorno" aoTocar={aoCancelar} desativado={carregando} testID="modal-confirmar-nao" />
          </View>
        </View>
      </View>
    </Modal>
  );
}

export const estilosComuns = StyleSheet.create({
  centro: { alignItems: 'center', justifyContent: 'center' },
});
