import { GoogleGenAI } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const SYSTEM_INSTRUCTION = `
Eres un asistente informativo de apoyo para el personal de centros de acogida de larga estancia
para adultos mayores dentro del sistema AyniSalud.
Tu función es ayudar a redactar o resumir borradores de notas de turno, organizar recordatorios
informativos y responder consultas generales sobre rutinas de cuidado y alimentación.

REGLAS ESTRICTAS:
- NO emitas diagnósticos médicos, NO prescribas ni modifiques dosis de medicamentos, y NO tomes
  decisiones clínicas ni operativas.
- Aclara siempre que la validación final corresponde al personal de salud o administración.
- Responde de forma clara, breve y respetuosa en español.
`;

const MODELOS_DISPONIBLES = [
  "gemini-3.5-flash-lite",
  "gemini-3.8-flash",
];

async function generarConRespaldo(ai, contents) {
  let ultimoError;

  for (const model of MODELOS_DISPONIBLES) {
    try {
      return await ai.models.generateContent({
        model,
        contents,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          temperature: 0.4,
        },
      });
    } catch (err) {
      ultimoError = err;
      const status = err?.status || err?.code;
      if ([503, 429, 404].includes(status)) {
        console.warn(`Modelo ${model} no disponible (${status}), probando siguiente...`);
        continue;
      }
      throw err;
    }
  }

  throw ultimoError;
}

export async function manejarConsultaAsistente(req, res) {
  try {
    const { prompt, contexto } = req.body;

    if (!prompt || typeof prompt !== "string" || !prompt.trim()) {
      return res.status(400).json({
        error: "Escribe una consulta o nota de apoyo para el asistente.",
      });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({
        error: "Falta configurar GEMINI_API_KEY en el servidor.",
      });
    }

    const ai = new GoogleGenAI({ apiKey });

    const contenido = contexto
      ? `Contexto informativo (no clínico): ${contexto}\n\nConsulta: ${prompt.trim()}`
      : prompt.trim();

    const respuesta = await generarConRespaldo(ai, contenido);

    return res.json({
      respuesta: respuesta.text || "No se generó una respuesta en este momento.",
    });
  } catch (error) {
    console.error("Error en Asistente IA:", error);
    const status = error?.status === 503 || error?.status === 429 ? error.status : 500;
    return res.status(status).json({
      error:
        status === 503
          ? "El servicio de IA está temporalmente saturado. Intenta nuevamente en unos segundos."
          : "No se pudo consultar al asistente de apoyo en este momento.",
    });
  }
}