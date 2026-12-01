import { usePreventRemove, useNavigation } from 'expo-router';
import { useState } from 'react';
import { ModalConfirmar } from './ui';

/**
 * Tela 13 (Modal de sair): ao voltar durante uma aula ou prova (botão do cabeçalho, botão físico
 * do Android ou gesto), pergunta "Sair da atividade? Seu progresso fica salvo".
 */
export function ConfirmarSaida({ ativo }: { ativo: boolean }) {
  const navigation = useNavigation();
  const [acao, setAcao] = useState<Parameters<typeof navigation.dispatch>[0] | null>(null);

  usePreventRemove(ativo, ({ data }) => setAcao(data.action));

  return (
    <ModalConfirmar
      visivel={!!acao}
      titulo="Sair da atividade?"
      texto="Seu progresso fica salvo."
      confirmar="Continuar a atividade"
      cancelar="Sair"
      aoConfirmar={() => setAcao(null)}
      aoFechar={() => setAcao(null)}
      aoCancelar={() => {
        const a = acao;
        setAcao(null);
        if (a) navigation.dispatch(a);
      }}
    />
  );
}
