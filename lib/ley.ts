import articulos from "../data/articulos-lfpdppp-2025.json";
import type { CriterioId } from "./types";

export const UMA_DEFAULT = articulos.uma_2026.valor_diario_mxn;
export const UMA_FUENTE = articulos.uma_2026.fuente;
export const UMA_VIGENCIA = `Vigente del ${articulos.uma_2026.vigencia_desde} al ${articulos.uma_2026.vigencia_hasta}`;
export const AUTORIDAD = articulos.metadata.autoridad;
export const AUTORIDAD_FUNDAMENTO = articulos.metadata.autoridad_fundamento;
export const ART_58_LITERAL = articulos.lfpdppp_2025.art_58;
export const ART_59_LITERAL = articulos.lfpdppp_2025.art_59;

export function umaDiariaMxn(): number {
  const raw = process.env.UMA_MXN_VALUE;
  if (raw && raw.trim()) {
    const n = Number(raw);
    if (Number.isFinite(n) && n > 0) return n;
  }
  return UMA_DEFAULT;
}

export function literalDe(id: CriterioId): string {
  return articulos.por_criterio[id].articulo_literal;
}

export function fundamentoDe(id: CriterioId): string {
  return articulos.por_criterio[id].fundamento;
}

export function articuloKeyDe(id: CriterioId): string {
  return articulos.por_criterio[id].articulo_key;
}
