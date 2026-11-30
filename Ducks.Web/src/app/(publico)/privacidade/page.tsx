import type { Metadata } from 'next';
import Link from 'next/link';
import { AvisoPendencia, ContatoPrivacidade, NomeControlador } from '@/components/inicio/DadosControlador';
import { VERSAO_POLITICA } from '@/lib/consentimento';
import { data } from '@/lib/formatacao';

export const metadata: Metadata = { title: 'Política de Privacidade' };

export default function Privacidade() {
  return (
    <div className="container pagina-publica texto-legal">
      <h1>Política de Privacidade</h1>
      <p className="muted">Versão de {data(VERSAO_POLITICA)} · Lei Geral de Proteção de Dados Pessoais (Lei nº 13.709/2018)</p>
      <AvisoPendencia />

      <h2>1. Quem trata os seus dados</h2>
      <p>
        O controlador dos dados pessoais tratados na plataforma Ducks é <NomeControlador />. Dúvidas, pedidos e reclamações sobre dados pessoais podem ser
        enviados ao encarregado (DPO) pelo contato: <ContatoPrivacidade />.
      </p>

      <h2>2. Quais dados coletamos e para quê</h2>
      <div className="tabela-rolagem" role="region" aria-label="Dados tratados e finalidades" tabIndex={0}>
      <table className="tabela-simples">
        <thead>
          <tr>
            <th scope="col">Dados</th>
            <th scope="col">Finalidade</th>
            <th scope="col">Base legal (LGPD, art. 7º)</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Nome de usuário, e-mail e senha (guardada só como hash)</td>
            <td>Criar e proteger sua conta, permitir o login e a recuperação de senha</td>
            <td>Execução do serviço solicitado por você (inciso V)</td>
          </tr>
          <tr>
            <td>Perfil de acesso (aluno, curador, moderador ou administrador)</td>
            <td>Mostrar só as funções permitidas ao seu perfil</td>
            <td>Execução do serviço (inciso V)</td>
          </tr>
          <tr>
            <td>Matrículas, aulas concluídas, respostas e notas de simulados, XP, níveis, desafios e conquistas</td>
            <td>Registrar seu progresso, corrigir provas, calcular recompensas e mostrar seu desempenho</td>
            <td>Execução do serviço (inciso V)</td>
          </tr>
          <tr>
            <td>Mensagens enviadas ao Duck Bot</td>
            <td>Responder às suas dúvidas e manter o histórico da conversa</td>
            <td>Execução do serviço (inciso V)</td>
          </tr>
          <tr>
            <td>Registros de segurança: sessões (com o tipo de navegador), tentativas de acesso e ações administrativas</td>
            <td>Proteger contas, evitar abusos e auditar alterações feitas pela equipe</td>
            <td>Legítimo interesse e segurança (inciso IX)</td>
          </tr>
          <tr>
            <td>Dados de navegação anônimos (páginas visitadas, ações gerais), só se você permitir</td>
            <td>Entender o uso da plataforma e melhorar a experiência (Google Analytics 4)</td>
            <td>Consentimento (inciso I), que pode ser revogado a qualquer momento</td>
          </tr>
        </tbody>
      </table>
      </div>
      <p>Não coletamos dados sensíveis (art. 5º, II) e não usamos seus dados para publicidade.</p>

      <h2>3. Com quem compartilhamos</h2>
      <ul>
        <li>
          <strong>Hospedagem e banco de dados:</strong> os dados ficam no servidor e no banco SQL Server usados pela equipe do projeto (por exemplo, Microsoft
          Azure).
        </li>
        <li>
          <strong>Inteligência artificial (Duck Bot):</strong> o texto das perguntas e o trecho recente da conversa são enviados à OpenAI para gerar a
          resposta. Não envie dados pessoais nas perguntas. Esse envio pode envolver transferência internacional (art. 33).
        </li>
        <li>
          <strong>E-mail:</strong> o serviço de envio de e-mails recebe seu endereço para mandar o link de recuperação de senha.
        </li>
        <li>
          <strong>Google Analytics:</strong> somente se você aceitar os cookies de análise. Não enviamos nome, e-mail ou identificador da sua conta.
        </li>
      </ul>

      <h2>4. Por quanto tempo guardamos</h2>
      <ul>
        <li>Dados da conta e do histórico de estudos: enquanto a conta existir. Você pode desativá-la em Perfil e Configurações.</li>
        <li>Sessão: o acesso dura 15 minutos e é renovado automaticamente por até 14 dias, enquanto você não sair.</li>
        <li>Links de recuperação de senha: valem por até 30 minutos e só uma vez.</li>
        <li>Cookies de análise: até 2 anos, ou até você revogar o consentimento.</li>
      </ul>

      <h2>5. Seus direitos (LGPD, art. 18)</h2>
      <p>Você pode, a qualquer momento:</p>
      <ul>
        <li>confirmar se tratamos seus dados e acessá-los: em <Link href="/perfil">Perfil e Configurações</Link> há o botão “Baixar meus dados”;</li>
        <li>corrigir dados incompletos ou desatualizados (por exemplo, o nome exibido, também no Perfil);</li>
        <li>pedir a portabilidade dos dados (o arquivo baixado no Perfil está em formato aberto, JSON);</li>
        <li>revogar o consentimento dado para os cookies de análise, em “Preferências de cookies”, no rodapé;</li>
        <li>pedir a anonimização, o bloqueio ou a eliminação de dados desnecessários, e a eliminação da conta, pelo contato do encarregado;</li>
        <li>saber com quem compartilhamos seus dados (item 3) e apresentar reclamação à Autoridade Nacional de Proteção de Dados (ANPD).</li>
      </ul>

      <h2>6. Segurança</h2>
      <p>
        Senhas são guardadas apenas como hash (nunca em texto), a comunicação deve usar HTTPS, a sessão usa cookies HttpOnly que o JavaScript não lê, os
        links de recuperação são de uso único e todas as permissões são conferidas pelo servidor. Nenhum sistema é 100% imune; em caso de incidente
        relevante, os titulares e a ANPD serão comunicados conforme o art. 48.
      </p>

      <h2>7. Crianças e adolescentes</h2>
      <p>
        A plataforma é destinada a estudantes. O uso por menores de 18 anos deve contar com o conhecimento dos responsáveis, e o tratamento de dados de
        crianças segue o art. 14 da LGPD.
      </p>

      <h2>8. Cookies</h2>
      <p>
        Explicamos cada cookie na <Link href="/cookies">Política de Cookies</Link>, onde você também pode mudar suas escolhas.
      </p>

      <h2>9. Alterações</h2>
      <p>Se esta política mudar, a data acima será atualizada e o aviso de cookies aparecerá de novo para você confirmar suas escolhas.</p>
    </div>
  );
}
