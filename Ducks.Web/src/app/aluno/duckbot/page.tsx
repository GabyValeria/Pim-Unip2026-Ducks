'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useRef, useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { alunoApi, chatApi } from '@/lib/api/endpoints';
import { useAuth } from '@/contexts/AuthContext';
import { registrarEvento } from '@/lib/analytics';

interface Mensagem {
  id: string;
  autor: 'usuario' | 'bot';
  texto: string;
  aviso?: boolean;
}

const SUGESTOES = ['Me explique o conteúdo desta aula', 'Como funciona o XP?', 'Dicas para estudar para o simulado', 'O que é uma trilha?'];
const chaveConversa = (usuarioId?: number | string) => `ducks.duckbot.${usuarioId ?? ''}`;

/** Lê/grava o id da conversa só nesta aba (conveniência; o histórico fica no banco, ligado ao usuário). */
function lerConversa(chave: string) {
  try {
    return sessionStorage.getItem(chave);
  } catch {
    return null;
  }
}
function gravarConversa(chave: string, valor: string | null) {
  try {
    if (valor) sessionStorage.setItem(chave, valor);
    else sessionStorage.removeItem(chave);
  } catch {
    /* armazenamento bloqueado: a conversa continua só na memória */
  }
}

function DuckBot() {
  const { usuario } = useAuth();
  const params = useSearchParams();
  const aulaId = Number(params.get('aula')) || null;
  const moduloId = Number(params.get('modulo')) || null;
  const aula = useQuery({ queryKey: ['aluno', 'aula', aulaId], queryFn: () => alunoApi.aula(aulaId as number), enabled: !!aulaId });
  const chave = chaveConversa(usuario?.id);
  const [conversa, setConversa] = useState<string | null>(null);
  const [mensagens, setMensagens] = useState<Mensagem[]>([]);
  const [texto, setTexto] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [carregandoHistorico, setCarregandoHistorico] = useState(true);
  const lista = useRef<HTMLDivElement>(null);
  const campo = useRef<HTMLInputElement>(null);

  // Recupera a conversa desta aba, se existir
  useEffect(() => {
    if (!usuario) return;
    const salva = lerConversa(chave);
    if (!salva) {
      setCarregandoHistorico(false);
      return;
    }
    setConversa(salva);
    chatApi
      .mensagens(salva)
      .then((itens) =>
        setMensagens(
          itens
            .filter((m) => m.role === 'user' || m.role === 'assistant')
            .map((m) => ({ id: m.messageId, autor: m.role === 'user' ? 'usuario' : 'bot', texto: m.content }))
        )
      )
      .catch(() => {
        gravarConversa(chave, null);
        setConversa(null);
      })
      .finally(() => setCarregandoHistorico(false));
  }, [chave, usuario]);

  useEffect(() => {
    lista.current?.scrollTo({ top: lista.current.scrollHeight, behavior: 'smooth' });
  }, [mensagens, enviando]);

  async function enviar(conteudo: string) {
    const pergunta = conteudo.trim();
    if (!pergunta || enviando) return;
    if (pergunta.length > 4000) {
      setMensagens((m) => [...m, { id: `aviso-${Date.now()}`, autor: 'bot', texto: 'Sua mensagem pode ter no máximo 4.000 caracteres.', aviso: true }]);
      return;
    }
    setTexto('');
    setMensagens((m) => [...m, { id: `u-${Date.now()}`, autor: 'usuario', texto: pergunta }]);
    setEnviando(true);
    try {
      const r = await chatApi.enviar(pergunta, conversa, {
        moduleId: moduloId ? String(moduloId) : aula.data ? String(aula.data.moduloID) : undefined,
        lessonId: aulaId ? String(aulaId) : undefined
      });
      setConversa(r.conversationId);
      gravarConversa(chave, r.conversationId);
      setMensagens((m) => [...m, { id: r.messageId, autor: 'bot', texto: r.answer, aviso: r.fallback }]);
      registrarEvento('duckbot_pergunta', { com_contexto: !!aulaId });
    } catch (e) {
      setMensagens((m) => [
        ...m,
        { id: `erro-${Date.now()}`, autor: 'bot', texto: e instanceof Error ? e.message : 'Não consegui responder agora. Tente de novo em instantes.', aviso: true }
      ]);
    } finally {
      setEnviando(false);
      campo.current?.focus();
    }
  }

  function aoEnviar(e: FormEvent) {
    e.preventDefault();
    enviar(texto);
  }

  function novaConversa() {
    gravarConversa(chave, null);
    setConversa(null);
    setMensagens([]);
    campo.current?.focus();
  }

  return (
    <>
      <title>Duck Bot | Ducks</title>
      <div className="cabecalho-pagina">
        <div>
          <h1>Duck Bot</h1>
          <p>Tire dúvidas sobre as aulas e a plataforma com o assistente do Ducks.</p>
        </div>
        <div className="acoes-linha">
          <button type="button" className="botao-secundario" onClick={novaConversa} disabled={enviando || (!conversa && !mensagens.length)}>
            <i className="ri-add-line" aria-hidden="true" /> Nova conversa
          </button>
        </div>
      </div>

      {aulaId && (
        <p className="alert alert-info" role="status">
          <i className="ri-information-line" aria-hidden="true" />
          <span>
            Conversando sobre a aula{' '}
            {aula.data ? (
              <Link href={`/aluno/aulas/${aulaId}`} style={{ fontWeight: 700 }}>
                {aula.data.titulo}
              </Link>
            ) : (
              `nº ${aulaId}`
            )}
            . O Duck Bot usa o conteúdo dela para responder.
          </span>
        </p>
      )}

      <section className="chat-card" aria-label="Conversa com o Duck Bot">
        <div className="chat-topo">
          <Image src="/assets/OrganicDuck.svg" alt="" width={44} height={44} />
          <div>
            <h2>Duck Bot</h2>
            <small style={{ color: '#fff' }}>Assistente de estudos</small>
          </div>
        </div>
        <div className="chat-mensagens" ref={lista} role="log" aria-live="polite" aria-relevant="additions" tabIndex={0} aria-label="Mensagens">
          {carregandoHistorico ? (
            <p className="muted">Carregando conversa...</p>
          ) : (
            <>
              {!mensagens.length && (
                <div className="msg msg-bot">
                  Olá, {usuario?.nome?.split(' ')[0] ?? 'estudante'}! Eu sou o Duck Bot. Pergunte sobre suas aulas, trilhas ou simulados.
                </div>
              )}
              {mensagens.map((m) => (
                <div key={m.id} className={`msg ${m.autor === 'usuario' ? 'msg-usuario' : 'msg-bot'}`}>
                  <span className="sr-only">{m.autor === 'usuario' ? 'Você disse: ' : 'Duck Bot respondeu: '}</span>
                  {m.texto}
                  {m.aviso && m.autor === 'bot' && (
                    <small className="aviso-reserva">
                      <i className="ri-information-line" aria-hidden="true" /> Resposta automática: o serviço de IA não respondeu nesta vez.
                    </small>
                  )}
                </div>
              ))}
              {enviando && (
                <div className="msg msg-bot" aria-label="Duck Bot está digitando">
                  <i className="ri-more-fill" aria-hidden="true" /> Pensando...
                </div>
              )}
            </>
          )}
        </div>
        {!mensagens.length && !carregandoHistorico && (
          <div className="chat-sugestoes">
            {SUGESTOES.filter((s) => aulaId || !s.includes('desta aula')).map((s) => (
              <button key={s} type="button" onClick={() => enviar(s)} disabled={enviando}>
                {s}
              </button>
            ))}
          </div>
        )}
        <form className="chat-envio" onSubmit={aoEnviar}>
          <label htmlFor="pergunta-duckbot" className="sr-only">
            Sua pergunta
          </label>
          <input
            id="pergunta-duckbot"
            ref={campo}
            type="text"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="Digite sua dúvida..."
            maxLength={4000}
            autoComplete="off"
          />
          <button type="submit" className="botao-primario" disabled={enviando || !texto.trim()} aria-label="Enviar pergunta">
            <i className="ri-send-plane-2-fill" aria-hidden="true" />
          </button>
        </form>
      </section>
      <p className="muted" style={{ marginTop: 12 }}>
        O Duck Bot pode errar. Confira as informações importantes no conteúdo da aula. Não envie dados pessoais na conversa.
      </p>
    </>
  );
}

export default function PaginaDuckBot() {
  return (
    <Suspense>
      <DuckBot />
    </Suspense>
  );
}
