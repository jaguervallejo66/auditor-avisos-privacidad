import { identificarCaso } from "@/lib/casos";
import { hayLlaveDeModelo, juzgarConLLM } from "@/lib/llm";
import { narrativaPorCaso } from "@/lib/mock";
import { aplicarReglas } from "@/lib/rules";
import { NextResponse } from "next/server";
import { z } from "zod";

export const maxDuration = 60;

const cuerpoSchema = z.object({
  texto: z.string().trim().min(30).max(80_000),
});

export async function POST(request: Request) {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json({ error: "El cuerpo de la solicitud no es JSON." }, { status: 400 });
  }

  const cuerpo = cuerpoSchema.safeParse(json);
  if (!cuerpo.success) {
    return NextResponse.json(
      { error: "Pegue el texto completo del aviso. Hacen falta al menos 30 caracteres." },
      { status: 400 },
    );
  }

  const { texto } = cuerpo.data;
  const caso = identificarCaso(texto);
  const narrativa = caso ? narrativaPorCaso(caso.id) : null;
  const mockForzado = process.env.MOCK_MODE?.trim().toLowerCase() === "true";
  const hayLlave = hayLlaveDeModelo();

  if (mockForzado || !hayLlave) {
    const resultado = aplicarReglas(texto, null, mockForzado ? "mock" : "fallback", narrativa);
    return NextResponse.json(resultado);
  }

  try {
    const juicio = await juzgarConLLM(texto);
    const resultado = aplicarReglas(texto, juicio, "llm");
    return NextResponse.json(resultado);
  } catch (err) {
    console.error("[audit] LLM failed, falling back:", err);
    const resultado = aplicarReglas(texto, null, "fallback", narrativa);
    return NextResponse.json(resultado);
  }
}
