import type { ReactNode } from 'react';
import { ApiError } from '@/lib/api/erros';

/** Estados de carregamento, lista vazia e erro, com o visual .state-box do site original. */
export function Carregando({ texto = 'Carregando...' }: { texto?: string }) {
  return (
    <div className="state-box" role="status" aria-live="polite">
      <i className="ri-loader-4-line ri-spin" aria-hidden="true" />
      <p>{texto}</p>
    </div>
  );
}

export function Vazio({ texto, icone = 'ri-inbox-line', children }: { texto: string; icone?: string; children?: ReactNode }) {
  return (
    <div className="state-box">
      <i className={icone} aria-hidden="true" />
      <p>{texto}</p>
      {children}
    </div>
  );
}

export function Erro({ erro, aoTentarNovamente }: { erro: unknown; aoTentarNovamente?: () => void }) {
  const mensagem = erro instanceof ApiError || erro instanceof Error ? erro.message : 'Não foi possível carregar as informações.';
  return (
    <div className="state-box state-error" role="alert">
      <i className="ri-error-warning-line" aria-hidden="true" />
      <p>{mensagem}</p>
      {aoTentarNovamente && (
        <button type="button" className="btn btn-pequeno" onClick={aoTentarNovamente}>
          Tentar novamente
        </button>
      )}
    </div>
  );
}

/** Mostra carregando/erro até a consulta ter dados; depois renderiza os filhos. */
export function Consulta<T>({
  consulta,
  children,
  textoCarregando
}: {
  consulta: { isPending: boolean; isError: boolean; error: unknown; data: T | undefined; refetch: () => unknown };
  children: (dados: T) => ReactNode;
  textoCarregando?: string;
}) {
  if (consulta.isPending) return <Carregando texto={textoCarregando} />;
  if (consulta.isError || consulta.data === undefined) return <Erro erro={consulta.error} aoTentarNovamente={() => consulta.refetch()} />;
  return <>{children(consulta.data)}</>;
}
