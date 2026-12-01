import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SeletorInteresses } from '../components/SeletorInteresses';
import { Botao, Cartao, Mascote, Texto } from '../components/ui';
import { alunoApi } from '../lib/endpoints';
import { gravarPerfilLocal, lerPerfilLocal } from '../lib/perfilLocal';
import { rascunhoCadastro } from '../lib/rascunhoCadastro';
import { useSessao } from '../lib/sessao';
import { useTema } from '../lib/tema';
import type { Materia } from '../lib/tipos';

/** Tela 6 (Conta criada): sucesso com o mascote e botão "Entrar". */
export default function ContaCriada() {
  const { interesses } = useLocalSearchParams<{ interesses?: string }>();
  const { usuario } = useSessao();
  const { cores } = useTema();
  const router = useRouter();
  const [materias, setMaterias] = useState<Materia[] | null>(null);
  const [selecionadas, setSelecionadas] = useState<number[]>([]);

  useEffect(() => {
    rascunhoCadastro.definirFinalizando(false);
    if (interesses === '1') alunoApi.materias().then(setMaterias).catch(() => setMaterias(null));
  }, [interesses]);

  async function entrar() {
    if (selecionadas.length) {
      const perfil = await lerPerfilLocal();
      await gravarPerfilLocal({ ...perfil, interesses: selecionadas });
    }
    router.replace('/inicio');
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: cores.fundo }}>
      <View style={{ flex: 1, padding: 24, justifyContent: 'center', gap: 20 }} testID="conta-criada">
        <View style={{ alignItems: 'center', gap: 16 }}>
          <Mascote tamanho={150} fundo="azul" />
          <Texto variante="tituloGrande" centro>
            Conta criada com sucesso!
          </Texto>
          <Texto centro>
            {usuario?.nome ? `Bem-vindo ao Ducks, ${usuario.nome.split(' ')[0]}!` : 'Bem-vindo ao Ducks!'} Prepare-se para aprender, praticar e ganhar XP.
          </Texto>
        </View>
        {materias && materias.length > 0 && (
          <Cartao>
            <Texto variante="subtitulo">Quais matérias te interessam?</Texto>
            <Texto variante="fraco">Opcional. Usamos isso para ordenar as recomendações.</Texto>
            <SeletorInteresses materias={materias} selecionadas={selecionadas} aoMudar={setSelecionadas} />
          </Cartao>
        )}
        <Botao titulo="Entrar" icone="arrow-forward" aoTocar={entrar} testID="conta-criada-entrar" />
      </View>
    </SafeAreaView>
  );
}
