import Anthropic from "@anthropic-ai/sdk";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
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

function modelo(proveedor: "openai" | "anthropic"): string {
  const pedido = process.env.LLM_MODEL?.trim();
  if (proveedor === "anthropic") {
    if (!pedido || pedido.startsWith("gpt")) return "claude-sonnet-4-5";
    return pedido;
  }
  if (!pedido || pedido.startsWith("claude")) return "gpt-4o-mini";
  return pedido;
}

function proveedor(): "openai" | "anthropic" {
  const pedido = process.env.LLM_PROVIDER?.trim().toLowerCase();
  const openai = Boolean(process.env.OPENAI_API_KEY);
  const anthropic = Boolean(process.env.ANTHROPIC_API_KEY);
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

async function juzgarOpenAI(texto: string): Promise<JuicioLLM> {
  const cliente = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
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
  const cliente = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  const respuesta = await cliente.messages.parse({
    model: modelo("anthropic"),
    max_tokens: 8000,
    temperature: 0,
    system: SISTEMA,
    messages: [{ role: "user", content: `Audita este aviso de privacidad:\n\n${texto}` }],
    output_config: { format: zodOutputFormat(juicioSchema) },
  });
  if (!respuesta.parsed_output) throw new Error("El modelo no devolvió JSON utilizable.");
  return aJuicio(respuesta.parsed_output);
}

export async function juzgarConLLM(texto: string): Promise<JuicioLLM> {
  const elegido = proveedor();
  return elegido === "anthropic" ? juzgarAnthropic(texto) : juzgarOpenAI(texto);
}

export function hayLlaveDeModelo(): boolean {
  return Boolean(process.env.OPENAI_API_KEY?.trim() || process.env.ANTHROPIC_API_KEY?.trim());
}
