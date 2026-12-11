import Anthropic from "@anthropic-ai/sdk";
import OpenAI from "openai";
import { zodResponseFormat } from "openai/helpers/zod";
import { CRITERIOS } from "./criterios";
import { juicioSchema, type JuicioValidado } from "./schema";
import { CRITERIO_IDS, type JuicioLLM } from "./types";

const SISTEMA = `Eres abogado revisor de avisos de privacidad en México, bajo la LFPDPPP publicada en el DOF el 20 de marzo de 2025 y reformada el 14 de noviembre de 2025.
La autoridad es la Secretaría Anticorrupción y Buen Gobierno (artículo 2, fracción XV), no el INAI ni el IFAI.
Juzga el aviso. No redactes artículos de la ley, no calcules multas ni UMAs y no inventes citas que no estén en el texto.
Cada criterio tiene su propio estado: cumple, incompleto, ausente o no_aplica. No los colapses en un booleano.
Reglas que el código volverá a aplicar y que no puedes contradecir:
- Si el aviso solo describe un proveedor o encargado que trata datos por cuenta del responsable, y no hay transferencia a terceros, art35_clausula_transferencias es no_aplica. Eso es remisión (Reglamento, artículo 53), no transferencia (artículo 35).
- Si hay datos sensibles y el consentimiento es solo tácito, art8_sensibles_escrito es incompleto.
- Si no hay datos sensibles, art8_sensibles_escrito es no_aplica.
- La evidencia debe ser un fragmento literal del aviso.
Criterios, por id:
${CRITERIO_IDS.map((id) => `- ${id}: ${CRITERIOS[id].criterio}`).join("\n")}`;

/**
 * Tope enviado al modelo. Un aviso muy largo (más de ~35 000 caracteres,
 * p. ej. uno de 50 KB) se recorta a este máximo. Por debajo se envía completo.
 */
const TOPE_AVISO = 45_000;
const COLA_AVISO = 12_000;
const MARCA_RECORTE =
  "\n\n[Se omitió un tramo intermedio del aviso para el análisis. Se conservan el inicio y el cierre.]\n\n";

/** JSON Schema de juicioSchema. La respuesta se vuelve a validar con Zod. */
const ESQUEMA_AUDITORIA = {
  type: "object",
  additionalProperties: false,
  required: ["criterios"],
  properties: {
    tipo_aviso: {
      type: "string",
      enum: ["integral", "simplificado", "indeterminado"],
      description: "Modalidad del aviso.",
    },
    criterios: {
      type: "array",
      description: "Un juicio por cada criterio indicado en las instrucciones.",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["id", "estado"],
        properties: {
          id: { type: "string", enum: [...CRITERIO_IDS] },
          estado: {
            type: "string",
            enum: ["cumple", "incompleto", "ausente", "no_aplica"],
          },
          evidencia_aviso: {
            type: ["string", "null"],
            description: "Fragmento literal del aviso, o null si no hay cita.",
          },
          explicacion: { type: "string" },
          clausula_sugerida: {
            type: ["string", "null"],
            description: "Cláusula sugerida cuando el criterio falla, o null.",
          },
        },
      },
    },
  },
} satisfies Anthropic.Tool.InputSchema;

export function modelo(proveedor: "openai" | "anthropic"): string {
  const pedido = process.env.LLM_MODEL?.trim();
  if (proveedor === "anthropic") {
    // Haiku 4.5 responde dentro del límite de 60 s de Vercel y acepta tool_choice forzado.
    // ANTHROPIC_MODEL lo sustituye. LLM_MODEL también, si no es un modelo de OpenAI.
    if (pedido && !pedido.startsWith("gpt") && !process.env.ANTHROPIC_MODEL?.trim()) return pedido;
    return (process.env.ANTHROPIC_MODEL || "claude-haiku-4-5").trim() || "claude-haiku-4-5";
  }
  if (!pedido || pedido.startsWith("claude")) return "gpt-4o-mini";
  return pedido;
}

function llave(nombre: "OPENAI_API_KEY" | "ANTHROPIC_API_KEY"): string | undefined {
  const valor = process.env[nombre]?.trim();
  return valor ? valor : undefined;
}

function proveedor(): "openai" | "anthropic" {
  const pedido = process.env.LLM_PROVIDER?.trim().toLowerCase();
  const openai = Boolean(llave("OPENAI_API_KEY"));
  const anthropic = Boolean(llave("ANTHROPIC_API_KEY"));
  if (pedido === "anthropic" && anthropic) return "anthropic";
  if (pedido === "openai" && openai) return "openai";
  if (openai) return "openai";
  if (anthropic) return "anthropic";
  throw new Error("No hay clave de API configurada.");
}

function aJuicio(validado: JuicioValidado): JuicioLLM {
  return {
    tipo_aviso: validado.tipo_aviso,
    criterios: validado.criterios.map((criterio) => ({
      id: criterio.id,
      estado: criterio.estado,
      evidencia_aviso: criterio.evidencia_aviso ?? null,
      explicacion: criterio.explicacion ?? "",
      clausula_sugerida: criterio.clausula_sugerida ?? null,
    })),
  };
}

