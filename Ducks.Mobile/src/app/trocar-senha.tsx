import { useState } from 'react';
import { IndicadorForca } from '../components/IndicadorForca';
import { Aviso, Botao, Campo, Tela, Texto } from '../components/ui';
import { contaApi } from '../lib/endpoints';
import { ApiError, textoDoErro } from '../lib/erros';
import { useSessao } from '../lib/sessao';
import { regras, temErros, validar, type Erros } from '../lib/validacao';

/**
 * Trocar senha (PUT /api/conta/senha). A API invalida todas as sessões, então o app limpa
 * os dados locais e volta ao login com um aviso.
 */
export default function TrocarSenha() {
  const { encerrarLocal } = useSessao();
  const [atual, setAtual] = useState('');
  const [nova, setNova] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [erros, setErros] = useState<Erros<'senhaAtual' | 'novaSenha' | 'confirmacao'>>({});
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function salvar() {
    const e = validar({
      senhaAtual: atual ? null : 'Informe a senha atual.',
      novaSenha: regras.senhaNova(nova) ?? (nova === atual ? 'A nova senha deve ser diferente da atual.' : null),
      confirmacao: regras.confirmacao(nova, confirmacao),
    });
    setErros(e);
    if (temErros(e)) return;
    setErro(null);
    setEnviando(true);
    try {
      await contaApi.trocarSenha(atual, nova);
      await encerrarLocal('Senha alterada. Por segurança, entre de novo com a senha nova.');
    } catch (err) {
      if (err instanceof ApiError) {
        setErros(err.camposComErro);
        if (err.status === 400 && /atual/i.test(err.message)) setErros({ senhaAtual: err.message });
        else setErro(err.message);
      } else setErro(textoDoErro(err));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Tela testID="tela-trocar-senha">
      <Texto>Depois de trocar, você sai de todos os aparelhos e entra de novo com a senha nova.</Texto>
      <Campo rotulo="Senha atual" icone="lock-closed-outline" value={atual} onChangeText={setAtual} senha autoComplete="current-password" erro={erros.senhaAtual} testID="senha-atual" />
      <Campo rotulo="Nova senha" icone="lock-closed-outline" value={nova} onChangeText={setNova} senha autoComplete="new-password" maxLength={128} erro={erros.novaSenha} testID="senha-nova" />
      <IndicadorForca senha={nova} />
      <Campo rotulo="Confirmar nova senha" icone="lock-closed-outline" value={confirmacao} onChangeText={setConfirmacao} senha maxLength={128} erro={erros.confirmacao} testID="senha-confirmacao" />
      <Aviso texto={erro} />
      <Botao titulo="Trocar senha" aoTocar={salvar} carregando={enviando} testID="trocar-senha" />
    </Tela>
  );
}
