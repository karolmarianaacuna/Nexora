export type RiskProfile = 'conservador' | 'moderado' | 'dinamico';

export interface AiResponse {
  text: string;
  source: 'api' | 'fallback';
  model?: string;
}

const GEMINI_MODELS = [
  'gemini-3.8-flash',
  'gemini-3.6-flash',
  'gemini-3.5-flash-lite',
  'gemini-3.1-flash-lite',
  'gemini-flash-latest',
] as const;

const SYSTEM_INSTRUCTION =
  'Eres el guía financiero de Nexora en Latinoamérica. ' +
  'Explica en español claro, cercano y sin tecnicismos, para personas que quizá nunca tuvieron banco. ' +
  'Ayuda a entender riesgos y escenarios, pero nunca des órdenes ni prometas ganancias garantizadas. ' +
  'Responde en máximo 3 o 4 oraciones cortas.';

async function callGeminiWithFallback(prompt: string): Promise<AiResponse | null> {
  const apiKey = (import.meta.env.VITE_GEMINI_API_KEY as string | undefined)?.trim();
  if (!apiKey) {
    return null;
  }

  for (const model of GEMINI_MODELS) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000);

      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-goog-api-key': apiKey,
          },
          signal: controller.signal,
          body: JSON.stringify({
            systemInstruction: {
              parts: [{ text: SYSTEM_INSTRUCTION }],
            },
            contents: [{ role: 'user', parts: [{ text: prompt }] }],
            generationConfig: {
              temperature: 0.5,
              maxOutputTokens: 220,
            },
          }),
        },
      );

      clearTimeout(timeoutId);

      if (!response.ok) {
        continue;
      }

      const data = (await response.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
        }>;
      };

      const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
      if (text) {
        return { text, source: 'api', model };
      }
    } catch {
      // Intenta con el siguiente modelo disponible
      continue;
    }
  }

  return null;
}

const LOCAL_PROFILE_EXPLANATIONS: Record<RiskProfile, string> = {
  conservador:
    'El perfil Conservador prioriza cuidar tu plata. La mayor parte se mantiene en dólares digitales estables para protegerte de la inflación, con cambios muy suaves día a día.',
  moderado:
    'El perfil Moderado busca un equilibrio: combina dólares digitales para dar estabilidad con una parte pequeña en oro o activos de crecimiento. Puede subir o bajar un poco, pero apunta a crecer en el tiempo.',
  dinamico:
    'El perfil Dinámico busca mayor crecimiento a mediano o largo plazo. Incluye más variación (como fracciones de Bitcoin y oro), así que es normal ver subidas y bajadas temporales.',
};

export async function explainInvestmentProfile(
  profile: RiskProfile,
  horizonLabel: string,
  amountUsd: number,
): Promise<AiResponse> {
  const prompt =
    `Explica de forma muy sencilla qué significa el perfil de inversión "${profile}" ` +
    `para alguien que quiere simular $${amountUsd} USD a un plazo de ${horizonLabel}.`;

  const apiResult = await callGeminiWithFallback(prompt);
  if (apiResult) {
    return apiResult;
  }

  return {
    text: LOCAL_PROFILE_EXPLANATIONS[profile],
    source: 'fallback',
  };
}

export async function recommendStrategy(
  goal: 'inflacion' | 'crecer' | 'emergencia',
  amountUsd: number,
): Promise<AiResponse> {
  const goalLabels: Record<typeof goal, string> = {
    inflacion: 'proteger sus ahorros de la inflación',
    crecer: 'hacer crecer su dinero a mediano plazo',
    emergencia: 'tener un fondo de emergencia disponible',
  };

  const prompt =
    `Una persona quiere ${goalLabels[goal]} con $${amountUsd} USD simulados. ` +
    'Recomiéndale en lenguaje simple qué perfil (Conservador, Moderado o Dinámico) le conviene explorar y por qué.';

  const apiResult = await callGeminiWithFallback(prompt);
  if (apiResult) {
    return apiResult;
  }

  const localRecommendations: Record<typeof goal, string> = {
    inflacion:
      `Para proteger $${amountUsd} USD de la inflación sin sobresaltos, el perfil Conservador es un buen punto de partida: prioriza dólares digitales estables y mantiene tu plata disponible.`,
    crecer:
      `Si buscas hacer crecer $${amountUsd} USD con calma, el perfil Moderado equilibra dólares digitales con una parte en oro y activos de crecimiento.`,
    emergencia:
      `Para un fondo de emergencia, conviene el perfil Conservador: tu dinero se mantiene estable y puedes retirarlo cuando lo necesites sin esperar años.`,
  };

  return {
    text: localRecommendations[goal],
    source: 'fallback',
  };
}

export async function askAcademyGuide(question: string): Promise<AiResponse> {
  const cleanQuestion = question.trim();
  if (!cleanQuestion) {
    return {
      text: 'Escríbeme cualquier duda sobre dólares digitales, riesgo o cómo empezar a invertir.',
      source: 'fallback',
    };
  }

  const apiResult = await callGeminiWithFallback(cleanQuestion);
  if (apiResult) {
    return apiResult;
  }

  const lower = cleanQuestion.toLowerCase();
  if (lower.includes('riesgo') || lower.includes('perder')) {
    return {
      text: 'El riesgo es qué tanto puede subir o bajar el valor de tu inversión en el corto plazo. Si necesitas la plata pronto, conviene un perfil Conservador; si puedes esperar más tiempo, puedes explorar Moderado.',
      source: 'fallback',
    };
  }
  if (lower.includes('dólar') || lower.includes('dolar') || lower.includes('inflación') || lower.includes('inflacion')) {
    return {
      text: 'Los dólares digitales son una forma de guardar tu dinero en una moneda más estable que el peso local, ayudando a que no pierda valor cuando suben los precios.',
      source: 'fallback',
    };
  }

  return {
    text: 'Para empezar sin complicarte, lo ideal es practicar primero en el Simulador con dinero ficticio, elegir un monto cómodo y revisar cómo se comporta cada escenario antes de usar dinero real.',
    source: 'fallback',
  };
}
