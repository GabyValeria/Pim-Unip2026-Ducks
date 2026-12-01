import * as WebBrowser from 'expo-web-browser';
import { Redirect, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { LayoutAuth } from '../../components/LayoutAuth';
import { SeletorAvatar } from '../../components/SeletorAvatar';
import { SeletorInteresses } from '../../components/SeletorInteresses';
import { Aviso, Botao, CaixaSelecao, Texto } from '../../components/ui';
import { LINKS_LEGAIS } from '../../lib/config';
import { rotas } from '../../lib/endpoints';
import { ApiError, textoDoErro } from '../../lib/erros';
import { requisitar } from '../../lib/http';
import { gravarPerfilLocal, PERFIL_PADRAO, type PerfilLocal } from '../../lib/perfilLocal';
import { rascunhoCadastro } from '../../lib/rascunhoCadastro';
import { useSessao } from '../../lib/sessao';
import { useTema } from '../../lib/tema';
import type { Materia } from '../../lib/tipos';

/**
 * Tela 5 (Cadastro, passo 2): avatar opcional, interesses (matérias) e aceite explícito dos
 * Termos de Uso e da Política de Privacidade. Só aqui o cadastro é enviado à API.
 */
export default function CadastroPasso2() {
  const router = useRouter();
  const { cores } = useTema();
  const { cadastrar } = useSessao();
  const rascunho = rascunhoCadastro.ler();
  const [perfil, setPerfil] = useState<PerfilLocal>(rascunho?.perfil ?? PERFIL_PADRAO);
  const [materias, setMaterias] = useState<Materia[] | null>(null);
  const [materiasDepois, setMateriasDepois] = useState(false);
  const [aceite, setAceite] = useState(false);
  const [erroAceite, setErroAceite] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    // GET /api/educacional/materias exige login na API atual. Sem token responde 401:
    // nesse caso a escolha de interesses aparece logo depois de criar a conta.
    requisitar<Materia[]>(rotas.materias, { autenticada: false, repetir: false })
      .then(setMaterias)
      .catch(() => setMateriasDepois(true));
  }, []);

  if (!rascunho) return <Redirect href="/cadastro" />;

  async function criarConta() {
    if (!rascunho) return;
    if (!aceite) {
      setErroAceite('Para criar a conta, aceite os Termos de Uso e a Política de Privacidade.');
      return;
    }
    setErroAceite(null);
    setErro(null);
    setEnviando(true);
    rascunhoCadastro.definirFinalizando(true);
    try {
      await cadastrar(rascunho.nome, rascunho.email, rascunho.senha);
      await gravarPerfilLocal(perfil);
      rascunhoCadastro.limpar();
      router.replace({ pathname: '/conta-criada', params: materiasDepois ? { interesses: '1' } : {} });
    } catch (err) {
      const msg = textoDoErro(err);
      setErro(err instanceof ApiError && err.status === 409 ? 'Já existe uma conta com este e-mail. Entre ou recupere a senha.' : msg);
      rascunhoCadastro.definir({ ...rascunho, perfil });
      rascunhoCadastro.definirFinalizando(false);
    } finally {
      setEnviando(false);
    }
  }

  const abrir = (url: string) => void WebBrowser.openBrowserAsync(url).catch(() => undefined);

  return (
    <LayoutAuth titulo="Personalize sua jornada" subtitulo="Tudo aqui é opcional, menos o aceite dos termos." etapa="PASSO 2 DE 2" voltar>
      <Texto variante="rotulo">Escolha seu avatar</Texto>
      <SeletorAvatar valor={perfil.avatar} aoMudar={(avatar) => setPerfil((p) => ({ ...p, avatar }))} />
      <Texto variante="rotulo">Meus interesses</Texto>
      {materias ? (
        <SeletorInteresses materias={materias} selecionadas={perfil.interesses} aoMudar={(interesses) => setPerfil((p) => ({ ...p, interesses }))} />
      ) : materiasDepois ? (
        <Texto variante="fraco">Você escolhe as matérias de interesse logo depois de criar a conta.</Texto>
      ) : (
        <ActivityIndicator color={cores.primaria} />
      )}
      <View style={{ gap: 4 }}>
        <CaixaSelecao marcado={aceite} aoTrocar={setAceite} testID="cadastro-aceite">
          <Texto>
            Li e aceito os{' '}
            <Texto variante="rotulo" cor={cores.primaria}>
              Termos de Uso
            </Texto>{' '}
            e a{' '}
            <Texto variante="rotulo" cor={cores.primaria}>
              Política de Privacidade
            </Texto>{' '}
            do Ducks.
          </Texto>
        </CaixaSelecao>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
          <Botao titulo="Ler os Termos de Uso" tipo="texto" compacto aoTocar={() => abrir(LINKS_LEGAIS.termos)} />
          <Botao titulo="Ler a Política de Privacidade" tipo="texto" compacto aoTocar={() => abrir(LINKS_LEGAIS.privacidade)} />
        </View>
        {!!erroAceite && <Aviso texto={erroAceite} testID="erro-aceite" />}
      </View>
      <Texto variante="fraco">
        Usamos seu nome e e-mail para criar a conta e acompanhar seu progresso. O avatar e os interesses ficam só neste aparelho.
      </Texto>
      <Aviso texto={erro} testID="cadastro-erro" />
      <Botao titulo="Criar conta" aoTocar={criarConta} carregando={enviando} testID="cadastro-criar" />
    </LayoutAuth>
  );
}
