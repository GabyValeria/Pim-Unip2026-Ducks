import Ionicons from '@expo/vector-icons/Ionicons';
import * as WebBrowser from 'expo-web-browser';
import { Platform, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { idYoutube, urlSegura } from '../lib/formatacao';
import { raio, useTema } from '../lib/tema';
import { Botao, Texto } from './ui';

/**
 * Conteúdo externo da aula (urlConteudo):
 * - vídeo do YouTube: player embutido (WebView, modo sem cookies youtube-nocookie.com);
 * - qualquer outro link http(s): abre no navegador interno (expo-web-browser).
 */
export function MidiaAula({ url }: { url: string }) {
  const { cores } = useTema();
  const segura = urlSegura(url);
  if (!segura) return null;
  const video = idYoutube(segura);
  const abrir = () => void WebBrowser.openBrowserAsync(segura).catch(() => undefined);

  if (video && Platform.OS !== 'web')
    return (
      <View style={{ gap: 8 }}>
        <View style={{ aspectRatio: 16 / 9, borderRadius: raio.m, overflow: 'hidden', backgroundColor: '#000' }} accessibilityLabel="Vídeo da aula">
          <WebView
            source={{ uri: `https://www.youtube-nocookie.com/embed/${video}?playsinline=1&rel=0` }}
            allowsFullscreenVideo
            allowsInlineMediaPlayback
            mediaPlaybackRequiresUserAction
            javaScriptEnabled
            setSupportMultipleWindows={false}
            originWhitelist={['https://*']}
          />
        </View>
        <Botao titulo="Abrir vídeo no navegador" tipo="texto" compacto icone="open-outline" aoTocar={abrir} />
      </View>
    );

  return (
    <View style={{ backgroundColor: cores.superficieAlt, borderRadius: raio.m, padding: 16, gap: 10, alignItems: 'flex-start' }}>
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
        <Ionicons name={video ? 'logo-youtube' : 'link'} size={22} color={cores.primaria} />
        <Texto variante="rotulo">{video ? 'Vídeo da aula' : 'Material da aula'}</Texto>
      </View>
      <Texto variante="fraco" linhas={2}>
        {segura}
      </Texto>
      <Botao titulo={video ? 'Assistir ao vídeo' : 'Abrir material'} icone="open-outline" tipo="primario" compacto aoTocar={abrir} testID="abrir-material" />
    </View>
  );
}
