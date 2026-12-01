import { useState } from 'react';
import { Aviso, Botao, CaixaSelecao, Campo, Cartao, Mascote, ModalConfirmar, Tela, Texto } from '../components/ui';
import { contaApi } from '../lib/endpoints';
import { ApiError, textoDoErro } from '../lib/erros';
import { useSessao } from '../lib/sessao';

/** Desativar conta: confirma a senha (POST /api/conta/desativar), encerra a sessão e limpa tudo do aparelho. */
export default function DesativarConta() {
  const { encerrarLocal } = useSessao();
  const [senha, setSenha] = useState('');
  const [ciente, setCiente] = useState(false);
  const [erroSenha, setErroSenha] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [confirmar, setConfirmar] = useState(false);
  const [enviando, setEnviando] = useState(false);

  function pedirConfirmacao() {
    setErro(null);
    setErroSenha(senha ? null : 'Digite sua senha para confirmar.');
    if (!senha) return;
    if (!ciente) {
      setErro('Marque que você entendeu o que acontece com a conta.');
      return;
    }
    setConfirmar(true);
  }

  async function desativar() {
    setEnviando(true);
    try {
      await contaApi.desativar(senha);
      setConfirmar(false);
      // A API já revogou as sessões: só limpa o aparelho.
      await encerrarLocal('Sua conta foi desativada. Obrigado por estudar com o Ducks.');
    } catch (e) {
      setConfirmar(false);
      if (e instanceof ApiError && e.status === 400) setErroSenha(e.message);
      else setErro(textoDoErro(e));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Tela testID="tela-desativar">
      <Cartao estilo={{ alignItems: 'center' }}>
        <Mascote tamanho={90} fundo="azul" />
        <Texto variante="titulo" centro>
          Que pena ver você ir
        </Texto>
        <Texto centro>Ao desativar, você não consegue mais entrar com esta conta e todas as sessões são encerradas. Seus registros acadêmicos ficam guardados.</Texto>
      </Cartao>
      <Campo rotulo="Sua senha" icone="lock-closed-outline" value={senha} onChangeText={setSenha} senha erro={erroSenha} testID="desativar-senha" />
      <CaixaSelecao marcado={ciente} aoTrocar={setCiente} testID="desativar-ciente">
        <Texto>Entendi que a conta será desativada e que preciso pedir ao administrador para reativar ou excluir definitivamente.</Texto>
      </CaixaSelecao>
      <Aviso texto={erro} />
      <Botao titulo="Desativar conta" tipo="perigo" icone="trash-outline" aoTocar={pedirConfirmacao} testID="desativar-confirmar" />
      <ModalConfirmar
        visivel={confirmar}
        titulo="Desativar conta agora?"
        texto="Esta ação encerra seu acesso imediatamente."
        confirmar="Sim, desativar"
        cancelar="Cancelar"
        perigo
        carregando={enviando}
        aoConfirmar={desativar}
        aoCancelar={() => setConfirmar(false)}
      />
    </Tela>
  );
}
