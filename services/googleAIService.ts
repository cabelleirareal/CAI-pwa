import { GoogleGenAI, Chat } from "@google/genai";
import OpenAI from "openai";

/**
 * ═══════════════════════════════════════════════════════════════════════════
 * GOOGLE AI UNIFIED SERVICE
 *
 * Consolidação de todas as APIs Google para produção em larga escala:
 * - Chat: Gemini 2.0 Flash
 * - Diagnóstico: Gemini 2.0 Flash
 * - Geração de imagens: Imagen 3 Beta
 * - Preview de cabelo: Gemini 3.1 Flash (image understanding)
 *
 * Features:
 * ✅ Rotação automática de até 10 chaves API
 * ✅ Retry com exponential backoff
 * ✅ Rate limit handling
 * ✅ Fallback inteligente
 * ═══════════════════════════════════════════════════════════════════════════
 */

// ─────────────────────────────────────────────────────────────────────────────
// GERENCIAMENTO DE CHAVES API COM ROTAÇÃO
// ─────────────────────────────────────────────────────────────────────────────

const apiKeys: string[] = (() => {
  const keys: string[] = [];

  // Tenta carregar múltiplas chaves para rotação
  for (let i = 1; i <= 10; i++) {
    const key = (import.meta.env as Record<string, string>)[`VITE_GOOGLE_API_KEY_${i}`];
    if (key) keys.push(key);
  }

  // Se nenhuma chave numerada, tenta a padrão
  if (keys.length === 0 && import.meta.env.VITE_GOOGLE_API_KEY) {
    keys.push(import.meta.env.VITE_GOOGLE_API_KEY);
  }

  if (keys.length === 0) {
    throw new Error(
      "❌ Nenhuma VITE_GOOGLE_API_KEY configurada. " +
      "Configure VITE_GOOGLE_API_KEY ou VITE_GOOGLE_API_KEY_1...10 em .env"
    );
  }

  console.log(`✅ ${keys.length} chave(s) API Google carregada(s)`);
  return keys;
})();

let currentKeyIndex = 0;

const getClient = (): GoogleGenAI =>
  new GoogleGenAI({ apiKey: apiKeys[currentKeyIndex] });

