import { useRouter } from 'expo-router';
import { useState } from 'react';
import { IndicadorForca } from '../../components/IndicadorForca';
import { LayoutAuth, LinkTexto } from '../../components/LayoutAuth';
import { Botao, Campo } from '../../components/ui';
import { rascunhoCadastro } from '../../lib/rascunhoCadastro';
import { regras, temErros, validar, type Erros } from '../../lib/validacao';

/** Tela 4 (Cadastro, passo 1): nome, e-mail, senha e confirmação. Nada é enviado ainda. */
export default function CadastroPasso1() {
  const router = useRouter();
  const anterior = rascunhoCadastro.ler();
  const [nome, setNome] = useState(anterior?.nome ?? '');
  const [email, setEmail] = useState(anterior?.email ?? '');
  const [senha, setSenha] = useState('');
  const [confirmacao, setConfirmacao] = useState('');
  const [erros, setErros] = useState<Erros<'nome' | 'email' | 'senha' | 'confirmacao'>>({});

  function continuar() {
    const e = validar({
      nome: regras.nome(nome),
      email: regras.email(email),
      senha: regras.senhaNova(senha),
      confirmacao: regras.confirmacao(senha, confirmacao),
    });
    setErros(e);
    if (temErros(e)) return;
    rascunhoCadastro.definir({ ...anterior, nome: nome.trim(), email: email.trim(), senha });
    router.push('/cadastro-interesses');
  }

  return (
    <LayoutAuth titulo="Comece sua jornada" subtitulo="Crie sua conta de aluno em dois passos." etapa="PASSO 1 DE 2" voltar>
      <Campo rotulo="Nome" icone="person-outline" placeholder="Como quer ser chamado" value={nome} onChangeText={setNome} autoComplete="name" autoCapitalize="words" maxLength={100} erro={erros.nome} testID="cadastro-nome" />
      <Campo rotulo="E-mail" icone="mail-outline" placeholder="seu@email.com" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" erro={erros.email} testID="cadastro-email" />
      <Campo rotulo="Senha" icone="lock-closed-outline" placeholder="8 caracteres ou mais" value={senha} onChangeText={setSenha} senha autoComplete="new-password" maxLength={128} erro={erros.senha} testID="cadastro-senha" />
      <IndicadorForca senha={senha} />
      <Campo rotulo="Confirmar senha" icone="lock-closed-outline" placeholder="Repita a senha" value={confirmacao} onChangeText={setConfirmacao} senha maxLength={128} erro={erros.confirmacao} testID="cadastro-confirmacao" />
      <Botao titulo="Continuar" aoTocar={continuar} testID="cadastro-continuar" />
      <LinkTexto texto="Já tem uma conta?" acao="Entrar" aoTocar={() => router.replace('/login')} />
    </LayoutAuth>
  );
}
