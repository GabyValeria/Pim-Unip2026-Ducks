/** Escolhe um dos três patos do site para a capa de cada curso (sempre o mesmo para a mesma trilha). */
const FUNDOS = ['roxo', 'azul', 'verde'] as const;
export const fundoDaTrilha = (trilhaId: number) => FUNDOS[trilhaId % FUNDOS.length];
