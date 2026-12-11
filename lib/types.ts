export const CRITERIO_IDS = [
  "art15_fr1_identidad_domicilio",
  "art15_fr2_datos_y_sensibles",
  "art15_fr3_finalidades_consentimiento",
  "art15_fr4_limitar_uso",
  "art15_fr5_derechos_arco",
  "art15_fr6_cambios_aviso",
  "art8_sensibles_escrito",
  "art7_financieros_expreso",
  "art7_revocacion",
  "art35_clausula_transferencias",
  "reg14_negativa_secundarias",
  "reg14_cookies",
  "art16_simplificado",
] as const;

export type CriterioId = (typeof CRITERIO_IDS)[number];

export type EstadoCriterio = "cumple" | "incompleto" | "ausente" | "no_aplica";

export type Semaforo = "verde" | "amarillo" | "rojo";

export type TipoAviso = "integral" | "simplificado" | "indeterminado";

export type ModoAnalisis = "llm" | "mock" | "fallback";

export type GrupoCriterio =
  | "aviso"
  | "consentimiento"
  | "transferencias"
  | "reglamento"
  | "modalidad";

export type NivelSancion = "ninguno" | "leve" | "grave";

export interface ContextoAviso {
  tipo_aviso: TipoAviso;
  trata_datos_sensibles: boolean;
  trata_datos_financieros: boolean;
  menciona_transferencias_terceros: boolean;
  solo_remision_encargados: boolean;
  excepcion_art36_aplica: boolean;
  cobra_por_arco: boolean;
  plazo_arco_dias: number | null;
}

export interface HallazgoCriterio {
  id: CriterioId;
  criterio: string;
  grupo: GrupoCriterio;
  fundamento: string;
  infraccion: string;
  multa_uma: string;
  estado: EstadoCriterio;
  articulo_key: string;
  articulo_literal: string;
  evidencia_aviso: string | null;
  explicacion: string;
  clausula_sugerida: string | null;
  regla_aplicada?: string;
}

export interface RiesgoSancion {
  aplica: boolean;
  nivel: NivelSancion;
  /** Etiqueta del escalón realmente aplicado. No mezcla la fracción II con la III. */
  motivo: string;
  uma_min: number;
  uma_max: number;
  /** Tope del escalón antes del doble del art. 59, fracción IV: 160,000 o 320,000. */
  uma_base_max: number;
  mxn_min: number;
  mxn_max: number;
  uma_diaria_mxn: number;
  uma_fuente: string;
  doble_por_sensibles: boolean;
  autoridad: string;
  autoridad_fundamento: string;
  fundamento: string;
  detalle: string;
  articulo_59_literal: string;
}

export interface ResultadoAuditoria {
  modo: ModoAnalisis;
  caso_id: string | null;
  tipo_aviso: TipoAviso;
  semaforo: Semaforo;
  score: number;
  alerta_ley_2010: boolean;
  senales_ley_2010: string[];
  contexto: ContextoAviso;
  hallazgos: HallazgoCriterio[];
  resumen: {
    cumple: number;
    incompleto: number;
    ausente: number;
    no_aplica: number;
  };
  riesgo_sancion: RiesgoSancion;
}

export interface JuicioCriterio {
  id: CriterioId;
  estado: EstadoCriterio;
  evidencia_aviso: string | null;
  explicacion: string;
  clausula_sugerida: string | null;
}

export interface JuicioLLM {
  tipo_aviso?: TipoAviso;
  criterios: JuicioCriterio[];
}

export interface NarrativaCriterio {
  evidencia_aviso?: string | null;
  explicacion?: string;
  clausula_sugerida?: string | null;
}