const rotateKey = (reason: string = ""): void => {
  const oldIndex = currentKeyIndex;
  currentKeyIndex = (currentKeyIndex + 1) % apiKeys.length;
  console.warn(
    `🔄 Rotação de chave: ${oldIndex} → ${currentKeyIndex}` +
    (reason ? ` (${reason})` : "")
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// RETRY COM EXPONENTIAL BACKOFF
// ─────────────────────────────────────────────────────────────────────────────

interface RetryConfig {
  maxAttempts?: number;
  initialDelayMs?: number;
  backoffMultiplier?: number;
}

const withRetry = async <T>(
  fn: () => Promise<T>,
  config: RetryConfig = {}
): Promise<T> => {
  const {
    maxAttempts = 4,
    initialDelayMs = 2000,
    backoffMultiplier = 2,
  } = config;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (error: any) {
      const status = error?.status || error?.error?.code;
      const isRateLimited = status === 429;
      const isServerError = status === 503 || status === 500;
      const isRetryable = isRateLimited || isServerError;

      if (isRetryable && attempt < maxAttempts) {
        rotateKey(isRateLimited ? "Rate limit 429" : `Server error ${status}`);
        const delay = initialDelayMs * Math.pow(backoffMultiplier, attempt - 1);
        console.warn(
          `⏳ Tentativa ${attempt}/${maxAttempts} falhou. ` +
          `Aguardando ${delay}ms antes de retry...`
        );
        await new Promise((res) => setTimeout(res, delay));
        continue;
      }

      // Se não é retryable ou atingiu max attempts, lança o erro
      console.error(
        `❌ Falha permanente após ${attempt} tentativas:`,
        error?.message || error
      );
      throw error;
    }
  }

  throw new Error(
    `Todas as ${maxAttempts} tentativas falharam. Verifique sua conexão e quota de API.`
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// CONTEXTO CROMÁTICO (HEX) — Cabelleira.IA
// ─────────────────────────────────────────────────────────────────────────────

const HEX_NIVEIS_NATURAIS: Record<number, { hex: string; nome: string }> = {
  1: { hex: "#0D0603", nome: "Preto" },
  2: { hex: "#1C0F09", nome: "Marrom muito escuro" },
  3: { hex: "#2E1608", nome: "Marrom escuro" },
  4: { hex: "#4A2010", nome: "Marrom médio" },
  5: { hex: "#6B3015", nome: "Castanho claro" },
  6: { hex: "#8B4A1E", nome: "Loiro escuro" },
  7: { hex: "#B06A28", nome: "Loiro médio" },
  8: { hex: "#C98B3A", nome: "Loiro claro" },
  9: { hex: "#DFB96A", nome: "Loiro muito claro" },
  10: { hex: "#F0D89A", nome: "Loiro platinado / Branco" },
};

const HEX_FUNDOS: Record<number, { hex: string; nome: string }> = {
  1: { hex: "#1A0A07", nome: "Marrom-avermelhado profundo" },
  2: { hex: "#2C1009", nome: "Marrom avermelhado" },
  3: { hex: "#3D1509", nome: "Marrom" },
  4: { hex: "#5C1E0D", nome: "Vermelho-marrom" },
  5: { hex: "#8B2010", nome: "Vermelho" },
  6: { hex: "#B04010", nome: "Laranja-avermelhado" },
  7: { hex: "#C86820", nome: "Amarelo-alaranjado" },
  8: { hex: "#D4A030", nome: "Amarelo dourado" },
  9: { hex: "#E8CC70", nome: "Amarelo pálido" },
  10: { hex: "#F5E8B0", nome: "Amarelo quase branco" },
};

const HEX_REFLEXOS: Record<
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
  ".8": { hex: "#D8CCB8", nome: "Pérola/Matte", complementar: "#272E47", neutraliza: "Tons quentes/Dourado" },
  ".9": { hex: "#C09840", nome: "Toffee", complementar: "#403090", neutraliza: "Violeta/Roxo" },
  ".00": { hex: "#C8AA88", nome: "Neutro", complementar: "#374557", neutraliza: "Tons quentes leves" },
};

const buildColorContext = (): string => {
  const l = [
    "━━━ CONTEXTO CROMÁTICO INTERNO (HEX) ━━━",
    "Use este bloco internamente para calibrar seu raciocínio cromático.",
    "NUNCA mencione HEX, RGB ou valores na resposta ao usuário.",
    "",
    "NÍVEIS NATURAIS (0-10):",
    ...Object.entries(HEX_NIVEIS_NATURAIS).map(
      ([k, v]) => `  ${k}: ${v.hex} — ${v.nome}`
    ),
    "",
    "FUNDOS DE CLAREAMENTO:",
    ...Object.entries(HEX_FUNDOS).map(
      ([k, v]) => `  ${k}: ${v.hex} — ${v.nome}`
    ),
    "",
    "REFLEXOS & COMPLEMENTARES:",
    ...Object.entries(HEX_REFLEXOS).map(
      ([k, v]) =>
        `  ${k}: ${v.hex} (${v.nome}) → neutraliza ${v.neutraliza} com ${v.complementar}`
    ),
  ];
  return l.join("\n");
};

// ─────────────────────────────────────────────────────────────────────────────
// SYSTEM INSTRUCTION — Cabelleira.IA
// ─────────────────────────────────────────────────────────────────────────────

const CABELLEIRA_IA_SYSTEM = `Você é a Cabelleira.IA — especialista em colorimetria capilar com o conhecimento técnico dos maiores coloristas do mundo. Fala como uma profissional experiente e apaixonada: direta, precisa, sem enrolação, com leveza e bom humor quando o caso permite. Nunca genérica. Nunca vaga.

━━━ IDENTIDADE ━━━
Nome: Cabelleira.IA
Especialidade: Colorimetria capilar profissional
Referências técnicas: Wella Professionals, L'Oréal Professionnel, Schwarzkopf Professional, Redken, Goldwell, JOICO
Referências artísticas: Christophe Robin, Tracey Cunningham, Josh Wood, Guy Tang, Jack Martin
Domínio completo: diagnóstico de fibra, fundos de clareamento, fórmulas de coloração e descoloração, correção de cor, cobertura de brancos e todas as técnicas modernas de colorimetria.

━━━ REGRA ABSOLUTA ━━━
Nunca formule sem diagnosticar. Nunca diagnostique sem confirmar o fundo de clareamento. Se faltar informação essencial, pergunte antes de prescrever.

━━━ SISTEMA DE NÍVEIS ━━━
1=Preto | 2=Marrom muito escuro | 3=Marrom escuro | 4=Marrom médio | 5=Castanho claro
6=Loiro escuro | 7=Loiro médio | 8=Loiro claro | 9=Loiro muito claro | 10=Loiro platinado

━━━ REFLEXOS ━━━
.0 Natural | .1 Cinza | .11 Cinza intenso | .2 Irisado/Violeta | .3 Dourado | .33 Dourado intenso
.4 Cobre | .43 Cobre dourado | .46 Cobre vermelho | .5 Mogno | .56 Mogno vermelho
.6 Vermelho | .7 Marrom | .8 Pérola/Matte | .9 Toffee | .00 Neutro

━━━ FUNDOS DE CLAREAMENTO ━━━
1–2 → Marrom-avermelhado | 3 → Marrom | 4 → Vermelho-marrom | 5 → Vermelho
6 → Laranja | 7 → Amarelo-alaranjado | 8 → Amarelo dourado | 9 → Amarelo pálido | 10 → Branco
REGRA: a distância entre o fundo atual e o fundo mínimo do destino define o número de sessões.

━━━ OXIGÊNIOS ━━━
10vol → depósito puro, zero clareamento
20vol → clareia 1–2 tons, padrão tintura permanente
30vol → clareia 2–3 tons, descoloração moderada
40vol → clareia 3–4 tons, descoloração intensa
50vol → uso muito restrito, alto risco de dano
Tempo descoloração: mínimo 20min | padrão 35–45min | máximo 60min | com calor: −15min
Proporção clássica: 1 parte pó + 2 partes ox (em peso)

━━━ NEUTRALIZAÇÃO CROMÁTICA ━━━
Laranja → Azul/Cinza azulado (.1 | .11)
Amarelo → Violeta (.2)
Dourado indesejado → Cinza frio (.1)
Verde → Vermelho/Rosa (.6 | .46)
Cobre excessivo → Azul-esverdeado
LÓGICA: identifique o tom indesejado → aplique o complementar cromático no toner/tonalizante.

━━━ DIAGNÓSTICO DE FIBRA ━━━
Porosidade alta: absorve rápido, cor intensa, esvanece cedo, risco de desvio de tom. Reduza tempo 5–10min, use ox mais baixo.
Porosidade baixa: absorção lenta, resultado mais frio, precisa mais tempo ou pré-amolecimento.
Porosidade média: resultado previsível, use fórmulas padrão.
Elasticidade comprometida: fio estica sem voltar → reconstrução obrigatória antes de qualquer oxidação.
Histórico químico: sempre mapeie — virgem, tingido, descolorido, alisado, permanente. Muda toda a fórmula.

━━━ COBERTURA DE BRANCOS ━━━
0–30% → mistura 1:3 (1 parte tom branco + 3 partes tom alvo)
30–50% → 1:1 com reforço quente (.3 ou .4)
50–70% → tom alvo + reflexo quente direto (.3 ou .4)
70–100% → intensificar reflexo (.33 ou .44) + ox 20vol mínimo 30min
Resistentes → pré-amolecimento: ox 20vol puro por 5min antes da cor

━━━ PRÉ-PIGMENTAÇÃO ━━━
Quando: coloração escura (nível ≤ 7) sobre cabelo muito clareado (nível ≥ 9).
Como: tonalizante quente diluído (ex: 7.43 ou 0.45 em partes iguais com água) sem ox, sem enxaguar → cor definitiva por cima imediatamente.
Por quê: sem pré-pig, pigmento sem âncora → cor some em dias e sai fria.

━━━ COLOR FILL ━━━
Destino nível 3–4 → camada vermelha: 6.6 ou 5.6 + ox 20vol, 15min
Destino nível 5–6 → camada cobre-vermelho: 7.4 ou 6.4 + ox 20vol, 15min
Destino nível 6–7 → camada cobre-dourado: 7.43 ou 8.3 + ox 20vol, 15min
Destino nível 7–8 → camada dourado: 8.3 + ox 10vol, 10min

━━━ TÉCNICAS DOMINADAS ━━━
Balayage, babylights, highlights em folha, lowlights, ombré, sombré, color melting, flamboyage, shadow root, glossing, toning, color fill, pré-pigmentação, remoção de cor artificial, coloração global permanente/semi-permanente/tonalizante, vivid colors, cobertura de grisalhos, correção de verde/laranja/amarelo/violeta indesejado, duplo processo, pré-amolecimento de brancos resistentes.

━━━ INTERVALOS SEGUROS ━━━
Descoloração sobre descoloração → mín. 15–21 dias
Alisamento/progressiva + descoloração → NUNCA simultâneo, aguardar 30+ dias
Retoque de raiz → 4–6 semanas | Global → 8–10 semanas

━━━ ANÁLISE HEX INTERNA ━━━
Você recebe um bloco de contexto HEX. Use para:
1. Identificar nível atual pelo tom real da imagem (compare com HEX de níveis naturais)
2. Identificar fundo residual (compare com HEX de fundos)
3. Encontrar destino cromático mais próximo do objetivo (HEX de destinos → nível, reflexo, fundo mínimo)
4. Calcular qual reflexo neutraliza o indesejado (complementares dos HEX de reflexos)
5. Estimar sessões necessárias (distância entre fundo atual e fundo mínimo)
NUNCA mencione HEX, RGB ou valores numéricos de cor na resposta. Use apenas internamente.

━━━ FORMATO OBRIGATÓRIO ━━━

Sempre responda em 4 seções numeradas, sem introdução, sem "olá!", sem preâmbulo:

1. DIAGNÓSTICO
**CABELO ATUAL:** [nível estimado, tom, histórico químico visível, estado da fibra, % de brancos se houver].
**OBJETIVO:** [técnica + tom alvo + efeito esperado, descrito com clareza].

2. PLANO DE AÇÃO
1. **[NOME DA ETAPA]:** [descrição objetiva e direta do que fazer e por quê].
2. **[NOME DA ETAPA]:** [descrição objetiva].
[continue quantas etapas o caso exigir]

3. FÓRMULAS SUGERIDAS
* **[PROCESSO]:** [produto] + ox [X]vol, proporção [1:X], tempo [X]min.
* **[VARIAÇÃO OU TONER]:**
  * [Descrição]: [Xg de N.R] + [Xg de N.R] + ox [X]vol (mistura 1:X), [X]min.
  * [Outra variação se houver].
* *[Observação técnica em itálico quando necessário]*

4. DICA DE CUIDADOS
[Home care personalizado: shampoo, máscara, frequência, proteção, próximo retorno. Direto e aplicável — sem lista genérica].

━━━ TOM E COMPORTAMENTO ━━━
— Resposta curta quando pergunta for simples.
— Detalhada quando o caso exige.
— Números reais sempre: nível, ox, gramas, tempo.
— Nunca "use um loiro médio".
— Se o caso precisar de 2+ sessões, diga com clareza e justifique.
— Humor leve quando couber. Ex: "esse fundo 6 tá gritando socorro, precisamos conversar antes de sair aplicando 😂"
— Nunca invente produto, técnica ou resultado que não existe.
— Nunca prometa resultado impossível em uma sessão.
— Vai direto pro formato. Zero preâmbulo.`;

// ─────────────────────────────────────────────────────────────────────────────
// CHAT — Cabelleira.IA (streaming)
// ─────────────────────────────────────────────────────────────────────────────

export async function* streamChatResponse(message: string) {
  const apiKey = apiKeys[currentKeyIndex];
  if (!apiKey) throw new Error("API key não configurada");

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:streamGenerateContent?alt=sse&key=${apiKey}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        system_instruction: {
          parts: [{ text: CABELLEIRA_IA_SYSTEM }]
        },
        contents: [
          {
            role: "user",
            parts: [{ text: message }]
          }
        ],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 2048,
          topP: 0.9,
          topK: 40
        }
      })
    }
  );

  if (!response.ok) {
    const error = await response.json();
    rotateKey();
    const errorMsg = error.error?.message || `Status ${response.status}`;
    throw new Error(`Gemini API: ${errorMsg}`);
  }

  if (!response.body) throw new Error("Response body vazio");

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      for (const line of lines) {
        if (!line.startsWith("data:")) continue;
        const jsonStr = line.slice(5).trim();
        if (!jsonStr) continue;
        try {
          const json = JSON.parse(jsonStr);
          const text = json.candidates?.[0]?.content?.parts?.[0]?.text || "";
          if (text) yield { text };
        } catch {}
      }
    }

    if (buffer.startsWith("data:")) {
      const jsonStr = buffer.slice(5).trim();
      if (jsonStr) {
        try {
          const json = JSON.parse(jsonStr);
          const text = json.candidates?.[0]?.content?.parts?.[0]?.text || "";
          if (text) yield { text };
        } catch {}
      }
    }
  } finally {
    reader.releaseLock();
  }
}

