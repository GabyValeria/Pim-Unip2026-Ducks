/* Renderiza uma tela com os mesmos provedores do app (tema, sessão, resumo e conquistas). */
import { render } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { Text } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ProvedorConquistas } from '../components/Conquistas';
import { ProvedorResumo } from '../lib/resumo';
import { ProvedorSessao, useSessao } from '../lib/sessao';
import { ProvedorTema } from '../lib/tema';

const metricas = { frame: { x: 0, y: 0, width: 360, height: 740 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };

/** Mostra o estado da sessão para o teste conferir (anonimo / logado). */
export function EstadoSessao() {
  const { estado } = useSessao();
  return <Text testID="estado-sessao">{estado}</Text>;
}

export async function renderizar(tela: ReactElement) {
  return render(
    <SafeAreaProvider initialMetrics={metricas}>
      <ProvedorTema>
        <ProvedorSessao>
          <ProvedorResumo ativo={false}>
            <ProvedorConquistas>
              {tela}
              <EstadoSessao />
            </ProvedorConquistas>
          </ProvedorResumo>
        </ProvedorSessao>
      </ProvedorTema>
    </SafeAreaProvider>
  );
}
