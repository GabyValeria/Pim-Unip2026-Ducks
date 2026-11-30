import Link from 'next/link';
import Image from 'next/image';
import { AcoesInicio } from '@/components/inicio/AcoesInicio';

/** Página inicial (HOME): o site abre aqui, não no login. Textos e visual do index.html original. */
export default function Inicio() {
  return (
    <>
      <section className="hero">
        <div className="container hero-wrapper">
          <div className="hero-text">
            <h1>Aprenda de forma moderna, intuitiva e inteligente.</h1>
            <p>
              Uma plataforma educacional moderna inspirada nas melhores experiências SaaS, oferecendo acompanhamento de desempenho, desafios interativos e
              evolução gamificada.
            </p>
            <AcoesInicio />
          </div>
          <div className="hero-visual" aria-hidden="true">
            <div className="hero-stage">
              <div className="hero-stage-arte">
                <Image src="/assets/patofundoroxo.png" alt="" width={520} height={520} priority sizes="(max-width: 900px) 80vw, 480px" />
              </div>
              <div className="hero-chip chip-xp">
                <span className="hero-chip-icone chip-ouro">
                  <i className="ri-flashlight-fill" />
                </span>
                <span>
                  <strong>+50 XP</strong>
                  <small>Simulado concluído</small>
                </span>
              </div>
              <div className="hero-chip chip-nivel">
                <span className="hero-chip-icone chip-roxo">
                  <i className="ri-medal-fill" />
                </span>
                <span>
                  <strong>Nível 3</strong>
                  <small>
                    <span className="chip-barra">
                      <span />
                    </span>
                  </small>
                </span>
              </div>
              <div className="hero-chip chip-conquista">
                <span className="hero-chip-icone chip-ouro">
                  <i className="ri-trophy-fill" />
                </span>
                <span>
                  <strong>Nova conquista!</strong>
                  <small>Explorador Focado</small>
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="funcionalidades">
        <div className="container">
          <h2>Funcionalidades da Plataforma</h2>
          <div className="features-grid">
            <article className="card">
              <div className="feature-icon">
                <i className="ri-bar-chart-box-fill" aria-hidden="true" />
              </div>
              <h3>Dashboard Inteligente</h3>
              <p>Visualize seu progresso, desempenho e metas em tempo real.</p>
            </article>
            <article className="card">
              <div className="feature-icon">
                <i className="ri-focus-3-fill" aria-hidden="true" />
              </div>
              <h3>Gamificação</h3>
              <p>Ganhe XP, conquiste medalhas e complete desafios enquanto estuda.</p>
            </article>
            <article className="card">
              <div className="feature-icon">
                <i className="ri-flashlight-fill" aria-hidden="true" />
              </div>
              <h3>Performance</h3>
              <p>Interface rápida e responsiva para qualquer dispositivo.</p>
            </article>
            <article className="card">
              <div className="feature-icon">
                <i className="ri-file-list-3-fill" aria-hidden="true" />
              </div>
              <h3>Provas e Simulados</h3>
              <p>Responda simulados com correção automática, nota e explicação de cada questão.</p>
            </article>
            <article className="card">
              <div className="feature-icon">
                <i className="ri-robot-2-fill" aria-hidden="true" />
              </div>
              <h3>Duck Bot</h3>
              <p>Tire dúvidas sobre as aulas com o assistente de estudos com inteligência artificial.</p>
            </article>
            <article className="card">
              <div className="feature-icon">
                <i className="ri-shield-check-fill" aria-hidden="true" />
              </div>
              <h3>Conteúdo revisado</h3>
              <p>Toda trilha, aula e questão passa por curadoria e moderação antes de ser publicada.</p>
            </article>
          </div>
        </div>
      </section>

      <section id="como-funciona">
        <div className="container">
          <h2>Como Funciona</h2>
          <div className="steps">
            <article className="card">
              <div className="step-number">1</div>
              <h3>Crie sua conta</h3>
              <p>Cadastre-se e escolha as trilhas de aprendizado que quer seguir.</p>
            </article>
            <article className="card">
              <div className="step-number">2</div>
              <h3>Participe dos desafios</h3>
              <p>Realize aulas, simulados e desafios para aplicar o conhecimento.</p>
            </article>
            <article className="card">
              <div className="step-number">3</div>
              <h3>Evolua diariamente</h3>
              <p>Acompanhe XP, nível, notas e conquistas no seu painel.</p>
            </article>
          </div>
        </div>
      </section>

      <section id="perfis" style={{ paddingTop: 0 }}>
        <div className="container">
          <h2>Uma plataforma, quatro perfis</h2>
          <div className="features-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))' }}>
            {[
              { icone: 'ri-graduation-cap-fill', titulo: 'Aluno', texto: 'Estuda nas trilhas, faz provas, acompanha o desempenho e ganha conquistas.' },
              { icone: 'ri-quill-pen-fill', titulo: 'Curador', texto: 'Cria e organiza trilhas, módulos, aulas, questões e simulados.' },
              { icone: 'ri-shield-user-fill', titulo: 'Moderador', texto: 'Revisa o conteúdo enviado e aprova, pede correções ou remove.' },
              { icone: 'ri-admin-fill', titulo: 'Administrador', texto: 'Gerencia usuários, perfis, gamificação, configurações e relatórios.' }
            ].map((p) => (
              <article className="card" key={p.titulo}>
                <div className="feature-icon">
                  <i className={p.icone} aria-hidden="true" />
                </div>
                <h3>{p.titulo}</h3>
                <p>{p.texto}</p>
              </article>
            ))}
          </div>
          <div className="hero-buttons" style={{ marginTop: 36 }}>
            <Link className="btn btn-primary" href="/login">
              Login do aluno
            </Link>
            <Link className="btn btn-outline" href="/login/equipe">
              Acesso administrativo
            </Link>
          </div>
        </div>
      </section>

      <section style={{ paddingTop: 0 }}>
        <div className="container hero-wrapper">
          <Image src="/assets/patofundoroxo.png" alt="Mascote pato do Ducks" width={520} height={520} className="hero-duck" style={{ width: '100%', height: 'auto', maxWidth: 420 }} />
          <div className="hero-text">
            <h2 style={{ fontSize: '2.2rem', marginBottom: 16 }}>Pronto para começar?</h2>
            <p>Crie sua conta gratuita de aluno e comece pela primeira trilha hoje mesmo.</p>
            <div className="hero-buttons">
              <Link className="btn btn-primary" href="/cadastro">
                Criar minha conta
              </Link>
              <Link className="btn btn-outline" href="/sobre">
                Conhecer o projeto
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