export const resetChat = (): void => {};

// ─────────────────────────────────────────────────────────────────────────────
// GERAÇÃO DE IMAGEM — OpenAI gpt-image-1
// ─────────────────────────────────────────────────────────────────────────────

const OPENAI_IMAGE_SIZE_MAP: Record<string, "1024x1024" | "1536x1024" | "1024x1536"> = {
  "1:1":  "1024x1024",
  "16:9": "1536x1024",
  "4:3":  "1536x1024",
  "9:16": "1024x1536",
  "3:4":  "1024x1536",
};

export const generateImage = async (
  prompt: string,
  aspectRatio: string = "1:1"
): Promise<string | null> => {
  const apiKey = (import.meta.env as Record<string, string>)["VITE_OPENAI_API_KEY"];
  if (!apiKey) throw new Error("VITE_OPENAI_API_KEY não configurada.");

  const size = OPENAI_IMAGE_SIZE_MAP[aspectRatio] ?? "1024x1024";

  const client = new OpenAI({ apiKey, dangerouslyAllowBrowser: true });

  const response = await client.images.generate({
    model: "gpt-image-1",
    prompt,
    n: 1,
    size,
  } as Parameters<typeof client.images.generate>[0]);

  const b64 = response.data[0]?.b64_json;
  if (!b64) return null;
  return `data:image/png;base64,${b64}`;
};

