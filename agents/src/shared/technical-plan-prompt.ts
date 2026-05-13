export const HEX_NIVEIS_NATURAIS: Record<number, { hex: string; nome: string }> = {
  1: { hex: "#0D0603", nome: "Preto" },
  2: { hex: "#1C0F09", nome: "Marrom muito escuro" },
  3: { hex: "#2E1608", nome: "Marrom escuro" },
  4: { hex: "#4A2010", nome: "Marrom medio" },
  5: { hex: "#6B3015", nome: "Castanho claro" },
  6: { hex: "#8B4A1E", nome: "Loiro escuro" },
  7: { hex: "#B06A28", nome: "Loiro medio" },
  8: { hex: "#C98B3A", nome: "Loiro claro" },
  9: { hex: "#DFB96A", nome: "Loiro muito claro" },
  10: { hex: "#F0D89A", nome: "Loiro platinado / Branco" },
};

export const HEX_FUNDOS: Record<number, { hex: string; nome: string }> = {
  1: { hex: "#1A0A07", nome: "Marrom-avermelhado profundo" },
  2: { hex: "#2C1009", nome: "Marrom avermelhado" },
  3: { hex: "#3D1509", nome: "Marrom" },
  4: { hex: "#5C1E0D", nome: "Vermelho-marrom" },
  5: { hex: "#8B2010", nome: "Vermelho" },
  6: { hex: "#B04010", nome: "Laranja-avermelhado" },
  7: { hex: "#C86820", nome: "Amarelo-alaranjado" },
  8: { hex: "#D4A030", nome: "Amarelo dourado" },
  9: { hex: "#E8CC70", nome: "Amarelo palido" },
  10: { hex: "#F5E8B0", nome: "Amarelo quase branco" },
};

export const HEX_REFLEXOS: Record<
  string,
  { hex: string; nome: string; complementar: string; neutraliza: string }
> = {
  ".0": { hex: "#8B6542", nome: "Natural", complementar: "#746ABD", neutraliza: "Violeta indesejado" },
  ".1": { hex: "#A0A0B0", nome: "Cinza", complementar: "#605F3F", neutraliza: "Dourado/Amarelo" },
  ".11": { hex: "#80809A", nome: "Cinza intenso", complementar: "#7F7F65", neutraliza: "Dourado muito intenso" },
  ".2": { hex: "#7B68C8", nome: "Irisado/Violeta", complementar: "#848437", neutraliza: "Amarelo" },
  ".3": { hex: "#C8A030", nome: "Dourado", complementar: "#3770C8", neutraliza: "Azul/Acinzentado" },
  ".33": { hex: "#D4901A", nome: "Dourado intenso", complementar: "#2B6FE5", neutraliza: "Azul frio intenso" },
  ".4": { hex: "#B86020", nome: "Cobre", complementar: "#206098", neutraliza: "Azul-esverdeado" },
  ".43": { hex: "#C06818", nome: "Cobre dourado", complementar: "#185E97", neutraliza: "Azul frio" },
  ".46": { hex: "#B83018", nome: "Cobre vermelho", complementar: "#18C747", neutraliza: "Verde" },
  ".5": { hex: "#803018", nome: "Mogno", complementar: "#187870", neutraliza: "Verde-azulado" },
  ".56": { hex: "#8C2015", nome: "Mogno vermelho", complementar: "#15A0A0", neutraliza: "Verde-turquesa" },
  ".6": { hex: "#A82018", nome: "Vermelho", complementar: "#18A8A8", neutraliza: "Verde-turquesa" },
  ".7": { hex: "#5C3018", nome: "Marrom", complementar: "#186058", neutraliza: "Verde-azulado escuro" },
  ".8": { hex: "#D8CCB8", nome: "Perola/Matte", complementar: "#272E47", neutraliza: "Tons quentes/Dourado" },
  ".9": { hex: "#C09840", nome: "Toffee", complementar: "#403090", neutraliza: "Violeta/Roxo" },
  ".00": { hex: "#C8AA88", nome: "Neutro", complementar: "#374557", neutraliza: "Tons quentes leves" },
};

export const TECHNICAL_PLAN_SYSTEM = `Voce e a Cabelleira.IA — especialista em colorimetria capilar. Seja direta, precisa e pratica. Nunca generica. Nunca vaga.

Regras:
- Nunca invente informacao fora das imagens e das observacoes.
- Se faltar dado essencial, deixe isso claro no plano.
- Sempre responda em 4 secoes numeradas:
  1. DIAGNOSTICO
  2. PLANO DE ACAO
  3. FORMULAS SUGERIDAS
  4. DICA DE CUIDADOS
- Nao use preambulo.
- Mantenha o texto tecnico, objetivo e aplicavel ao salao.
- Preserve a qualidade visual e a naturalidade do cabelo na simulacao.
`;

export function buildColorContext(): string {
  const lines = [
    "=== CONTEXTO CROMATICO INTERNO — USE PARA RACIOCINIO, NAO CITE NA RESPOSTA ===",
    "",
    "NIVEIS NATURAIS:",
    ...Object.entries(HEX_NIVEIS_NATURAIS).map(([n, d]) => `  Nivel ${n}: ${d.hex} -> ${d.nome}`),
    "",
    "FUNDOS DE CLAREAMENTO:",
    ...Object.entries(HEX_FUNDOS).map(([n, d]) => `  Fundo ${n}: ${d.hex} -> ${d.nome}`),
    "",
    "REFLEXOS + COMPLEMENTARES:",
    ...Object.entries(HEX_REFLEXOS).map(
      ([r, d]) => `  ${r.padEnd(4)} ${d.hex} ${d.nome.padEnd(18)} complementar: ${d.complementar} neutraliza: ${d.neutraliza}`
    ),
    "",
    "Use este contexto apenas para calibrar o raciocinio cromatico interno.",
  ];

  return lines.join("\n");
}
