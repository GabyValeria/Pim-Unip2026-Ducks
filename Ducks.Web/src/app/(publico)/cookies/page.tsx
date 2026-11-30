import type { Metadata } from 'next';
import { PreferenciasCookies } from '@/components/cookies/PreferenciasCookies';

export const metadata: Metadata = { title: 'Política e preferências de cookies' };

export default function Cookies() {
  return (
    <div className="container pagina-publica texto-legal">
      <h1>Cookies e preferências</h1>
      <p>
        Cookies são pequenos arquivos guardados pelo navegador. O Ducks usa o mínimo necessário e só ativa os opcionais com a sua permissão, que pode ser
        alterada ou revogada aqui a qualquer momento.
      </p>

      <h2>Cookies e armazenamento usados</h2>
      <div className="tabela-rolagem" role="region" aria-label="Cookies e armazenamento usados" tabIndex={0}>
      <table className="tabela-simples">
        <thead>
          <tr>
            <th scope="col">Nome</th>
            <th scope="col">Categoria</th>
            <th scope="col">Para que serve</th>
            <th scope="col">Duração</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <code>ducks.refresh</code>
            </td>
            <td>Essencial</td>
            <td>Mantém você conectado. Criado pela API, é HttpOnly: nenhum script da página consegue lê-lo.</td>
            <td>Até 14 dias ou até sair</td>
          </tr>
          <tr>
            <td>
              <code>ducks.csrf</code>
            </td>
            <td>Essencial</td>
            <td>Proteção contra ataques CSRF ao renovar ou encerrar a sessão.</td>
            <td>Até 14 dias</td>
          </tr>
          <tr>
            <td>
              <code>ducks.consentimento</code> (armazenamento local)
            </td>
            <td>Essencial</td>
            <td>Guarda suas escolhas desta página e a data em que foram feitas.</td>
            <td>Até você mudar ou limpar o navegador</td>
          </tr>
          <tr>
            <td>
              <code>ducks.sessao</code> e <code>ducks.tema</code> (armazenamento local)
            </td>
            <td>Essencial / preferência</td>
            <td>Indicam se há uma sessão para restaurar ao recarregar a página e se você prefere o modo escuro. Não guardam dados pessoais.</td>
            <td>Até sair ou mudar a preferência</td>
          </tr>
          <tr>
            <td>
              <code>_ga</code>, <code>_ga_*</code>
            </td>
            <td>Análise (opcional)</td>
            <td>Google Analytics 4: estatísticas de visitas sem identificar sua conta. Só depois do seu consentimento.</td>
            <td>Até 2 anos</td>
          </tr>
        </tbody>
      </table>
      </div>

      <h2>Suas escolhas</h2>
      <div className="card">
        <PreferenciasCookies />
      </div>
    </div>
  );
}