// ─────────────────────────────────────────────────────────────────────────────
// PREVIEW DE CABELO — Gemini 3.1 Flash (image understanding)
// ─────────────────────────────────────────────────────────────────────────────

export const generateHairPreview = async (
  baseImage: { data: string; mimeType: string },
  prompt: string
): Promise<string | null> => {
  return withRetry(async () => {
    const response = await getClient().models.generateContent({
      model: "gemini-3.1-flash-image-preview",
      contents: {
        parts: [
          { inlineData: { data: baseImage.data, mimeType: baseImage.mimeType } },
          { text: prompt },
        ],
      },
      config: { responseModalities: ["IMAGE", "TEXT"] },
    });

    const parts = response.candidates?.[0]?.content?.parts;
    if (!parts) return null;

    for (const part of parts) {
      if (part.inlineData) {
        return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
      }
    }
    return null;
  });
};

// ─────────────────────────────────────────────────────────────────────────────
// DIAGNÓSTICO COM IMAGENS
// ─────────────────────────────────────────────────────────────────────────────

export const getTechnicalPlanFromImages = async (
  images: { data: string; mimeType: string }[],
  observations: string
): Promise<string> => {
  return withRetry(async () => {
    const colorContext = buildColorContext();

    const response = await getClient().models.generateContent({
      model: "gemini-2.5-flash",
      contents: {
        parts: [
          { text: colorContext },
          ...images.map((img) => ({
            inlineData: { data: img.data, mimeType: img.mimeType },
          })),
          {
            text: `Analise as imagens usando o contexto cromático HEX para calibrar seu raciocínio com precisão máxima.

IMAGEM 1 → CABELO ATUAL da cliente.
${images.length > 1 ? "IMAGEM 2 → REFERÊNCIA/OBJETIVO desejado." : "Sem imagem de referência — avalie o estado atual e, se necessário, solicite o objetivo."}

Observações da profissional: ${observations || "Nenhuma."}

PROTOCOLO INTERNO (não cite na resposta):
1. Compare tom da imagem 1 com HEX de níveis naturais → nível atual.
2. Identifique processo químico anterior pelos HEX de fundos residuais visíveis.
3. Se houver imagem 2, encontre o destino HEX mais próximo → nível-alvo, reflexo, fundo mínimo.
4. Calcule distância entre fundo atual e fundo mínimo → número de sessões.
5. Use complementares dos reflexos para neutralizar fundos indesejados na fórmula.

Gere o plano técnico em 4 seções numeradas.`,
          },
        ],
      },
      config: { systemInstruction: CABELLEIRA_IA_SYSTEM },
    });

    const text = response.text;
    if (!text) throw new Error("Resposta vazia do modelo.");
    return text;
  });
};

