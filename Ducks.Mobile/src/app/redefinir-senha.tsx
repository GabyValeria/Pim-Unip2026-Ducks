import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { LayoutAuth } from '../components/LayoutAuth';
import { Aviso, Botao, Campo, Texto } from '../components/ui';
import { authApi } from '../lib/endpoints';
import { ApiError, textoDoErro } from '../lib/erros';
import { useSessao } from '../lib/sessao';
import { regras, temErros, validar, type Erros } from '../lib/validacao';
import { IndicadorForca } from '../components/IndicadorForca';

/**
 * Deep link opcional: ducks://redefinir-senha?token=...
 * POST /api/auth/redefinir-senha encerra todas as sessões; se o aluno estava logado neste aparelho,
 * a sessão local também é limpa e ele entra de novo com a senha nova.
 */
export default function RedefinirSenha() {
  const { token: tokenUrl } = useLocalSearchParams<{ token?: string }>();
  const router = useRouter();
  const { estado, encerrarLocal } = useSessao();
  const [token, setToken] = useState(typeof tokenUrl === 'string' ? tokenUrl : '');
  const [senha, setSenha] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [erros, setErros] = useState<Erros<'token' | 'senha' | 'confirmacao'>>({});
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [pronto, setPronto] = useState(false);

  async function salvar() {
    const e = validar({
      token: token.trim() ? null : 'Cole o código recebido por e-mail.',
      senha: regras.senhaNova(senha),
      confirmacao: regras.confirmacao(senha, confirmacao),
    });
    setErros(e);
    if (temErros(e)) return;
    setErro(null);
    setEnviando(true);
    try {
      await authApi.redefinirSenha(token.trim(), senha);
      if (estado === 'logado') await encerrarLocal('Senha alterada. Entre com a senha nova.');
      setPronto(true);
    } catch (err) {
      setErro(err instanceof ApiError && err.status === 400 ? err.message || 'Link inválido ou vencido. Peça um novo.' : textoDoErro(err));
    } finally {
      setEnviando(false);
    }
  }

  if (pronto)
    return (
      <LayoutAuth titulo="Senha alterada!">
        <Texto>Pronto. Por segurança, todas as sessões abertas foram encerradas. Entre com a senha nova.</Texto>
        <Botao titulo="Ir para o login" aoTocar={() => router.replace('/login')} />
      </LayoutAuth>
    );

  return (
    <LayoutAuth titulo="Criar senha nova" subtitulo="Use de 8 a 128 caracteres." voltar>
      {!tokenUrl && <Campo rotulo="Código do e-mail" icone="key-outline" value={token} onChangeText={setToken} autoCapitalize="none" erro={erros.token} />}
      <Campo rotulo="Nova senha" icone="lock-closed-outline" value={senha} onChangeText={setSenha} senha erro={erros.senha} autoComplete="new-password" />
      <IndicadorForca senha={senha} />
      <Campo rotulo="Confirmar senha" icone="lock-closed-outline" value={confirmacao} onChangeText={setConfirmacao} senha erro={erros.confirmacao} />
      <Aviso texto={erro} />
      <Botao titulo="Salvar senha" aoTocar={salvar} carregando={enviando} />
    </LayoutAuth>
  );
}
