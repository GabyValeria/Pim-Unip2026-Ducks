'use client';

import Link from 'next/link';
import { useConsentimento } from '@/contexts/ConsentimentoContext';
import { Dialogo } from '@/components/ui/Dialogo';
import { PreferenciasCookies } from './PreferenciasCookies';

/**
 * Banner de consentimento (LGPD): aparece até o visitante escolher.
 * "Aceitar", "Rejeitar" e "Personalizar" têm o mesmo destaque; nada opcional é ativado antes da escolha.
 */
export function BannerCookies() {
  const { consentimento, carregado, aceitarTodos, rejeitarNaoEssenciais, painelAberto, abrirPainel, fecharPainel } = useConsentimento();

  return (
    <>
      {carregado && !consentimento && !painelAberto && (
        <section className="banner-cookies" role="region" aria-label="Aviso de cookies">
          <p>
            <strong style={{ display: 'block', color: 'var(--dark)', fontFamily: 'Montserrat, sans-serif' }}>Sua privacidade no Ducks 🦆</strong>
            Usamos cookies essenciais para o login funcionar. Com a sua permissão, também usamos cookies de análise para entender como a plataforma é
            usada. Você pode mudar de ideia quando quiser em “Preferências de cookies”. <Link href="/cookies">Saiba mais</Link>.
          </p>
          <div className="botoes">
            <button type="button" className="btn btn-outline" onClick={rejeitarNaoEssenciais}>
              Rejeitar
            </button>
            <button type="button" className="btn btn-outline" onClick={abrirPainel}>
              Personalizar
            </button>
            <button type="button" className="btn btn-primary" onClick={aceitarTodos}>
              Aceitar
            </button>
          </div>
        </section>
      )}
      <Dialogo aberto={painelAberto} aoFechar={fecharPainel} titulo="Preferências de cookies" descricao="Escolha o que pode ser usado. Você pode mudar isso a qualquer momento." largo>
        <PreferenciasCookies />
      </Dialogo>
    </>
  );
}
