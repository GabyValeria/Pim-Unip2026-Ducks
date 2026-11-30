import type { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';

export const metadata: Metadata = { title: 'Sobre o projeto' };

/** Página institucional: o que é o Ducks, para quem é e como a plataforma foi construída. */
export default function Sobre() {
  return (
    <div className="container pagina-publica">
      <div className="hero-wrapper" style={{ alignItems: 'start' }}>
        <div className="hero-text">
          <h1>Sobre o Ducks</h1>
          <p>
            O Ducks é uma plataforma educacional gamificada. O aluno estuda por trilhas de aprendizagem, divididas em módulos e aulas, pratica com
            simulados corrigidos na hora e acompanha a própria evolução com XP, níveis, desafios e conquistas.
          </p>
          <p>
            O projeto foi desenvolvido como Projeto Integrado Multidisciplinar (PIM IV) do curso de Análise e Desenvolvimento de Sistemas da UNIP, em 2026,
            e reúne um site Web, um aplicativo administrativo para Desktop, um aplicativo Mobile e uma API central com inteligência artificial.
          </p>
        </div>
        <Image src="/assets/patofundoazul.png" alt="Mascote pato do Ducks com fundo azul" width={420} height={420} className="hero-duck" style={{ width: '100%', height: 'auto', maxWidth: 380 }} />
      </div>

      <h2>Como o conteúdo chega ao aluno</h2>
      <div className="steps" style={{ marginTop: 20 }}>
        <article className="card">
          <div className="step-number">1</div>
          <h3>Curadoria</h3>
          <p>O curador cria trilhas, módulos, aulas, questões e simulados e envia cada item para revisão.</p>
        </article>
        <article className="card">
          <div className="step-number">2</div>
          <h3>Moderação</h3>
          <p>O moderador analisa o material e aprova, pede correções (com justificativa) ou remove do catálogo.</p>
        </article>
        <article className="card">
          <div className="step-number">3</div>
          <h3>Publicação</h3>
          <p>Somente o conteúdo aprovado aparece para os alunos. Todo o histórico de decisões fica registrado.</p>
        </article>
      </div>

      <h2>Tecnologia</h2>
      <div className="features-grid" style={{ marginTop: 20 }}>
        <article className="card">
          <div className="feature-icon">
            <i className="ri-reactjs-line" aria-hidden="true" />
          </div>
          <h3>Site Web</h3>
          <p>Next.js, React e TypeScript, com TanStack Query para os dados da API, acessível e responsivo.</p>
        </article>
        <article className="card">
          <div className="feature-icon">
            <i className="ri-server-line" aria-hidden="true" />
          </div>
          <h3>API</h3>
          <p>ASP.NET Core (.NET 10) com Entity Framework e SQL Server, autenticação JWT e controle de acesso por perfil.</p>
        </article>
        <article className="card">
          <div className="feature-icon">
            <i className="ri-robot-2-line" aria-hidden="true" />
          </div>
          <h3>Duck Bot</h3>
          <p>Assistente de estudos com inteligência artificial integrado à API, com histórico de conversa por aluno.</p>
        </article>
      </div>

      <h2>Privacidade e segurança</h2>
      <p>
        Senhas são guardadas apenas como hash, a sessão usa cookies HttpOnly e todas as permissões são conferidas pela API. Veja a{' '}
        <Link href="/privacidade">Política de Privacidade</Link>, os <Link href="/termos">Termos de Uso</Link> e a{' '}
        <Link href="/cookies">Política de Cookies</Link>.
      </p>
      <div className="hero-buttons" style={{ marginTop: 26 }}>
        <Link className="btn btn-primary" href="/cadastro">
          Criar conta de aluno
        </Link>
        <Link className="btn btn-outline" href="/">
          Voltar ao início
        </Link>
      </div>
    </div>
  );
}
