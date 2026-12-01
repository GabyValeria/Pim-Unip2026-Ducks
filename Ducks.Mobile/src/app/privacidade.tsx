import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { Aviso, Botao, Cartao, Tela, Texto } from '../components/ui';
import { LINKS_LEGAIS } from '../lib/config';
import { textoDoErro } from '../lib/erros';
import { exportarMeusDados } from '../lib/exportarDados';

/** Central de privacidade (LGPD): o que é guardado, exportar dados, desativar conta e links legais. */
export default function Privacidade() {
  const router = useRouter();
  const [exportando, setExportando] = useState(false);
  const [mensagem, setMensagem] = useState<{ tipo: 'sucesso' | 'erro'; texto: string } | null>(null);
  const abrir = (url: string) => void WebBrowser.openBrowserAsync(url).catch(() => undefined);

  async function exportar() {
    setMensagem(null);
    setExportando(true);
    try {
      const r = await exportarMeusDados();
      setMensagem({ tipo: 'sucesso', texto: r === 'baixado' ? 'Arquivo baixado.' : 'Arquivo gerado. Escolha onde salvar ou com quem compartilhar.' });
    } catch (e) {
      setMensagem({ tipo: 'erro', texto: textoDoErro(e) });
    } finally {
      setExportando(false);
    }
  }

  return (
    <Tela testID="tela-privacidade">
      <Cartao>
        <Texto variante="subtitulo">O que o app guarda</Texto>
        <Texto>• No servidor do Ducks: nome, e-mail, matrículas, aulas concluídas, provas, desafios, XP e conquistas, para acompanhar seu aprendizado.</Texto>
        <Texto>• No cofre seguro do celular: a chave de acesso da sessão (refresh token). Ela é apagada ao sair.</Texto>
        <Texto>• No armazenamento do app: cópias das telas para usar sem internet, ações feitas offline, avatar, interesses e tema. Tudo é apagado ao sair da conta.</Texto>
        <Texto>• Perguntas ao Duck Bot ficam no histórico da sua conta para o tutor manter o contexto.</Texto>
        <Texto variante="fraco">O app não usa rastreamento de anúncios nem envia seus dados para terceiros além dos serviços que fazem o Ducks funcionar (detalhes na Política de Privacidade).</Texto>
      </Cartao>

      <Cartao>
        <Texto variante="subtitulo">Baixar meus dados</Texto>
        <Texto>Gera um arquivo JSON com seus dados pessoais e de uso (direito de acesso e portabilidade, LGPD art. 18).</Texto>
        <Botao titulo="Exportar meus dados" icone="download-outline" tipo="primario" aoTocar={exportar} carregando={exportando} testID="exportar-dados" />
        {mensagem && <Aviso tipo={mensagem.tipo} texto={mensagem.texto} />}
      </Cartao>

      <Cartao>
        <Texto variante="subtitulo">Desativar conta</Texto>
        <Texto>O acesso é encerrado em todos os aparelhos. O histórico acadêmico fica guardado; para excluir definitivamente, peça ao administrador pelo site.</Texto>
        <Botao titulo="Desativar minha conta" icone="trash-outline" tipo="perigo" aoTocar={() => router.push('/desativar-conta')} testID="ir-desativar" />
      </Cartao>

      <Cartao>
        <Texto variante="subtitulo">Documentos</Texto>
        <Botao titulo="Termos de Uso" tipo="texto" icone="open-outline" compacto aoTocar={() => abrir(LINKS_LEGAIS.termos)} />
        <Botao titulo="Política de Privacidade" tipo="texto" icone="open-outline" compacto aoTocar={() => abrir(LINKS_LEGAIS.privacidade)} />
        <Botao titulo="Política de Cookies" tipo="texto" icone="open-outline" compacto aoTocar={() => abrir(LINKS_LEGAIS.cookies)} />
      </Cartao>
    </Tela>
  );
}
