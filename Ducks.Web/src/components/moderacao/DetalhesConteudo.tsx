import { NOME_DIFICULDADE, SeloStatus } from '@/components/ui/Selo';
import { urlSegura } from '@/lib/formatacao';
import type { TipoConteudo } from '@/types/api';

type Dados = Record<string, unknown>;
const texto = (v: unknown) => (typeof v === 'string' ? v : v == null ? '' : String(v));
const lista = (v: unknown) => (Array.isArray(v) ? (v as Dados[]) : []);

/** Mostra o conteúdo em revisão como o aluno vai ver (cada tipo tem um formato na API). */
export function DetalhesConteudo({ tipo, detalhes }: { tipo: TipoConteudo; detalhes: Dados }) {
  if (tipo === 'TRILHA')
    return (
      <>
        <p className="conteudo-aula">{texto(detalhes.descricao) || 'Sem descrição.'}</p>
        <h3 style={{ fontSize: '1rem', marginTop: 18 }}>Módulos</h3>
        {lista(detalhes.modulos).length ? (
          <ol style={{ paddingLeft: 20, lineHeight: 1.9 }}>
            {lista(detalhes.modulos).map((m) => (
              <li key={texto(m.moduloID)}>
                {texto(m.titulo)} <SeloStatus status={texto(m.status)} /> <span className="muted">· {lista(m.aulas).length} aula(s)</span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="muted">A trilha ainda não tem módulos.</p>
        )}
      </>
    );

  if (tipo === 'MODULO')
    return (
      <>
        <p className="conteudo-aula">{texto(detalhes.descricao) || 'Sem descrição.'}</p>
        <h3 style={{ fontSize: '1rem', marginTop: 18 }}>Aulas</h3>
        {lista(detalhes.aulas).length ? (
          <ol style={{ paddingLeft: 20, lineHeight: 1.9 }}>
            {lista(detalhes.aulas).map((a) => (
              <li key={texto(a.aulaID)}>
                {texto(a.titulo)} <SeloStatus status={texto(a.status)} />
              </li>
            ))}
          </ol>
        ) : (
          <p className="muted">O módulo ainda não tem aulas.</p>
        )}
      </>
    );

  if (tipo === 'AULA') {
    const link = urlSegura(texto(detalhes.urlConteudo));
    return (
      <>
        {link && (
          <p>
            <a href={link} target="_blank" rel="noopener noreferrer" className="link-externo">
              <i className="ri-external-link-line" aria-hidden="true" /> Abrir material da aula <span className="sr-only">(abre em nova aba)</span>
            </a>
          </p>
        )}
        <div className="conteudo-aula" style={{ marginTop: 12 }}>
          {texto(detalhes.conteudo) || <span className="muted">Sem texto; a aula usa só o link acima.</span>}
        </div>
      </>
    );
  }

  if (tipo === 'QUESTAO')
    return (
      <>
        <p className="prova-enunciado" style={{ marginTop: 0 }}>
          {texto(detalhes.enunciado)}
        </p>
        <p className="muted">
          {texto(detalhes.tipoQuestao) === 'VERDADEIRO_FALSO' ? 'Verdadeiro ou falso' : 'Múltipla escolha'} · {NOME_DIFICULDADE[texto(detalhes.nivelDificuldade)] ?? texto(detalhes.nivelDificuldade)} · peso {texto(detalhes.peso)}
          {texto(detalhes.assunto) && ` · ${texto(detalhes.assunto)}`}
          {texto(detalhes.tags) && ` · tags: ${texto(detalhes.tags)}`}
        </p>
        {lista(detalhes.alternativas).map((a, i) => {
          const certa = a.ehCorreta === true;
          return (
            <div key={texto(a.alternativaID)} className={`option${certa ? ' correct' : ''}`} style={{ cursor: 'default' }}>
              <strong>{String.fromCharCode(65 + i)})</strong> {texto(a.textoAlternativa)}
              {certa && (
                <strong style={{ display: 'block', marginTop: 4 }}>
                  <i className="ri-check-line" aria-hidden="true" /> Gabarito
                </strong>
              )}
              {texto(a.explicacao) && <small style={{ display: 'block', marginTop: 4 }}>{texto(a.explicacao)}</small>}
            </div>
          );
        })}
        {texto(detalhes.explicacao) && (
          <p style={{ marginTop: 12 }}>
            <strong>Explicação geral:</strong> {texto(detalhes.explicacao)}
          </p>
        )}
      </>
    );

  return (
    <>
      <p className="conteudo-aula">{texto(detalhes.descricao) || 'Sem descrição.'}</p>
      <p className="muted" style={{ marginTop: 8 }}>
        Tempo: {detalhes.tempoLimiteMinutos ? `${texto(detalhes.tempoLimiteMinutos)} min` : 'livre'} · Tentativas: {texto(detalhes.maxTentativas) || 'ilimitadas'} · Aprovação: {texto(detalhes.notaMinimaAprovacao)}% · {texto(detalhes.recompensaXP)} XP
      </p>
      <h3 style={{ fontSize: '1rem', marginTop: 18 }}>Questões</h3>
      {lista(detalhes.questoes).length ? (
        <ol style={{ paddingLeft: 20, lineHeight: 1.8 }}>
          {lista(detalhes.questoes).map((q) => (
            <li key={texto(q.questaoID)}>
              {texto(q.enunciado)} <SeloStatus status={texto(q.status)} />
            </li>
          ))}
        </ol>
      ) : (
        <p className="muted">O simulado não tem questões.</p>
      )}
    </>
  );
}
