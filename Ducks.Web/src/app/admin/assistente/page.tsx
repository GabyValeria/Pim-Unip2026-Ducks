'use client';

import { useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { adminApi } from '@/lib/api/endpoints';
import { chaves } from '@/lib/chaves';
import { regras, temErros, validar } from '@/lib/validacao';
import { CabecalhoPagina } from '@/components/layout/CabecalhoPagina';
import { CampoArea, CampoTexto } from '@/components/ui/Campo';
import { Alerta } from '@/components/ui/Alerta';
import { ApiError } from '@/lib/api/erros';
import { useAvisos } from '@/contexts/AvisosContext';

const MODELOS = [
  { tarefa: 'Resumir as métricas da plataforma em um parágrafo para a coordenação', usaMetricas: true },
  { tarefa: 'Sugerir 3 novos desafios para aumentar o engajamento dos alunos', usaMetricas: true },
  { tarefa: 'Escrever um aviso curto para os alunos sobre uma nova trilha', usaMetricas: false }
];

/** Assistente de IA do administrador (POST /api/admin/ai/automate). A chave da IA fica só no servidor. */
export default function AssistenteIA() {
  const metricas = useQuery({ queryKey: chaves.admin.metricas, queryFn: adminApi.metricas });
  const avisos = useAvisos();
  const [tarefa, setTarefa] = useState('');
  const [contexto, setContexto] = useState('');
  const [erros, setErros] = useState<Record<string, string | undefined>>({});
  const [resultado, setResultado] = useState<string | null>(null);
  const [falha, setFalha] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  function usarModelo(m: (typeof MODELOS)[number]) {
    setTarefa(m.tarefa);
    if (m.usaMetricas && metricas.data) {
      const d = metricas.data;
      setContexto(
        `Métricas atuais do Ducks: ${d.totalUsuarios} usuários (${d.totalUsuariosAtivos} ativos), ${d.totalTrilhas} trilhas, ${d.totalAulasCadastradas} aulas, ${d.totalXpDistribuido} XP distribuído, ${d.itensPendentesModeracao} itens aguardando moderação.`
      );
    }
  }

  async function enviar(e: FormEvent) {
    e.preventDefault();
    const r = validar({ tarefa: regras.tamanho(tarefa, 1, 500, 'A tarefa'), contexto: regras.tamanho(contexto, 1, 4000, 'O contexto') });
    setErros(r);
    if (temErros(r)) return;
    setEnviando(true);
    setFalha(null);
    setResultado(null);
    try {
      const resposta = await adminApi.assistenteIA(tarefa.trim(), contexto.trim());
      if (resposta.sucesso) setResultado(resposta.resultadoGerado);
      else setFalha(resposta.mensagemErro || 'A IA não conseguiu gerar uma resposta.');
    } catch (erro) {
      setFalha(
        erro instanceof ApiError && erro.status === 503
          ? `${erro.message} Para ativar, o responsável pelo servidor precisa definir a variável OpenAI__ApiKey (veja docs/PENDENCIAS.md).`
          : erro instanceof Error
            ? erro.message
            : 'Não foi possível falar com o assistente.'
      );
    } finally {
      setEnviando(false);
    }
  }

  async function copiar() {
    if (!resultado) return;
    try {
      await navigator.clipboard.writeText(resultado);
      avisos.sucesso('Texto copiado.');
    } catch {
      avisos.erro('Não foi possível copiar. Selecione o texto e copie manualmente.');
    }
  }

  return (
    <>
      <title>Assistente de IA | Ducks</title>
      <CabecalhoPagina titulo="Assistente de IA" descricao="Peça ajuda para redigir textos e analisar dados administrativos." />
      <div className="dashboard-grid">
        <section className="form-card">
          <h2>Nova solicitação</h2>
          <p className="form-dica">Não inclua dados pessoais de alunos (nomes, e-mails) no contexto. O texto é enviado ao provedor de IA configurado no servidor.</p>
          <form onSubmit={enviar} noValidate>
            <CampoTexto rotulo="Tarefa" value={tarefa} onChange={(e) => setTarefa(e.target.value)} erro={erros.tarefa} maxLength={500} />
            <CampoArea rotulo="Contexto" value={contexto} onChange={(e) => setContexto(e.target.value)} erro={erros.contexto} maxLength={4000} rows={7} dica={`${contexto.length}/4000 caracteres`} />
            <button type="submit" className="btn-submit" disabled={enviando} aria-busy={enviando}>
              <i className="ri-sparkling-2-line" aria-hidden="true" /> {enviando ? 'Gerando...' : 'Gerar com IA'}
            </button>
          </form>
        </section>
        <div>
          <section className="activity-card">
            <h2 style={{ fontSize: '1.2rem' }}>Modelos rápidos</h2>
            {MODELOS.map((m) => (
              <button key={m.tarefa} type="button" className="btn-action btn-read" style={{ display: 'block', width: '100%', textAlign: 'left', marginTop: 10 }} onClick={() => usarModelo(m)}>
                {m.tarefa}
              </button>
            ))}
            {MODELOS.some((m) => m.usaMetricas) && <p className="muted" style={{ marginTop: 10 }}>Os modelos de métricas preenchem o contexto com os números reais do painel.</p>}
          </section>
        </div>
      </div>
      <div aria-live="polite" className="secao">
        {falha && <Alerta tipo="erro">{falha}</Alerta>}
        {resultado && (
          <section className="table-card">
            <div className="cabecalho-pagina" style={{ marginBottom: 10 }}>
              <h2 style={{ fontSize: '1.2rem' }}>Resultado</h2>
              <button type="button" className="botao-secundario" onClick={copiar}>
                <i className="ri-file-copy-line" aria-hidden="true" /> Copiar
              </button>
            </div>
            <div className="conteudo-aula">{resultado}</div>
            <p className="muted" style={{ marginTop: 12 }}>
              Texto gerado por IA: revise antes de usar.
            </p>
          </section>
        )}
      </div>
    </>
  );
}
