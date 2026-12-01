import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import { contaApi } from './endpoints';

/**
 * Exportação dos dados pessoais (LGPD art. 18, acesso e portabilidade):
 * GET /api/conta/meus-dados -> arquivo JSON no cache do app -> menu de compartilhar do sistema.
 * O arquivo é apagado do cache depois de compartilhado.
 */
export async function exportarMeusDados(): Promise<'compartilhado' | 'baixado'> {
  const dados = await contaApi.meusDados();
  const texto = JSON.stringify(dados, null, 2);
  const nome = `ducks-meus-dados-${new Date().toISOString().slice(0, 10)}.json`;

  if (Platform.OS === 'web') {
    const url = URL.createObjectURL(new Blob([texto], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = nome;
    a.click();
    URL.revokeObjectURL(url);
    return 'baixado';
  }

  const arquivo = new File(Paths.cache, nome);
  if (arquivo.exists) arquivo.delete();
  arquivo.create();
  await arquivo.write(texto);
  try {
    if (!(await Sharing.isAvailableAsync())) throw new Error('Compartilhamento indisponível neste aparelho.');
    await Sharing.shareAsync(arquivo.uri, { mimeType: 'application/json', dialogTitle: 'Salvar meus dados do Ducks', UTI: 'public.json' });
  } finally {
    try {
      arquivo.delete();
    } catch {
      // já removido
    }
  }
  return 'compartilhado';
}
