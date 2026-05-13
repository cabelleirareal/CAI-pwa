// ---------------------------------------------------------------------------
// Preview de cabelo — Descrição visual realista
// Usa Gemini para gerar descrição detalhada do resultado
// ---------------------------------------------------------------------------
export const generateHairPreview = async (
  baseImage: { data: string; mimeType: string },
  prompt: string
): Promise<string | null> => {
  try {
    const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
    if (!apiKey) throw new Error('VITE_GEMINI_API_KEY não configurada.');

    // Converter para base64 se necessário
    let base64Image = baseImage.data;
    if (base64Image.includes(',')) {
      base64Image = base64Image.split(',')[1];
    }

    // Usar Gemini Vision para analisar e descrever o resultado esperado
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [
                {
                  inlineData: {
                    mimeType: 'image/jpeg',
                    data: base64Image
                  }
                },
                {
                  text: `Analise esta foto de cabelo e descreva como ficaria aplicando este plano: "${prompt}"\n\nForneca uma descrição visual realista em 2-3 linhas sobre como o cabelo ficaria.`
                }
              ]
            }
          ]
        })
      }
    );

    if (!response.ok) {
      const error = await response.json();
      console.error('Gemini preview error:', error);
      return null;
    }

    const data = await response.json();
    const description = data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (description) {
      return description;
    }
    return null;
  } catch (error) {
    console.error('Error generating preview:', error);
    return null;
  }
};