function cortarAlCierre(fragmento: string): string {
  const parrafo = fragmento.lastIndexOf("\n\n");
  if (parrafo >= 0 && parrafo >= fragmento.length - 1_500) return fragmento.slice(0, parrafo).trimEnd();
  const oracion = fragmento.lastIndexOf(". ");
  if (oracion >= 0 && oracion >= fragmento.length - 800) return fragmento.slice(0, oracion + 1).trimEnd();
  const espacio = fragmento.lastIndexOf(" ");
  if (espacio >= 0 && espacio >= fragmento.length - 200) return fragmento.slice(0, espacio).trimEnd();
  return fragmento.trimEnd();
}

function cortarAlInicio(fragmento: string): string {
  const parrafo = fragmento.indexOf("\n\n");
  if (parrafo !== -1 && parrafo <= 1_500) return fragmento.slice(parrafo + 2).trimStart();
  const oracion = fragmento.indexOf(". ");
  if (oracion !== -1 && oracion <= 800) return fragmento.slice(oracion + 2).trimStart();
  const espacio = fragmento.indexOf(" ");
  if (espacio !== -1 && espacio <= 200) return fragmento.slice(espacio + 1).trimStart();
  return fragmento.trimStart();
}

/** Recorta avisos por encima de TOPE_AVISO sin partir palabras y sin perder el cierre. */
export function prepararAviso(texto: string): string {
  if (texto.length <= TOPE_AVISO) return texto;

  const cabezaMax = TOPE_AVISO - COLA_AVISO - MARCA_RECORTE.length;
  const cabeza = cortarAlCierre(texto.slice(0, cabezaMax));
  const cola = cortarAlInicio(texto.slice(-COLA_AVISO));
  const recortado = `${cabeza}${MARCA_RECORTE}${cola}`.slice(0, TOPE_AVISO);
  console.info(`[llm] aviso de ${texto.length} caracteres recortado a ${recortado.length}`);
  return recortado;
}

async function juzgarOpenAI(texto: string): Promise<JuicioLLM> {
  const cliente = new OpenAI({ apiKey: llave("OPENAI_API_KEY") });
  const respuesta = await cliente.chat.completions.parse({
    model: modelo("openai"),
    temperature: 0,
    messages: [
      { role: "system", content: SISTEMA },
      { role: "user", content: `Audita este aviso de privacidad:\n\n${texto}` },
    ],
    response_format: zodResponseFormat(juicioSchema, "auditoria_aviso"),
  });
  const parsed = respuesta.choices[0]?.message?.parsed;
  if (!parsed) throw new Error("El modelo no devolvió JSON utilizable.");
  return aJuicio(parsed);
}

async function juzgarAnthropic(texto: string): Promise<JuicioLLM> {
  // 50 s y sin reintentos: si el aviso tarda, /api/audit cae al motor determinista
  // antes del 504 de Vercel (maxDuration = 60). El SDK reintenta por defecto.
  const cliente = new Anthropic({
    apiKey: llave("ANTHROPIC_API_KEY"),
    timeout: 50_000,
    maxRetries: 0,
  });
  // El SDK manda anthropic-version 2026-10-21. En esa versión, temperature responde 400.
  const respuesta = await cliente.messages.create({
    model: modelo("anthropic"),
    max_tokens: 8000,
    system: SISTEMA,
    messages: [{ role: "user", content: `Audita este aviso de privacidad:\n\n${texto}` }],
    tools: [
      {
        name: "registrar_auditoria",
        description:
          "Registra el juicio del aviso: modalidad y un estado por criterio, con evidencia literal del texto.",
        input_schema: ESQUEMA_AUDITORIA,
      },
    ],
    tool_choice: { type: "tool", name: "registrar_auditoria", disable_parallel_tool_use: true },
  });

  const bloque = respuesta.content.find(
    (parte) => parte.type === "tool_use" && parte.name === "registrar_auditoria",
  );
  if (!bloque || bloque.type !== "tool_use") {
    throw new Error(
      `El modelo no devolvió registrar_auditoria (stop_reason: ${respuesta.stop_reason ?? "desconocido"}).`,
    );
  }

  const entrada = typeof bloque.input === "string" ? JSON.parse(bloque.input) : bloque.input;
  return aJuicio(juicioSchema.parse(entrada));
}

export async function juzgarConLLM(texto: string): Promise<JuicioLLM> {
  const elegido = proveedor();
  const aviso = prepararAviso(texto);
  return elegido === "anthropic" ? juzgarAnthropic(aviso) : juzgarOpenAI(aviso);
}

export function hayLlaveDeModelo(): boolean {
  return Boolean(process.env.OPENAI_API_KEY?.trim() || process.env.ANTHROPIC_API_KEY?.trim());
}
