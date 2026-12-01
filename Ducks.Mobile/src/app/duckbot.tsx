import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, KeyboardAvoidingView, Platform, Pressable, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Markdown } from '../components/Markdown';
import { Aviso, Mascote, Texto } from '../components/ui';
import { conversaDuckBot, mensagemErroDuckBot } from '../lib/duckbot';
import { chatApi } from '../lib/endpoints';
import { fontes, raio, useTema } from '../lib/tema';

interface Mensagem {
  id: string;
  autor: 'aluno' | 'bot';
  texto: string;
  modoBasico?: boolean;
}

const SUGESTOES = ['Me explique esta aula em poucas palavras', 'Me dê um exemplo prático', 'Faça 3 perguntas para eu treinar'];
const LIMITE = 2000;

/** Duck Bot: tutor com IA. Guarda o conversationId durante a sessão e envia lessonId/moduleId quando aberto de uma aula. */
export default function DuckBot() {
  const { aulaId, moduloId, titulo } = useLocalSearchParams<{ aulaId?: string; moduloId?: string; titulo?: string }>();
  const { cores } = useTema();
  const [mensagens, setMensagens] = useState<Mensagem[]>([]);
  const [texto, setTexto] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [carregandoHistorico, setCarregandoHistorico] = useState(() => !!conversaDuckBot.ler());
  const lista = useRef<FlatList<Mensagem>>(null);

  useEffect(() => {
    const id = conversaDuckBot.ler();
    if (!id) return;
    chatApi
      .mensagens(id)
      .then((h) => setMensagens(h.map((m) => ({ id: m.messageId, autor: m.role === 'user' ? 'aluno' : 'bot', texto: m.content }))))
      .catch(() => undefined)
      .finally(() => setCarregandoHistorico(false));
  }, []);

  async function enviar(pergunta = texto) {
    const limpa = pergunta.trim();
    if (!limpa || enviando) return;
    setErro(null);
    setTexto('');
    setMensagens((m) => [...m, { id: `local-${Date.now()}`, autor: 'aluno', texto: limpa }]);
    setEnviando(true);
    try {
      const contexto: { lessonId?: string; moduleId?: string } = {};
      if (aulaId) contexto.lessonId = String(aulaId);
      if (moduloId) contexto.moduleId = String(moduloId);
      const r = await chatApi.enviar(limpa, conversaDuckBot.ler(), contexto);
      conversaDuckBot.definir(r.conversationId);
      setMensagens((m) => [...m, { id: r.messageId, autor: 'bot', texto: r.answer, modoBasico: r.fallback }]);
    } catch (e) {
      setErro(mensagemErroDuckBot(e));
    } finally {
      setEnviando(false);
      setTimeout(() => lista.current?.scrollToEnd({ animated: true }), 100);
    }
  }

  return (
    <SafeAreaView edges={['bottom']} style={{ flex: 1, backgroundColor: cores.fundo }} testID="tela-duckbot">
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
        {!!titulo && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, backgroundColor: cores.infoFundo }}>
            <Ionicons name="book" size={18} color={cores.primaria} />
            <Texto variante="fraco" estilo={{ flex: 1 }} linhas={2}>
              Sobre a aula: {titulo}
            </Texto>
          </View>
        )}
        <FlatList
          ref={lista}
          data={mensagens}
          keyExtractor={(m) => m.id}
          contentContainerStyle={{ padding: 16, gap: 12, flexGrow: 1 }}
          onContentSizeChange={() => lista.current?.scrollToEnd({ animated: false })}
          ListEmptyComponent={
            carregandoHistorico ? (
              <ActivityIndicator color={cores.primaria} />
            ) : (
              <View style={{ alignItems: 'center', gap: 12, paddingVertical: 24 }}>
                <Mascote tamanho={110} fundo="roxo" />
                <Texto variante="titulo" centro>
                  Oi! Eu sou o Duck Bot.
                </Texto>
                <Texto centro>Pergunte sobre as aulas, peça exemplos ou exercícios. Respondo em português.</Texto>
                <View style={{ gap: 8, alignSelf: 'stretch' }}>
                  {SUGESTOES.map((s) => (
                    <Pressable key={s} accessibilityRole="button" onPress={() => void enviar(s)} style={{ borderWidth: 1.5, borderColor: cores.borda, borderRadius: raio.total, paddingHorizontal: 16, minHeight: 44, justifyContent: 'center', backgroundColor: cores.superficie }}>
                      <Texto variante="corpo">{s}</Texto>
                    </Pressable>
                  ))}
                </View>
              </View>
            )
          }
          renderItem={({ item }) => (
            <View style={{ alignSelf: item.autor === 'aluno' ? 'flex-end' : 'flex-start', maxWidth: '88%', gap: 4 }}>
              <View
                style={{
                  backgroundColor: item.autor === 'aluno' ? cores.roxoCartao : cores.superficie,
                  borderRadius: raio.m,
                  borderBottomRightRadius: item.autor === 'aluno' ? 4 : raio.m,
                  borderBottomLeftRadius: item.autor === 'bot' ? 4 : raio.m,
                  padding: 12,
                  borderWidth: item.autor === 'bot' ? 1 : 0,
                  borderColor: cores.borda,
                }}
              >
                {item.autor === 'aluno' ? <Texto cor="#ffffff">{item.texto}</Texto> : <Markdown texto={item.texto} />}
              </View>
              {item.modoBasico && <Texto variante="pequeno">Resposta no modo básico (a IA estava indisponível).</Texto>}
            </View>
          )}
          ListFooterComponent={
            enviando ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingTop: 8 }} accessibilityLiveRegion="polite">
                <ActivityIndicator color={cores.primaria} />
                <Texto variante="fraco">Duck Bot está pensando…</Texto>
              </View>
            ) : undefined
          }
        />
        <View style={{ paddingHorizontal: 16 }}>
          <Aviso texto={erro} testID="duckbot-erro" />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8, padding: 12, borderTopWidth: 1, borderTopColor: cores.borda, backgroundColor: cores.superficie }}>
          <TextInput
            testID="duckbot-campo"
            accessibilityLabel="Sua pergunta para o Duck Bot"
            placeholder="Digite sua pergunta…"
            placeholderTextColor={cores.textoFraco}
            value={texto}
            onChangeText={setTexto}
            multiline
            maxLength={LIMITE}
            style={{ flex: 1, minHeight: 46, maxHeight: 120, borderWidth: 1.5, borderColor: cores.borda, borderRadius: raio.m, paddingHorizontal: 14, paddingVertical: 10, fontFamily: fontes.texto, fontSize: 15, color: cores.titulo, backgroundColor: cores.fundo }}
          />
          <Pressable
            testID="duckbot-enviar"
            accessibilityRole="button"
            accessibilityLabel="Enviar pergunta"
            accessibilityState={{ disabled: !texto.trim() || enviando }}
            disabled={!texto.trim() || enviando}
            onPress={() => void enviar()}
            style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: cores.destaque, alignItems: 'center', justifyContent: 'center', opacity: !texto.trim() || enviando ? 0.5 : 1 }}
          >
            <Ionicons name="send" size={20} color="#1c1c1c" />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
