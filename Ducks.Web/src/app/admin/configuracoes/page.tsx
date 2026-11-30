'use client';

import { useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { adminApi } from '@/lib/api/endpoints';
import { chaves } from '@/lib/chaves';
import { dataHora } from '@/lib/formatacao';
import { regras, temErros, validar } from '@/lib/validacao';
import { useMutacao } from '@/hooks/useMutacao';
import { CabecalhoPagina } from '@/components/layout/CabecalhoPagina';
import { Consulta, Vazio } from '@/components/ui/Estado';
import { Dialogo } from '@/components/ui/Dialogo';
import { CampoTexto } from '@/components/ui/Campo';
import { Alerta } from '@/components/ui/Alerta';
import type { Configuracao } from '@/types/api';

/** O que cada parâmetro faz (chaves lidas pela API em Recompensas.cs). */
const DESCRICAO: Record<string, string> = {
  XP_CONCLUSAO_AULA: 'XP que o aluno ganha ao concluir uma aula.',
  XP_CONCLUSAO_TRILHA: 'XP extra ao concluir uma trilha inteira.'
};
const PROIBIDAS = /key|secret|password|token|connection/i;

/** Parâmetros do sistema (tabela ConfiguracoesSistema). Segredos nunca são editados por aqui. */
export default function PaginaConfiguracoes() {
  const configuracoes = useQuery({ queryKey: chaves.admin.configuracoes, queryFn: adminApi.configuracoes });
  const [editar, setEditar] = useState<Partial<Configuracao> | null>(null);

  return (
    <>
      <title>Configurações | Ducks</title>
      <CabecalhoPagina
        titulo="Configurações do Sistema"
        descricao="Parâmetros usados pela API, como o XP de cada atividade."
        acoes={
          <button type="button" className="btn btn-pequeno" onClick={() => setEditar({})}>
            <i className="ri-add-line" aria-hidden="true" /> Novo parâmetro
          </button>
        }
      />
      <Alerta tipo="info">
        Chaves de API, senhas e conexões ficam só em variáveis de ambiente do servidor. A API não mostra nem aceita esses valores nesta tela.
      </Alerta>
      <section className="table-card" style={{ marginTop: 18 }}>
        <Consulta consulta={configuracoes}>
          {(lista) =>
            lista.length ? (
              <table className="modern-table tabela-rotulada">
                <thead>
                  <tr>
                    <th scope="col">Parâmetro</th>
                    <th scope="col">Valor</th>
                    <th scope="col">Atualizado</th>
                    <th scope="col">Ações</th>
                  </tr>
                </thead>
                <tbody>
                  {lista.map((c) => (
                    <tr key={c.chave}>
                      <td data-label="Parâmetro" className="texto-curto">
                        <code>{c.chave}</code>
                        {DESCRICAO[c.chave] && (
                          <>
                            <br />
                            <small className="muted">{DESCRICAO[c.chave]}</small>
                          </>
                        )}
                      </td>
                      <td data-label="Valor" className="texto-curto" style={{ fontWeight: 600 }}>
                        {c.valor}
                      </td>
                      <td data-label="Atualizado">{dataHora(c.atualizadoEm)}</td>
                      <td data-label="Ações">
                        <button type="button" className="btn-action btn-edit" onClick={() => setEditar(c)}>
                          Editar
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <Vazio texto="Nenhum parâmetro cadastrado. Rode o script 02_novas_tabelas.sql para criar os padrões." icone="ri-settings-4-line" />
            )
          }
        </Consulta>
      </section>
      {editar && <FormConfiguracao item={editar} aoFechar={() => setEditar(null)} />}
    </>
  );
}

function FormConfiguracao({ item, aoFechar }: { item: Partial<Configuracao>; aoFechar: () => void }) {
  const [chave, setChave] = useState(item.chave ?? '');
  const [valor, setValor] = useState(item.valor ?? '');
  const [erros, setErros] = useState<Record<string, string | undefined>>({});
  const novo = !item.chave;
  const salvar = useMutacao(() => adminApi.salvarConfiguracao(chave.trim(), valor), { sucesso: 'Configuração salva.', invalidar: [chaves.admin.configuracoes, chaves.admin.auditoria], aoConcluir: aoFechar });
  function enviar(e: FormEvent) {
    e.preventDefault();
    const r = validar({
      chave: regras.tamanho(chave, 2, 100, 'A chave') ?? (PROIBIDAS.test(chave) ? 'Segredos (key, secret, password, token, connection) não podem ser gravados aqui.' : null),
      valor: valor.length ? regras.maximo(valor, 4000) : 'Informe o valor.'
    });
    setErros(r);
    if (!temErros(r)) salvar.mutate();
  }
  return (
    <Dialogo aberto aoFechar={aoFechar} titulo={novo ? 'Novo parâmetro' : `Editar ${item.chave}`} descricao={item.chave ? DESCRICAO[item.chave] : 'Use letras maiúsculas e sublinhado. Ex.: XP_CONCLUSAO_AULA'}>
      <form onSubmit={enviar} noValidate>
        {novo && <CampoTexto rotulo="Chave" value={chave} onChange={(e) => setChave(e.target.value.toUpperCase())} erro={erros.chave} maxLength={100} />}
        <CampoTexto rotulo="Valor" value={valor} onChange={(e) => setValor(e.target.value)} erro={erros.valor} maxLength={4000} />
        <div className="dialogo-acoes">
          <button type="button" className="botao-secundario" onClick={aoFechar} disabled={salvar.isPending}>
            Cancelar
          </button>
          <button type="submit" className="botao-primario" disabled={salvar.isPending} aria-busy={salvar.isPending}>
            {salvar.isPending ? 'Salvando...' : 'Salvar'}
          </button>
        </div>
      </form>
    </Dialogo>
  );
}
