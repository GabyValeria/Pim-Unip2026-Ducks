import { GradeConquistas } from '../components/GradeConquistas';
import { Cartao, Consulta, EstadoVazio, Tela, Texto } from '../components/ui';
import { contaApi } from '../lib/endpoints';
import { numero } from '../lib/formatacao';
import type { Conta, ConquistaAluno } from '../lib/tipos';
import { useConsulta } from '../lib/useConsulta';

/** Todas as conquistas: ganhas e bloqueadas (cinza) com o XP que falta, vindos de GET /api/conta/conquistas. */
export default function Conquistas() {
  const consulta = useConsulta<{ conta: Conta; conquistas: ConquistaAluno[] }>('conquistas', async () => {
    const [conta, conquistas] = await Promise.all([contaApi.obter(), contaApi.conquistas()]);
    return { conta, conquistas };
  });
  return (
    <Tela atualizando={consulta.atualizando} aoAtualizar={consulta.recarregar} testID="tela-conquistas">
      <Consulta estado={consulta}>
        {({ conta, conquistas }) => (
          <>
            <Cartao>
              <Texto variante="subtitulo">
                {conquistas.filter((c) => c.conquistadaEm).length} de {conquistas.length} conquistas
              </Texto>
              <Texto variante="fraco">Você tem {numero(conta.totalXP)} XP. Conquistas e medalhas de desafios aparecem aqui.</Texto>
            </Cartao>
            {conquistas.length ? <GradeConquistas conquistas={conquistas} totalXP={conta.totalXP} /> : <EstadoVazio icone="trophy-outline" texto="Ainda não há conquistas cadastradas." />}
          </>
        )}
      </Consulta>
    </Tela>
  );
}
