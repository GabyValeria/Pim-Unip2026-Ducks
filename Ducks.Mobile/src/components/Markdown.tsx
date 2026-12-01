import * as WebBrowser from 'expo-web-browser';
import { Fragment, type ReactNode } from 'react';
import { Text, View } from 'react-native';
import { urlSegura } from '../lib/formatacao';
import { fontes, raio, useTema } from '../lib/tema';

/**
 * Leitor simples de Markdown para o campo "conteudo" das aulas (texto escrito pelo curador):
 * títulos (#, ##, ###), listas (-, *, 1.), citações (>), blocos de código (```),
 * **negrito**, *itálico*, `código` e [links](https://...). HTML não é interpretado (segurança).
 */
export function Markdown({ texto }: { texto: string }) {
  const { cores } = useTema();
  const linhas = texto.replace(/\r\n/g, '\n').split('\n');
  const blocos: ReactNode[] = [];
  let paragrafo: string[] = [];
  let codigo: string[] | null = null;

  const fecharParagrafo = () => {
    if (paragrafo.length) {
      blocos.push(
        <Text key={blocos.length} style={{ fontFamily: fontes.texto, fontSize: 16, lineHeight: 25, color: cores.texto }}>
          <Inline texto={paragrafo.join(' ')} />
        </Text>
      );
      paragrafo = [];
    }
  };

  for (const linha of linhas) {
    if (linha.trim().startsWith('```')) {
      if (codigo) {
        blocos.push(
          <View key={blocos.length} style={{ backgroundColor: cores.superficieAlt, borderRadius: raio.p, padding: 12 }}>
            <Text selectable style={{ fontFamily: 'monospace', fontSize: 14, color: cores.titulo }}>
              {codigo.join('\n')}
            </Text>
          </View>
        );
        codigo = null;
      } else {
        fecharParagrafo();
        codigo = [];
      }
      continue;
    }
    if (codigo) {
      codigo.push(linha);
      continue;
    }
    const t = linha.trim();
    if (!t) {
      fecharParagrafo();
      continue;
    }
    const titulo = t.match(/^(#{1,6})\s+(.*)$/);
    if (titulo) {
      fecharParagrafo();
      const nivel = titulo[1].length;
      blocos.push(
        <Text key={blocos.length} accessibilityRole="header" style={{ fontFamily: fontes.titulo, fontSize: nivel === 1 ? 22 : nivel === 2 ? 19 : 17, color: cores.titulo, marginTop: 6 }}>
          <Inline texto={titulo[2]} />
        </Text>
      );
      continue;
    }
    const item = t.match(/^([-*•]|\d+[.)])\s+(.*)$/);
    if (item) {
      fecharParagrafo();
      const marcador = /^\d/.test(item[1]) ? item[1] : '•';
      blocos.push(
        <View key={blocos.length} style={{ flexDirection: 'row', gap: 8, paddingLeft: 4 }}>
          <Text style={{ fontFamily: fontes.textoForte, fontSize: 16, color: cores.primaria, lineHeight: 25 }}>{marcador}</Text>
          <Text style={{ flex: 1, fontFamily: fontes.texto, fontSize: 16, lineHeight: 25, color: cores.texto }}>
            <Inline texto={item[2]} />
          </Text>
        </View>
      );
      continue;
    }
    if (t.startsWith('>')) {
      fecharParagrafo();
      blocos.push(
        <View key={blocos.length} style={{ borderLeftWidth: 4, borderLeftColor: cores.destaque, paddingLeft: 12, backgroundColor: cores.alertaFundo, borderRadius: 6, padding: 10 }}>
          <Text style={{ fontFamily: fontes.texto, fontSize: 15, lineHeight: 23, color: cores.titulo }}>
            <Inline texto={t.replace(/^>\s?/, '')} />
          </Text>
        </View>
      );
      continue;
    }
    paragrafo.push(t);
  }
  fecharParagrafo();
  if (codigo) blocos.push(<Text key={blocos.length}>{codigo.join('\n')}</Text>);
  return <View style={{ gap: 12 }}>{blocos}</View>;
}

function Inline({ texto }: { texto: string }) {
  const { cores } = useTema();
  const partes = texto.split(/(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\)|\*[^*]+\*|_[^_]+_)/g).filter(Boolean);
  return (
    <>
      {partes.map((p, i) => {
        if (p.startsWith('**') && p.endsWith('**'))
          return (
            <Text key={i} style={{ fontFamily: fontes.textoForte, color: cores.titulo }}>
              {p.slice(2, -2)}
            </Text>
          );
        if (p.startsWith('`') && p.endsWith('`'))
          return (
            <Text key={i} style={{ fontFamily: 'monospace', backgroundColor: cores.superficieAlt, color: cores.titulo }}>
              {p.slice(1, -1)}
            </Text>
          );
        const link = p.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
        if (link) {
          const url = urlSegura(link[2]);
          return url ? (
            <Text key={i} accessibilityRole="link" onPress={() => void WebBrowser.openBrowserAsync(url).catch(() => undefined)} style={{ color: cores.primaria, textDecorationLine: 'underline', fontFamily: fontes.textoMedio }}>
              {link[1]}
            </Text>
          ) : (
            <Fragment key={i}>{link[1]}</Fragment>
          );
        }
        if ((p.startsWith('*') && p.endsWith('*')) || (p.startsWith('_') && p.endsWith('_')))
          return (
            <Text key={i} style={{ fontStyle: 'italic' }}>
              {p.slice(1, -1)}
            </Text>
          );
        return <Fragment key={i}>{p}</Fragment>;
      })}
    </>
  );
}
