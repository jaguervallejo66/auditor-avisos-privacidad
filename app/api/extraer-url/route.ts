import { ErrorExtraccion, extraerAvisoDesdeUrl } from "@/lib/extraer-url";
import { NextResponse } from "next/server";
import { z } from "zod";

const cuerpoSchema = z.object({
  url: z.string().trim().min(1).max(2000),
});

export async function POST(request: Request) {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Escriba una URL pública que empiece por http:// o https://." },
      { status: 400 },
    );
  }

  const cuerpo = cuerpoSchema.safeParse(json);
  if (!cuerpo.success) {
    return NextResponse.json(
      { error: "Escriba una URL pública que empiece por http:// o https://." },
      { status: 400 },
    );
  }

  try {
    const aviso = await extraerAvisoDesdeUrl(cuerpo.data.url);
    return NextResponse.json(aviso);
  } catch (error) {
    if (error instanceof ErrorExtraccion) {
      return NextResponse.json({ error: error.mensaje }, { status: error.estado });
    }
    return NextResponse.json(
      { error: "No se pudo obtener el aviso. Puede pegar el texto manualmente." },
      { status: 502 },
    );
  }
}
