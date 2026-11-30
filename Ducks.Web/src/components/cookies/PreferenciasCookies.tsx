'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useConsentimento } from '@/contexts/ConsentimentoContext';
import { analyticsConfigurado } from '@/lib/config';
import { dataHora } from '@/lib/formatacao';

/** Controles de consentimento por categoria (usado no diálogo e na página /cookies). */
export function PreferenciasCookies({ aoSalvar }: { aoSalvar?: () => void }) {
  const { consentimento, salvar } = useConsentimento();
  const [analiticos, setAnaliticos] = useState(false);
  const gaConfigurado = analyticsConfigurado();

  useEffect(() => setAnaliticos(!!consentimento?.analiticos), [consentimento]);

  function confirmar(valor: boolean) {
    salvar(valor);
    aoSalvar?.();
  }

  return (
    <div>
      <div className="categoria-cookie">
        <div className="linha">
          <h3 id="cat-essenciais">Essenciais</h3>
          <span className="interruptor">
            <input type="checkbox" checked disabled aria-labelledby="cat-essenciais" aria-describedby="cat-essenciais-desc" />
            <span className="trilho" />
          </span>
        </div>
        <p id="cat-essenciais-desc">
          Sempre ativos. Mantêm você conectado com segurança (cookies <code>ducks.refresh</code> e <code>ducks.csrf</code>, criados pela API) e guardam suas
          escolhas neste navegador (consentimento e tema). Sem eles o login não funciona.
        </p>
      </div>

      <div className="categoria-cookie">
        <div className="linha">
          <h3 id="cat-analise">Análise de uso (Google Analytics 4)</h3>
          <span className="interruptor">
            <input
              type="checkbox"
              checked={analiticos}
              onChange={(e) => setAnaliticos(e.target.checked)}
              aria-labelledby="cat-analise"
              aria-describedby="cat-analise-desc"
            />
            <span className="trilho" />
          </span>
        </div>
        <p id="cat-analise-desc">
          Opcionais. Contam visitas às páginas e ações gerais (ex.: “iniciou um simulado”) para melhorar a plataforma, sem nome, e-mail ou identificador
          da sua conta. Cookies <code>_ga</code> e <code>_ga_*</code>, guardados por até 2 anos pelo Google.
          {!gaConfigurado && <strong> Nesta instalação o Google Analytics está desligado, então nada é enviado mesmo que você aceite.</strong>}
        </p>
      </div>

      <div className="categoria-cookie">
        <div className="linha">
          <h3 id="cat-marketing">Marketing e publicidade</h3>
          <span className="selo selo-rascunho">Não utilizados</span>
        </div>
        <p>O Ducks não usa cookies de publicidade nem compartilha dados para anúncios.</p>
      </div>

      {consentimento?.registradoEm && (
        <p className="muted" style={{ marginTop: 14 }}>
          Sua última escolha foi registrada em {dataHora(consentimento.registradoEm)} ({consentimento.analiticos ? 'análise permitida' : 'só essenciais'}).
        </p>
      )}

      <div className="dialogo-acoes">
        <button type="button" className="botao-secundario" onClick={() => confirmar(false)}>
          Rejeitar não essenciais
        </button>
        <button type="button" className="botao-secundario" onClick={() => confirmar(true)}>
          Aceitar todos
        </button>
        <button type="button" className="botao-primario" onClick={() => confirmar(analiticos)}>
          Salvar minhas escolhas
        </button>
      </div>
      <p className="muted" style={{ marginTop: 12 }}>
        Detalhes na <Link href="/cookies">Política de Cookies</Link> e na <Link href="/privacidade">Política de Privacidade</Link>.
      </p>
    </div>
  );
}
