import NetInfo from '@react-native-community/netinfo';
import { Platform } from 'react-native';
import { local } from './armazenamento';
import { alunoApi } from './endpoints';
import { ApiError } from './erros';
import { sessaoEstado } from './sessaoEstado';

/**
 * Modo offline:
 * - toda consulta (GET) bem-sucedida fica copiada no aparelho, separada por usuarioId;
 *   sem conexão, a tela mostra a última cópia;
 * - "Concluir aula" e "salvar respostas de simulado" sem conexão entram numa fila,
 *   enviada sozinha quando a internet volta (ou em "Sincronizar agora" no Perfil);
 * - no logout tudo do usuário é apagado (cache e fila).
 */

const prefixoUsuario = (id: number) => `ducks:u${id}:`;
const usuarioId = () => sessaoEstado.usuario?.id ?? 0;
const chaveCache = (caminho: string) => `${prefixoUsuario(usuarioId())}cache:${caminho}`;
const chaveFila = () => `${prefixoUsuario(usuarioId())}fila`;

export interface Resultado<T> {
  dados: T;
  /** true quando veio da cópia guardada (sem conexão). */
  doCache: boolean;
}

/** Executa a consulta e guarda a cópia; sem conexão, devolve a última cópia (se houver). */
export async function comCache<T>(chave: string, consulta: () => Promise<T>): Promise<Resultado<T>> {
  try {
    const dados = await consulta();
    if (usuarioId()) await local.gravarJson(chaveCache(chave), dados);
    if (filaTamanho > 0) void sincronizar();
    return { dados, doCache: false };
  } catch (erro) {
    if (erro instanceof ApiError && erro.semConexao && usuarioId()) {
      const guardado = await local.lerJson<T>(chaveCache(chave));
      if (guardado !== null) return { dados: guardado, doCache: true };
    }
    throw erro;
  }
}

/* ---------------- Fila ---------------- */

export type ItemFila =
  | { tipo: 'concluirAula'; aulaId: number; criadoEm: number }
  | { tipo: 'respostas'; tentativaId: number; respostas: Record<string, number>; criadoEm: number };

let filaTamanho = 0;
type OuvinteFila = (pendentes: number) => void;
const ouvintesFila = new Set<OuvinteFila>();
const ouvintesSincronizou = new Set<() => void>();

export function aoMudarFila(f: OuvinteFila): () => void {
  ouvintesFila.add(f);
  f(filaTamanho);
  return () => {
    ouvintesFila.delete(f);
  };
}

/** Telas abertas recarregam XP e progresso quando a fila foi enviada. */
export function aoSincronizar(f: () => void): () => void {
  ouvintesSincronizou.add(f);
  return () => {
    ouvintesSincronizou.delete(f);
  };
}

async function lerFila(): Promise<ItemFila[]> {
  if (!usuarioId()) return [];
  return (await local.lerJson<ItemFila[]>(chaveFila())) ?? [];
}

async function gravarFila(fila: ItemFila[]) {
  if (!usuarioId()) return;
  await local.gravarJson(chaveFila(), fila);
  filaTamanho = fila.length;
  ouvintesFila.forEach((f) => f(filaTamanho));
}

export async function carregarFila(): Promise<void> {
  const fila = await lerFila();
  filaTamanho = fila.length;
  ouvintesFila.forEach((f) => f(filaTamanho));
}

export async function pendentes(): Promise<ItemFila[]> {
  return lerFila();
}

/** Aulas concluídas offline que ainda não chegaram à API (para a tela já mostrar como concluídas). */
export async function aulasConcluidasPendentes(): Promise<number[]> {
  return (await lerFila()).flatMap((i) => (i.tipo === 'concluirAula' ? [i.aulaId] : []));
}

export async function enfileirarConclusaoAula(aulaId: number): Promise<void> {
  const fila = await lerFila();
  if (!fila.some((i) => i.tipo === 'concluirAula' && i.aulaId === aulaId)) fila.push({ tipo: 'concluirAula', aulaId, criadoEm: Date.now() });
  await gravarFila(fila);
}

