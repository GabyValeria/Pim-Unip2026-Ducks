import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { LayoutAuth, LinkTexto } from '../../components/LayoutAuth';
import { Aviso, Botao, Campo, Texto } from '../../components/ui';
import { ApiError, textoDoErro } from '../../lib/erros';
import { useSessao } from '../../lib/sessao';
import { useTema } from '../../lib/tema';
import { regras, temErros, validar, type Erros } from '../../lib/validacao';

/**
 * Tela 2 (Login). Login social fica oculto: a API não tem endpoint para isso
 * (decisão pendente registrada no LEIA-ME).
 */
export default function Login() {
  const { entrar, aviso, limparAviso } = useSessao();
  const { cores } = useTema();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erros, setErros] = useState<Erros<'email' | 'senha'>>({});
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function aoEntrar() {
    limparAviso();
    const e = validar({ email: regras.email(email), senha: regras.senhaLogin(senha) });
    setErros(e);
    if (temErros(e)) return;
    setErro(null);
    setEnviando(true);
    try {
      await entrar(email, senha);
      // O layout raiz leva para o Início.
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) setErro('E-mail ou senha incorretos.');
      else setErro(textoDoErro(err));
      if (err instanceof ApiError) setErros(err.camposComErro);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <LayoutAuth titulo="Bem-vindo de volta!" subtitulo="Entre para continuar sua jornada no Ducks.">
      <Aviso texto={aviso} tipo={aviso?.startsWith('Esta área') ? 'erro' : 'info'} testID="aviso-sessao" />
      <Campo
        rotulo="E-mail"
        icone="mail-outline"
        placeholder="seu@email.com"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        textContentType="emailAddress"
        erro={erros.email}
        testID="login-email"
      />
      <Campo
        rotulo="Senha"
        icone="lock-closed-outline"
        placeholder="Sua senha"
        value={senha}
        onChangeText={setSenha}
        senha
        autoComplete="current-password"
        textContentType="password"
        erro={erros.senha}
        onSubmitEditing={aoEntrar}
        returnKeyType="go"
        testID="login-senha"
      />
      <View style={{ alignItems: 'flex-end' }}>
        <Pressable accessibilityRole="link" onPress={() => router.push('/esqueci-senha')} hitSlop={6} style={{ minHeight: 44, justifyContent: 'center' }} testID="link-esqueci">
          <Texto variante="rotulo" cor={cores.primaria}>
            Esqueci a senha
          </Texto>
        </Pressable>
      </View>
      <Aviso texto={erro} testID="login-erro" />
      <Botao titulo="Entrar" aoTocar={aoEntrar} carregando={enviando} testID="login-entrar" />
      <LinkTexto texto="Ainda não tem conta?" acao="Cadastre-se" aoTocar={() => router.push('/cadastro')} testID="link-cadastro" />
    </LayoutAuth>
  );
}
