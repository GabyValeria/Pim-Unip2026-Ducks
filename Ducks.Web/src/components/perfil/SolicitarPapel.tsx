'use client';

import { useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { solicitacoesPapelApi, type PapelSolicitavel } from '@/lib/api/solicitacoesPapel';
import { NOME_PAPEL } from '@/lib/papeis';
import { data } from '@/lib/formatacao';
import { useAuth } from '@/contexts/AuthContext';
import { useMutacao } from '@/hooks/useMutacao';
import { Consulta } from '@/components/ui/Estado';
import { CampoSelecao, CampoArea } from '@/components/ui/Campo';

const CHAVE = ['conta', 'solicitacoes-papel'] as const;
const PAPEIS: PapelSolicitavel[] = ['Estudante', 'Curador', 'Moderador', 'Administrador'];
const STATUS: Record<string, string> = { PENDENTE: 'Aguardando análise', APROVADA: 'Aprovado', REJEITADA: 'Recusado' };

/** Seção "Pedir outro perfil" para a tela Perfil e Configurações (vale para qualquer perfil). */
export function SolicitarPapel() {
  const { usuario } = useAuth();
  const minhas = useQuery({ queryKey: CHAVE, queryFn: solicitacoesPapelApi.minhas });
  const opcoes = PAPEIS.filter((p) => !usuario?.papeis?.includes(p));
  const [papel, setPapel] = useState<PapelSolicitavel | ''>('');
  const [mensagem, setMensagem] = useState('');
  const escolhido = (papel || opcoes[0] || '') as PapelSolicitavel | '';

  const enviar = useMutacao((p: PapelSolicitavel) => solicitacoesPapelApi.solicitar(p, mensagem), {
    sucesso: 'Pedido enviado. Um administrador vai analisar.',
    invalidar: [[...CHAVE]],
    aoConcluir: () => setMensagem('')
  });

  function aoEnviar(e: FormEvent) {
    e.preventDefault();
    if (escolhido) enviar.mutate(escolhido);
  }

  return (
    <section className="setting-section" aria-labelledby="titulo-pedir-papel">
      <h2 id="titulo-pedir-papel" style={{ fontSize: '1.2rem', marginBottom: 8 }}>
        Pedir outro perfil
      </h2>
      <p className="config-nota" style={{ marginBottom: 14 }}>
        Quer atuar como Curador, Moderador, Administrador ou Aluno? Envie um pedido e um administrador vai analisar. Se for aprovado, entre de novo para o novo perfil valer.
      </p>
      <Consulta consulta={minhas}>
        {(lista) => {
          const pendente = lista.find((s) => s.status === 'PENDENTE');
          return (
            <>
              {pendente ? (
                <p role="status">
                  <strong>Pedido em análise:</strong> {NOME_PAPEL[pendente.papelSolicitado] ?? pendente.papelSolicitado}, enviado em {data(pendente.criadoEm)}.
                </p>
              ) : (
                <form onSubmit={aoEnviar} noValidate>
                  <CampoSelecao rotulo="Perfil desejado" value={escolhido} onChange={(e) => setPapel(e.target.value as PapelSolicitavel)}>
                    {opcoes.map((p) => (
                      <option key={p} value={p}>
                        {NOME_PAPEL[p]}
                      </option>
                    ))}
                  </CampoSelecao>
                  <CampoArea rotulo="Por que você quer este perfil? (opcional)" value={mensagem} onChange={(e) => setMensagem(e.target.value)} maxLength={500} rows={3} />
                  <button type="submit" className="btn-submit" disabled={enviar.isPending || !escolhido} aria-busy={enviar.isPending}>
                    {enviar.isPending ? 'Enviando...' : 'Pedir este perfil'}
                  </button>
                </form>
              )}
              {lista.length > 0 && (
                <ul style={{ listStyle: 'none', padding: 0, margin: '16px 0 0', lineHeight: 1.8 }}>
                  {lista.slice(0, 5).map((s) => (
                    <li key={s.solicitacaoID}>
                      {NOME_PAPEL[s.papelSolicitado] ?? s.papelSolicitado} · {STATUS[s.status] ?? s.status} · {data(s.criadoEm)}
                    </li>
                  ))}
                </ul>
              )}
            </>
          );
        }}
      </Consulta>
    </section>
  );
}