/** Junta as respostas da mesma tentativa num único item (a última escolha vale). */
export async function enfileirarRespostas(tentativaId: number, respostas: Record<string, number>): Promise<void> {
  const fila = await lerFila();
  const existente = fila.find((i): i is Extract<ItemFila, { tipo: 'respostas' }> => i.tipo === 'respostas' && i.tentativaId === tentativaId);
  if (existente) existente.respostas = { ...existente.respostas, ...respostas };
  else fila.push({ tipo: 'respostas', tentativaId, respostas, criadoEm: Date.now() });
  await gravarFila(fila);
}

export async function respostasPendentes(tentativaId: number): Promise<Record<string, number>> {
  const item = (await lerFila()).find((i) => i.tipo === 'respostas' && i.tentativaId === tentativaId);
  return item && item.tipo === 'respostas' ? item.respostas : {};
}

async function enviarItem(item: ItemFila): Promise<void> {
  if (item.tipo === 'concluirAula') await alunoApi.concluirAula(item.aulaId);
  else
    await alunoApi.responder(
      item.tentativaId,
      Object.entries(item.respostas).map(([questaoID, alternativaID]) => ({ questaoID: Number(questaoID), alternativaID }))
    );
}

let sincronizando: Promise<number> | null = null;

/** Envia a fila. Devolve quantos itens foram enviados (ou descartados por já estarem feitos). */
export function sincronizar(): Promise<number> {
  if (sincronizando) return sincronizando;
  sincronizando = (async () => {
    let enviados = 0;
    const fila = await lerFila();
    const restantes: ItemFila[] = [];
    for (let i = 0; i < fila.length; i++) {
      try {
        await enviarItem(fila[i]);
        enviados++;
      } catch (erro) {
        if (erro instanceof ApiError && (erro.semConexao || erro.status === 401 || erro.status >= 500 || erro.status === 429)) {
          // Ainda sem conexão / servidor fora: guarda este e os próximos para depois.
          restantes.push(...fila.slice(i));
          break;
        }
        // 409 ("já concluída" / tentativa já finalizada) conta como feito; outros 4xx
        // (ex.: aula removida) são descartados para não travar a fila.
        enviados++;
      }
    }
    await gravarFila(restantes);
    if (enviados > 0) ouvintesSincronizou.forEach((f) => f());
    return enviados;
  })().finally(() => {
    sincronizando = null;
  });
  return sincronizando;
}

/* ---------------- Conexão ---------------- */

let online = true;
const ouvintesConexao = new Set<(online: boolean) => void>();

export function estaOnline(): boolean {
  return online;
}

export function aoMudarConexao(f: (online: boolean) => void): () => void {
  ouvintesConexao.add(f);
  f(online);
  return () => {
    ouvintesConexao.delete(f);
  };
}

/** Liga o monitor de conexão (uma vez, no layout raiz). Quando a internet volta, envia a fila. */
export function iniciarMonitorConexao(): () => void {
  const aplicar = (agora: boolean) => {
    if (agora === online) return;
    online = agora;
    ouvintesConexao.forEach((f) => f(online));
    if (online && usuarioId()) void sincronizar();
  };
  const parar = NetInfo.addEventListener((estado) => aplicar(estado.isConnected !== false && estado.isInternetReachable !== false));
  // Versão web (testes): no Chrome o NetInfo só escuta navigator.connection e perde os eventos online/offline.
  if (Platform.OS === 'web' && typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    const ligou = () => aplicar(true);
    const caiu = () => aplicar(false);
    window.addEventListener('online', ligou);
    window.addEventListener('offline', caiu);
    return () => {
      parar();
      window.removeEventListener('online', ligou);
      window.removeEventListener('offline', caiu);
    };
  }
  return parar;
}

/** Logout: apaga cache, fila e preferências locais deste usuário. */
export async function limparDadosDoUsuario(id: number): Promise<void> {
  await local.apagarPrefixo(prefixoUsuario(id));
  filaTamanho = 0;
  ouvintesFila.forEach((f) => f(0));
}

export const chaveDoUsuario = (sufixo: string) => `${prefixoUsuario(usuarioId())}${sufixo}`;
