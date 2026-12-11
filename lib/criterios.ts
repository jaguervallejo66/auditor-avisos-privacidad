import type { CriterioId, GrupoCriterio } from "./types";

export interface MetaCriterio {
  criterio: string;
  grupo: GrupoCriterio;
  infraccion: string;
  multa_uma: string;
  orden: number;
}

/**
 * Metadatos de presentación. El fundamento y el texto literal salen de
 * data/articulos-lfpdppp-2025.json (por_criterio), no de este mapa.
 * La columna temática R01–R09 del checklist de referencia queda anotada
 * solo como orientación; la clave operativa es el CriterioId.
 */
export const CRITERIOS: Record<CriterioId, MetaCriterio> = {
  art15_fr1_identidad_domicilio: {
    criterio: "Identidad y domicilio del responsable",
    grupo: "aviso",
    infraccion: "Art. 58, fracción V",
    multa_uma: "100 a 160,000 UMA (Art. 59, fracción II)",
    orden: 1,
  },
  art15_fr2_datos_y_sensibles: {
    criterio: "Datos personales tratados, identificando los sensibles",
    grupo: "aviso",
    infraccion: "Art. 58, fracción V",
    multa_uma: "100 a 160,000 UMA (Art. 59, fracción II)",
    orden: 2,
  },
  art15_fr3_finalidades_consentimiento: {
    criterio: "Finalidades del tratamiento, distinguiendo las que requieren consentimiento",
    grupo: "aviso",
    infraccion: "Art. 58, fracciones V y IX",
    multa_uma: "100 a 160,000 UMA (fr. V) · 200 a 320,000 UMA (fr. IX)",
    orden: 3,
  },
  art15_fr4_limitar_uso: {
    criterio: "Opciones y medios para limitar el uso o divulgación",
    grupo: "aviso",
    infraccion: "Art. 58, fracción V",
    multa_uma: "100 a 160,000 UMA (Art. 59, fracción II)",
    orden: 4,
  },
  art15_fr5_derechos_arco: {
    criterio: "Mecanismos para ejercer los derechos ARCO",
    grupo: "aviso",
    infraccion: "Art. 58, fracciones V y XVII",
    multa_uma: "100 a 160,000 UMA (fr. V) · 200 a 320,000 UMA (fr. XVII)",
    orden: 5,
  },
  art15_fr6_cambios_aviso: {
    criterio: "Procedimiento y medio para comunicar cambios al aviso",
    grupo: "aviso",
    infraccion: "Art. 58, fracción V",
    multa_uma: "100 a 160,000 UMA (Art. 59, fracción II)",
    orden: 6,
  },
  art8_sensibles_escrito: {
    criterio: "Consentimiento expreso y por escrito para datos sensibles",
    grupo: "consentimiento",
    infraccion: "Art. 58, fracción XIII",
    multa_uma: "200 a 320,000 UMA, hasta el doble si son sensibles (Art. 59, fracciones III y IV)",
    orden: 7,
  },
  art7_financieros_expreso: {
    criterio: "Consentimiento expreso para datos financieros o patrimoniales",
    grupo: "consentimiento",
    infraccion: "Art. 58, fracción XIII",
    multa_uma: "200 a 320,000 UMA (Art. 59, fracción III)",
    orden: 8,
  },
  art7_revocacion: {
    criterio: "Mecanismo para revocar el consentimiento",
    grupo: "consentimiento",
    infraccion: "Art. 7, último párrafo",
    multa_uma: "Obligación del aviso; no se cuantifica por sí sola en las fracciones II y III del art. 59",
    orden: 9,
  },
  art35_clausula_transferencias: {
    criterio: "Cláusula de transferencias a terceros (distinta de la remisión a encargado)",
    grupo: "transferencias",
    infraccion: "Art. 58, fracciones X, XII y XIII",
    multa_uma: "200 a 320,000 UMA (Art. 59, fracción III)",
    orden: 10,
  },
  reg14_negativa_secundarias: {
    criterio: "Mecanismo para negar finalidades secundarias",
    grupo: "reglamento",
    infraccion: "Art. 14, Reglamento de la LFPDPPP (2011)",
    multa_uma: "Complemento reglamentario; la multa de la Ley se calcula por los supuestos del art. 59",
    orden: 11,
  },
  reg14_cookies: {
    criterio: "Cookies y tecnologías de rastreo: aviso y forma de deshabilitarlas",
    grupo: "reglamento",
    infraccion: "Art. 14, párrafo tercero, Reglamento de la LFPDPPP (2011)",
    multa_uma: "Complemento reglamentario",
    orden: 12,
  },
  art16_simplificado: {
    criterio: "Aviso simplificado: fracciones I a IV y liga al aviso integral",
    grupo: "modalidad",
    infraccion: "Art. 16, fracción II",
    multa_uma: "Aplica cuando el aviso es la modalidad simplificada",
    orden: 13,
  },
};

export const GRUPOS: { id: GrupoCriterio; titulo: string; subtitulo: string }[] = [
  {
    id: "aviso",
    titulo: "Elementos del aviso",
    subtitulo: "Artículo 15 LFPDPPP 2025",
  },
  {
    id: "consentimiento",
    titulo: "Consentimiento",
    subtitulo: "Artículos 7 y 8",
  },
  {
    id: "transferencias",
    titulo: "Transferencias y encargados",
    subtitulo: "Artículos 35 y 36 · Reglamento, artículo 53",
  },
  {
    id: "reglamento",
    titulo: "Reglamento de 2011",
    subtitulo: "Artículo 14",
  },
  {
    id: "modalidad",
    titulo: "Modalidad del aviso",
    subtitulo: "Artículo 16",
  },
];
