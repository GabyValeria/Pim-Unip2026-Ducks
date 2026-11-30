import type { Metadata } from 'next';
import Link from 'next/link';
import { AvisoPendencia, ContatoPrivacidade, NomeControlador } from '@/components/inicio/DadosControlador';
import { VERSAO_POLITICA } from '@/lib/consentimento';
import { data } from '@/lib/formatacao';

export const metadata: Metadata = { title: 'Termos de Uso' };

export default function Termos() {
  return (
    <div className="container pagina-publica texto-legal">
      <h1>Termos de Uso</h1>
      <p className="muted">Versão de {data(VERSAO_POLITICA)}</p>
      <AvisoPendencia />

      <h2>1. Aceitação</h2>
      <p>
        Ao criar uma conta ou usar o Ducks, você concorda com estes Termos e com a <Link href="/privacidade">Política de Privacidade</Link>. A plataforma é
        oferecida por <NomeControlador />.
      </p>

      <h2>2. Contas e perfis</h2>
      <ul>
        <li>O cadastro pelo site cria uma conta de aluno. Contas de curador, moderador e administrador são criadas ou liberadas por um administrador.</li>
        <li>Você é responsável por manter sua senha em segredo e por tudo o que for feito com a sua conta. Avise-nos se suspeitar de uso indevido.</li>
        <li>Informe dados verdadeiros. Contas falsas, duplicadas para obter vantagens ou de terceiros podem ser bloqueadas.</li>
      </ul>

      <h2>3. Uso permitido</h2>
      <p>É proibido:</p>
      <ul>
        <li>tentar acessar áreas, dados ou funções que não pertencem ao seu perfil, ou burlar limites e controles de segurança;</li>
        <li>usar robôs ou automações para responder simulados, ganhar XP ou sobrecarregar o serviço;</li>
        <li>publicar conteúdo ilegal, ofensivo, discriminatório, que viole direitos autorais ou que contenha dados pessoais de terceiros;</li>
        <li>enviar ao Duck Bot dados pessoais seus ou de outras pessoas.</li>
      </ul>

      <h2>4. Conteúdo educacional</h2>
      <p>
        O conteúdo é criado por curadores e publicado só depois da aprovação da moderação. Quem cria conteúdo declara ter o direito de usá-lo. A equipe pode
        pedir correções ou remover materiais que não sigam estes Termos, sempre com justificativa registrada.
      </p>

      <h2>5. Gamificação</h2>
      <p>
        XP, níveis, desafios e conquistas são calculados pelo servidor a partir das atividades realizadas e não têm valor financeiro. Pontos obtidos de forma
        irregular podem ser removidos.
      </p>

      <h2>6. Duck Bot</h2>
      <p>
        As respostas do assistente são geradas por inteligência artificial e podem conter erros. Use-as como apoio aos estudos, conferindo com o material
        das aulas.
      </p>

      <h2>7. Disponibilidade</h2>
      <p>
        Buscamos manter a plataforma no ar, mas podem ocorrer interrupções para manutenção ou por falhas técnicas. Este é um projeto acadêmico e pode ser
        alterado ou encerrado.
      </p>

      <h2>8. Encerramento</h2>
      <p>
        Você pode desativar sua conta em <Link href="/perfil">Perfil e Configurações</Link>. Contas que violem estes Termos podem ser bloqueadas por um
        administrador.
      </p>

      <h2>9. Contato</h2>
      <p>
        Dúvidas sobre estes Termos: <ContatoPrivacidade />.
      </p>
    </div>
  );
}