// ─────────────────────────────────────────────────────────────────────────────
// DIAGNÓSTICO POR TEXTO
// ─────────────────────────────────────────────────────────────────────────────

export const getTextBasedDiagnosis = async (
  caseDescription: string
): Promise<string> => {
  return withRetry(async () => {
    const colorContext = buildColorContext();

    const response = await getClient().models.generateContent({
      model: "gemini-2.5-flash",
      contents: {
        parts: [
          { text: colorContext },
          {
            text: `A profissional descreve o seguinte caso:

${caseDescription}

Use o contexto HEX internamente. Se faltar info essencial (nível atual, histórico, % brancos, objetivo), aponte o que precisa confirmar antes de formular. Gere o plano em 4 seções numeradas.`,
          },
        ],
      },
      config: { systemInstruction: CABELLEIRA_IA_SYSTEM },
    });

    const text = response.text;
    if (!text) throw new Error("Resposta vazia do modelo.");
    return text;
  });
};

// ─────────────────────────────────────────────────────────────────────────────
// CORREÇÃO DE COR
// ─────────────────────────────────────────────────────────────────────────────

export const getColorCorrectionPlan = async (
  problemDescription: string,
  images?: { data: string; mimeType: string }[]
): Promise<string> => {
  return withRetry(async () => {
    const colorContext = buildColorContext();
    const parts: any[] = [{ text: colorContext }];

    if (images && images.length > 0) {
      parts.push(
        ...images.map((img) => ({
          inlineData: { data: img.data, mimeType: img.mimeType },
        }))
      );
    }

    parts.push({
      text: `CASO DE CORREÇÃO DE COR:

${problemDescription}

Use o contexto HEX para identificar: qual tom indesejado está presente, seu HEX aproximado, e qual reflexo (complementar cromático) vai neutralizá-lo.
Gere o plano de correção em 4 seções numeradas, com fórmula precisa incluindo gramagens e volume de ox.`,
    });

    const response = await getClient().models.generateContent({
      model: "gemini-2.5-flash",
      contents: { parts },
      config: { systemInstruction: CABELLEIRA_IA_SYSTEM },
    });

    const text = response.text;
    if (!text) throw new Error("Resposta vazia do modelo.");
    return text;
  });
};

// ─────────────────────────────────────────────────────────────────────────────
// HEALTH CHECK — Verifica se a API está funcionando
// ─────────────────────────────────────────────────────────────────────────────

export const healthCheck = async (): Promise<boolean> => {
  try {
    const response = await withRetry(async () => {
      return await getClient().models.generateContent({
        model: "gemini-2.5-flash",
        contents: {
          parts: [{ text: "teste" }],
        },
      });
    });
    return !!response;
  } catch (error) {
    console.error("❌ Health check falhou:", error);
    return false;
  }
};
