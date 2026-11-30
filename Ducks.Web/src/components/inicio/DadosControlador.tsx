import { config } from '@/lib/config';

/** Dados institucionais vindos de variáveis de ambiente; sem elas, a página avisa a pendência em vez de inventar. */
export function NomeControlador() {
  return config.controladorNome ? <strong>{config.controladorNome}</strong> : <span className="nota-pendente" style={{ display: 'inline-block', margin: 0, padding: '2px 8px' }}>[a definir pelo responsável pelo projeto]</span>;
}

export function ContatoPrivacidade() {
  if (config.contatoPrivacidade) {
    const email = config.contatoPrivacidade.includes('@');
    return email ? <a href={`mailto:${config.contatoPrivacidade}`}>{config.contatoPrivacidade}</a> : <strong>{config.contatoPrivacidade}</strong>;
  }
  return <span className="nota-pendente" style={{ display: 'inline-block', margin: 0, padding: '2px 8px' }}>[contato a definir pelo responsável pelo projeto]</span>;
}

export function AvisoPendencia() {
  if (config.controladorNome && config.contatoPrivacidade) return null;
  return (
    <p className="nota-pendente" role="note">
      <strong>Pendência para o responsável pelo projeto:</strong> preencha o nome do controlador e o contato do encarregado de dados
      (variáveis <code>NEXT_PUBLIC_CONTROLADOR_NOME</code> e <code>NEXT_PUBLIC_CONTATO_PRIVACIDADE</code>) antes de publicar o site.
    </p>
  );
}
