import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { SeletorAvatar } from '../components/SeletorAvatar';
import { SeletorInteresses } from '../components/SeletorInteresses';
import { Aviso, Botao, Campo, Cartao, Tela, Texto } from '../components/ui';
import { alunoApi, contaApi } from '../lib/endpoints';
import { ApiError, textoDoErro } from '../lib/erros';
import { gravarPerfilLocal, lerPerfilLocal, PERFIL_PADRAO, type PerfilLocal } from '../lib/perfilLocal';
import { sessaoEstado } from '../lib/sessaoEstado';
import type { Materia } from '../lib/tipos';
import { regras } from '../lib/validacao';

/** Editar perfil: nome (PUT /api/conta/perfil) e, no aparelho, avatar e interesses. */
export default function EditarPerfil() {
  const router = useRouter();
  const [nome, setNome] = useState(sessaoEstado.usuario?.nome ?? '');
  const [perfil, setPerfil] = useState<PerfilLocal>(PERFIL_PADRAO);
  const [materias, setMaterias] = useState<Materia[]>([]);
  const [erroNome, setErroNome] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    lerPerfilLocal().then(setPerfil);
    alunoApi.materias().then(setMaterias).catch(() => setMaterias([]));
    contaApi
      .obter()
      .then((c) => setNome(c.nomeUsuario))
      .catch(() => undefined);
  }, []);

  async function salvar() {
    const e = regras.nome(nome);
    setErroNome(e);
    if (e) return;
    setErro(null);
    setSalvando(true);
    try {
      const r = await contaApi.atualizarPerfil(nome.trim());
      sessaoEstado.atualizarNome(r.nomeUsuario);
      await gravarPerfilLocal(perfil);
      router.back();
    } catch (err) {
      if (err instanceof ApiError && err.camposComErro.nomeUsuario) setErroNome(err.camposComErro.nomeUsuario);
      else setErro(textoDoErro(err));
    } finally {
      setSalvando(false);
    }
  }

  return (
    <Tela testID="tela-editar-perfil">
      <Campo rotulo="Nome" icone="person-outline" value={nome} onChangeText={setNome} maxLength={100} autoCapitalize="words" erro={erroNome} testID="editar-nome" />
      <Cartao>
        <Texto variante="rotulo">Avatar</Texto>
        <SeletorAvatar valor={perfil.avatar} aoMudar={(avatar) => setPerfil((p) => ({ ...p, avatar }))} />
        <Texto variante="rotulo">Interesses</Texto>
        {materias.length ? <SeletorInteresses materias={materias} selecionadas={perfil.interesses} aoMudar={(interesses) => setPerfil((p) => ({ ...p, interesses }))} /> : <Texto variante="fraco">Conecte-se para carregar as matérias.</Texto>}
        <Texto variante="fraco">Avatar e interesses ficam guardados só neste aparelho.</Texto>
      </Cartao>
      <Aviso texto={erro} />
      <Botao titulo="Salvar" aoTocar={salvar} carregando={salvando} testID="salvar-perfil" />
    </Tela>
  );
}
