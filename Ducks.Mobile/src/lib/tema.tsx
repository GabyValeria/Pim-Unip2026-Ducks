import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AccessibilityInfo, useColorScheme } from 'react-native';
import { local } from './armazenamento';

/**
 * Design system do app: as mesmas cores, raios e fontes do site (ducks-style.css) e do Figma.
 * Cores com contraste AA conferido (texto normal >= 4,5:1) nos dois temas.
 */

export const marca = {
  azul: '#2563eb',
  azulEscuro: '#002d90',
  roxo: '#7c3aed',
  roxoPato: '#503783',
  ouro: '#ffd60a',
  ouroClaro: '#fff27d',
  oliva: '#92a519',
  perigo: '#ff5757',
  lavanda: '#b8a4d9',
};

export interface Cores {
  fundo: string;
  superficie: string;
  superficieAlt: string;
  borda: string;
  titulo: string;
  texto: string;
  textoFraco: string;
  primaria: string; // roxo (links, abas ativas, destaques)
  sobrePrimaria: string;
  destaque: string; // ouro (botões principais)
  sobreDestaque: string;
  roxoCartao: string; // cartões roxos do Figma
  sobreRoxoCartao: string;
  sucesso: string;
  sucessoFundo: string;
  perigo: string;
  perigoFundo: string;
  infoFundo: string;
  alertaFundo: string;
  bloqueado: string;
  esqueleto: string;
  sombra: string;
}

const claro: Cores = {
  fundo: '#f8f8fc',
  superficie: '#ffffff',
  superficieAlt: '#f1effa',
  borda: '#e4e2ee',
  titulo: '#1c1c1c',
  texto: '#52525b',
  textoFraco: '#6b6b76',
  primaria: '#6d28d9',
  sobrePrimaria: '#ffffff',
  destaque: marca.ouro,
  sobreDestaque: '#1c1c1c',
  roxoCartao: '#6d28d9',
  sobreRoxoCartao: '#ffffff',
  sucesso: '#15803d',
  sucessoFundo: '#dcfce7',
  perigo: '#c62828',
  perigoFundo: '#ffe4e4',
  infoFundo: '#ede9fe',
  alertaFundo: '#fff7cc',
  bloqueado: '#a1a1aa',
  esqueleto: '#e9e7f1',
  sombra: '#0f172a',
};

const escuro: Cores = {
  fundo: '#121018',
  superficie: '#1d1a27',
  superficieAlt: '#272335',
  borda: '#352f47',
  titulo: '#f5f5f7',
  texto: '#d4d4dc',
  textoFraco: '#a9a7b6',
  primaria: '#b69cff',
  sobrePrimaria: '#1c1c1c',
  destaque: marca.ouro,
  sobreDestaque: '#1c1c1c',
  roxoCartao: '#5b21b6',
  sobreRoxoCartao: '#ffffff',
  sucesso: '#4ade80',
  sucessoFundo: '#12301f',
  perigo: '#ff8a8a',
  perigoFundo: '#3a1717',
  infoFundo: '#2a2145',
  alertaFundo: '#3a3214',
  bloqueado: '#6b6878',
  esqueleto: '#2a2638',
  sombra: '#000000',
};

export const raio = { p: 12, m: 18, g: 26, total: 999 };
export const espaco = { xs: 4, s: 8, m: 12, l: 16, xl: 24, xxl: 32 };

/** Nomes das fontes carregadas em _layout.tsx (@expo-google-fonts). */
export const fontes = {
  texto: 'Poppins_400Regular',
  textoMedio: 'Poppins_500Medium',
  textoForte: 'Poppins_600SemiBold',
  titulo: 'Montserrat_700Bold',
  tituloForte: 'Montserrat_800ExtraBold',
};

export type PreferenciaTema = 'sistema' | 'claro' | 'escuro';

interface ValorTema {
  cores: Cores;
  escuro: boolean;
  preferencia: PreferenciaTema;
  definirPreferencia: (p: PreferenciaTema) => void;
  /** "Reduzir movimento" ligado no aparelho: animações ficam paradas. */
  reduzirMovimento: boolean;
}

const CHAVE_TEMA = 'ducks:tema';
const ContextoTema = createContext<ValorTema>({
  cores: claro,
  escuro: false,
  preferencia: 'sistema',
  definirPreferencia: () => undefined,
  reduzirMovimento: false,
});

export function ProvedorTema({ children }: { children: ReactNode }) {
  const sistema = useColorScheme();
  const [preferencia, setPreferencia] = useState<PreferenciaTema>('sistema');
  const [reduzirMovimento, setReduzirMovimento] = useState(false);

  useEffect(() => {
    local.lerJson<PreferenciaTema>(CHAVE_TEMA).then((p) => p && setPreferencia(p));
    AccessibilityInfo.isReduceMotionEnabled()
      .then(setReduzirMovimento)
      .catch(() => undefined);
    const inscricao = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduzirMovimento);
    return () => inscricao.remove();
  }, []);

  const definirPreferencia = useCallback((p: PreferenciaTema) => {
    setPreferencia(p);
    void local.gravarJson(CHAVE_TEMA, p);
  }, []);

  const ehEscuro = preferencia === 'escuro' || (preferencia === 'sistema' && sistema === 'dark');
  const valor = useMemo(
    () => ({ cores: ehEscuro ? escuro : claro, escuro: ehEscuro, preferencia, definirPreferencia, reduzirMovimento }),
    [ehEscuro, preferencia, definirPreferencia, reduzirMovimento]
  );
  return <ContextoTema.Provider value={valor}>{children}</ContextoTema.Provider>;
}

export const useTema = () => useContext(ContextoTema);
export const paletas = { claro, escuro };
