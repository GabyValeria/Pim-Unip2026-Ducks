import { useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { LayoutAuth } from '../../components/LayoutAuth';
import { Aviso, Botao, Campo, Mascote, Texto } from '../../components/ui';
import { authApi } from '../../lib/endpoints';
import { textoDoErro } from '../../lib/erros';
import { regras } from '../../lib/validacao';

/** Tela 3 (Esqueci a senha): e-mail -> POST /api/auth/esqueci-senha -> "Enviamos um link". */
export default function EsqueciSenha() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [erroCampo, setErroCampo] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [enviado, setEnviado] = useState(false);

  async function enviar() {
    const e = regras.email(email);
    setErroCampo(e);
    if (e) return;
    setErro(null);
    setEnviando(true);
    try {
      await authApi.esqueciSenha(email.trim());
      setEnviado(true);
    } catch (err) {
      setErro(textoDoErro(err));
    } finally {
      setEnviando(false);
    }
  }

  if (enviado)
    return (
      <LayoutAuth titulo="Enviamos um link" voltar topo={<View style={{ alignItems: 'center' }}><Mascote tamanho={120} fundo="roxo" /></View>}>
        <Texto testID="esqueci-enviado">
          Se o e-mail {email.trim()} estiver cadastrado, você vai receber as instruções para criar uma senha nova. Confira também a caixa de spam.
        </Texto>
        <Texto variante="fraco">O link vale por pouco tempo. Ao tocar nele no celular, o app abre direto na tela de nova senha.</Texto>
        <Botao titulo="Voltar para o login" aoTocar={() => router.replace('/login')} />
        <Botao titulo="Enviar de novo" tipo="contorno" aoTocar={() => setEnviado(false)} />
      </LayoutAuth>
    );

  return (
    <LayoutAuth titulo="Recuperar senha" subtitulo="Informe o e-mail da sua conta e enviaremos um link para criar uma senha nova." voltar>
      <Campo
        rotulo="E-mail"
        icone="mail-outline"
        placeholder="seu@email.com"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        erro={erroCampo}
        onSubmitEditing={enviar}
        testID="esqueci-email"
      />
      <Aviso texto={erro} />
      <Botao titulo="Enviar link" aoTocar={enviar} carregando={enviando} testID="esqueci-enviar" />
    </LayoutAuth>
  );
}
