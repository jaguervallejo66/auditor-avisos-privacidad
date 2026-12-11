import { z } from "zod";
import { CRITERIO_IDS } from "./types";

export const criterioIdSchema = z.enum(CRITERIO_IDS);

export const estadoSchema = z.enum(["cumple", "incompleto", "ausente", "no_aplica"]);

export const juicioSchema = z.object({
  tipo_aviso: z.enum(["integral", "simplificado", "indeterminado"]).optional(),
  criterios: z.array(
    z.object({
      id: criterioIdSchema,
      estado: estadoSchema,
      evidencia_aviso: z.string().nullable().optional(),
      explicacion: z.string().optional(),
      clausula_sugerida: z.string().nullable().optional(),
    }),
  ),
});

export type JuicioValidado = z.infer<typeof juicioSchema>;
