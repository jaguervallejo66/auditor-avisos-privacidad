import { CRITERIOS } from "./criterios";
import { identificarCaso } from "./casos";
import {
  ART_59_LITERAL,
  AUTORIDAD,
  AUTORIDAD_FUNDAMENTO,
  UMA_FUENTE,
  articuloKeyDe,
  fundamentoDe,
  literalDe,
  umaDiariaMxn,
} from "./ley";
import type {
  ContextoAviso,
  CriterioId,
  EstadoCriterio,
  HallazgoCriterio,
  JuicioLLM,
  ModoAnalisis,
  NarrativaCriterio,
  ResultadoAuditoria,
  RiesgoSancion,
  Semaforo,
} from "./types";
import { CRITERIO_IDS } from "./types";

const ART15: CriterioId[] = [
  "art15_fr1_identidad_domicilio",
  "art15_fr2_datos_y_sensibles",
  "art15_fr3_finalidades_consentimiento",
  "art15_fr4_limitar_uso",
  "art15_fr5_derechos_arco",
  "art15_fr6_cambios_aviso",
];

export type FraccionGrave = "XII" | "XIII" | "XVII";

export interface EntradaExposicion {
  omisionAviso: boolean;
  fraccionesGraves: FraccionGrave[];
  datosSensibles: boolean;
  alertaLey2010?: boolean;
  umaDiaria?: number;
}

interface Eval {
  estado: EstadoCriterio;
  evidencia: string | null;
  explicacion: string;
  clausula: string | null;
  regla?: string;
}

interface Analisis {
  contexto: ContextoAviso;
  senales: string[];
  clausulaTransferencia: boolean;
  plazos: number[];
  plazoExcede: boolean;
  consentimientoEscrito: boolean;
  consentimientoTacito: boolean;
  consentimientoExpreso: boolean;
}

const MAX_CITA = 300;
const MARCA_INICIO = "\uE000";
const MARCA_FIN = "\uE001";

function fragmento(texto: string, pattern: RegExp): string | null {
  return extraerCita(texto, pattern);
}

/**
 * Cita del aviso alrededor del hallazgo: se abre hasta la oración
 * (punto, salto de línea o punto y coma), se limpian restos de tablas
 * pegadas y, si hay que recortar, se corta en un espacio y se marca con ….
 */
export function extraerCita(texto: string, pattern: RegExp): string | null {
  const marcado = new RegExp(pattern.source, pattern.flags.replace(/g/g, ""));
  const coincidencia = marcado.exec(texto);
  if (!coincidencia || coincidencia[0].trim().length === 0) return null;

  const matchInicio = coincidencia.index;
  const matchFin = matchInicio + coincidencia[0].length;
  const inicioOracion = limiteAnterior(texto, matchInicio);
  const finOracion = limitePosterior(texto, matchFin);
  const segmento =
    texto.slice(inicioOracion, matchInicio) +
    MARCA_INICIO +
    texto.slice(matchInicio, matchFin) +
    MARCA_FIN +
    texto.slice(matchFin, finOracion);
  const normalizado = normalizarCita(segmento);
  const posInicio = normalizado.indexOf(MARCA_INICIO);
  const posFin = normalizado.indexOf(MARCA_FIN);
  if (posInicio < 0 || posFin < posInicio) {
    const limpio = normalizado.replaceAll(MARCA_INICIO, "").replaceAll(MARCA_FIN, "").trim();
    return limpio.length > 0 ? limpio : null;
  }

  const antes = normalizado.slice(0, posInicio);
  const ancla = normalizado.slice(posInicio + MARCA_INICIO.length, posFin);
  const despues = normalizado.slice(posFin + MARCA_FIN.length);
  const cita = compactarCita(`${antes}${ancla}${despues}`);
  if (cita.length === 0) return null;
  const anclaInicio = compactarCita(`${antes}${ancla}`).length - compactarCita(ancla).length;
  const anclaFin = anclaInicio + compactarCita(ancla).length;
  return recortarCita(cita, Math.max(0, anclaInicio), Math.min(cita.length, Math.max(anclaInicio, anclaFin)));
}

function compactarCita(valor: string): string {
  return valor.replace(/ {2,}/g, " ").trim();
}

function normalizarCita(valor: string): string {
  return compactarCita(
    valor
      .replace(/\u00a0/g, " ")
      .replace(/(?:[✓✔][ \t\u00a0]*){2,}/g, " ✓ ")
      .replace(/[✓✔]+/g, " ✓ ")
      .replace(/\s+/g, " "),
  );
}

function esCorteDeOracion(texto: string, indice: number): boolean {
  const caracter = texto[indice];
  if (caracter === "\n" || caracter === "\r" || caracter === ";") return true;
  if (caracter !== ".") return false;
  const siguiente = texto[indice + 1];
  if (siguiente && !/\s/.test(siguiente)) return false;
  const previo = texto.slice(Math.max(0, indice - 12), indice);
  const token = /([A-Za-zÁÉÍÓÚÜÑáéíóúüñ]{1,8})$/.exec(previo)?.[1] ?? "";
  if (token.length === 1) return false;
  if (/^(?:art|arts|av|no|sr|sra|dr|dra|etc|pag|pág|num|núm|inc|vol|ed|lic|cp)$/i.test(token)) return false;
  return true;
}

function limiteAnterior(texto: string, desde: number): number {
  for (let indice = desde - 1; indice >= 0; indice -= 1) {
    if (esCorteDeOracion(texto, indice)) return indice + 1;
  }
  return 0;
}

function limitePosterior(texto: string, desde: number): number {
  for (let indice = desde; indice < texto.length; indice += 1) {
    if (esCorteDeOracion(texto, indice)) return indice + 1;
  }
  return texto.length;
}

function esBordeDePalabra(texto: string, indice: number): boolean {
  if (indice <= 0 || indice >= texto.length) return true;
  return /\s/.test(texto[indice - 1] ?? "") || /\s/.test(texto[indice] ?? "");
}

function saltarEspacios(texto: string, indice: number): number {
  let cursor = indice;
  while (cursor < texto.length && /\s/.test(texto[cursor] ?? "")) cursor += 1;
  return cursor;
}

function retrocederEspacios(texto: string, indice: number): number {
  let cursor = indice;
  while (cursor > 0 && /\s/.test(texto[cursor - 1] ?? "")) cursor -= 1;
  return cursor;
}

function inicioDePalabra(texto: string, indice: number): number {
  let cursor = indice;
  while (cursor > 0 && !/\s/.test(texto[cursor - 1] ?? "")) cursor -= 1;
  return cursor;
}

function finDePalabra(texto: string, indice: number): number {
  let cursor = indice;
  while (cursor < texto.length && !/\s/.test(texto[cursor] ?? "")) cursor += 1;
  return cursor;
}

function ajustarInicio(texto: string, indice: number, anclaInicio: number): number {
  if (indice <= 0) return 0;
  if (esBordeDePalabra(texto, indice)) return saltarEspacios(texto, indice);
  const siguiente = saltarEspacios(texto, finDePalabra(texto, indice));
  if (siguiente <= anclaInicio) return siguiente;
  return inicioDePalabra(texto, indice);
}

function ajustarFin(texto: string, indice: number, anclaFin: number): number {
  if (indice >= texto.length) return texto.length;
  if (esBordeDePalabra(texto, indice)) return retrocederEspacios(texto, indice);
  const anterior = retrocederEspacios(texto, inicioDePalabra(texto, indice));
  if (anterior >= anclaFin) return anterior;
  return finDePalabra(texto, indice);
}

function recortarCita(texto: string, anclaInicio: number, anclaFin: number): string {
  if (texto.length <= MAX_CITA) return texto;

  let desde = anclaInicio;
  let hasta = Math.max(anclaFin, anclaInicio);
  if (hasta - desde >= MAX_CITA) {
    hasta = ajustarFin(texto, desde + MAX_CITA, anclaFin);
    if (hasta <= desde) hasta = finDePalabra(texto, desde);
    const cuerpo = texto.slice(desde, hasta).trim();
    return hasta < texto.length ? `${cuerpo}…` : cuerpo;
  }

  let presupuesto = MAX_CITA - (hasta - desde);
  const aLaIzquierda = Math.min(desde, Math.floor(presupuesto / 2));
  desde -= aLaIzquierda;
  presupuesto -= aLaIzquierda;
  hasta = Math.min(texto.length, hasta + presupuesto);
  if (hasta - desde < MAX_CITA) desde = Math.max(0, hasta - MAX_CITA);

  desde = ajustarInicio(texto, desde, anclaInicio);
  hasta = ajustarFin(texto, hasta, anclaFin);
  if (hasta <= desde) return texto.slice(anclaInicio, anclaFin).trim() || texto;

  const cuerpo = texto.slice(desde, hasta).trim();
  const recorteInicio = desde > 0;
  const recorteFin = hasta < texto.length;
  if (!recorteInicio && !recorteFin) return cuerpo;
  return `${recorteInicio ? "…" : ""}${cuerpo}${recorteFin ? "…" : ""}`;
}

export function detectarSenalesLey2010(texto: string): string[] {
  const senales: string[] = [];
  if (/\bINAI\b/.test(texto)) {
    senales.push(
      "Aparece la sigla INAI. En la LFPDPPP 2025 la autoridad es la Secretaría Anticorrupción y Buen Gobierno (art. 2, fracción XV), no el INAI.",
    );
  }
  if (/\bIFAI\b/.test(texto)) {
    senales.push("Aparece la sigla IFAI, organismo anterior y ajeno al esquema de 2025.");
  }
  if (/Instituto Nacional de Transparencia/i.test(texto)) {
    senales.push(
      "Se menciona al Instituto Nacional de Transparencia, Acceso a la Información y Protección de Datos Personales.",
    );
  }
  if (/\b2010\b/.test(texto) || /ley\s+abrogada/i.test(texto)) {
    senales.push(
      "Hay referencia a la ley publicada en 2010, abrogada por la LFPDPPP vigente (DOF 20 de marzo de 2025, reforma 14 de noviembre de 2025).",
    );
  }
  if (/simplificad/i.test(texto)) {
    const omiteII = !/sensibles/i.test(texto);
    const omiteIV =
      !/limitar\s+el\s+uso|limitaci[oó]n\s+de\s+uso|divulgaci[oó]n\s+de\s+(?:sus\s+|los\s+)?datos|listado\s+(?:interno\s+)?de\s+exclusi[oó]n|REPEP/i.test(
        texto,
      );
    if (omiteII || omiteIV) {
      const faltantes = [omiteII ? "II" : null, omiteIV ? "IV" : null].filter(Boolean);
      const nexo = faltantes.length > 1 ? "las fracciones" : "la fracción";
      const lista = faltantes.join(" y ");
      senales.push(
        `El aviso se presenta como simplificado y omite ${nexo} ${lista} del artículo 15, que el artículo 16, fracción II, también exige en esa modalidad.`,
      );
    }
  }
  return senales;
}

function textoSinNegarTransferencia(texto: string): string {
  return texto
    .replace(/[^.]*\bno\s+(?:se\s+)?transfier\w*[^.]*\./gi, " ")
    .replace(/[^.]*\bno\s+(?:se\s+)?realizan\s+transferencias?[^.]*\./gi, " ")
    .replace(/[^.]*\bno\s+habr[aá]\s+transferencias?[^.]*\./gi, " ")
    .replace(/no\s+acepto\s+la\s+transferencia[^.]*\./gi, " ");
}

function esEncargadoDelTratamiento(texto: string): boolean {
  return (
    /encargad[oa]\s+del\s+tratamiento/i.test(texto) ||
    /como\s+encargad[oa]\b/i.test(texto) ||
    /act[uú]a(?:n)?\s+(?:únicamente\s+)?como\s+encargad/i.test(texto)
  );
}

function transferenciaAfirmativa(texto: string): boolean {
  const limpio = textoSinNegarTransferencia(texto);
  return (
    /podr(?:emos|án|ía)\s+transfer/i.test(limpio) ||
    /transfer(?:ir|imos|encia|encias)\s+(?:sus|los|de\s+sus|de\s+los|de\s+mis)?\s*datos/i.test(limpio) ||
    /s[ií]\s+acepto\s+la\s+transferencia/i.test(limpio) ||
    /transferencia\s+de\s+(?:sus|mis|los)\s+datos\s+a/i.test(limpio)
  );
}

export function plazosArco(texto: string): number[] {
  const hallados: number[] = [];
  for (const coincidencia of texto.matchAll(/(\d+)\s*d[ií]as?\s*h[aá]biles/gi)) {
    hallados.push(Number(coincidencia[1]));
  }
  for (const coincidencia of texto.matchAll(/\(\s*(\d+)\s*\)\s*d[ií]as?\s*h[aá]biles/gi)) {
    hallados.push(Number(coincidencia[1]));
  }
  if (/veinte\s*(?:\(\s*20\s*\))?\s*d[ií]as?\s*h[aá]biles/i.test(texto)) hallados.push(20);
  return hallados;
}

function cobraPorArco(texto: string): boolean {
  const ventana = texto.match(/ARCO[\s\S]{0,450}/i)?.[0] ?? "";
  if (!ventana) return false;
  return /cobr[oa]\w*|cuota|arancel|\$\s*\d+/i.test(ventana) && !/gratuit/i.test(ventana);
}

function declaraSinSensibles(texto: string): boolean {
  return /no\s+(?:recaba|trata|recabamos|tratamos)\s+datos\s+personales\s+sensibles/i.test(texto);
}

function trataSensibles(texto: string): boolean {
  if (declaraSinSensibles(texto)) return false;
  return /datos\s+personales\s+sensibles|datos\s+sensibles|estado\s+de\s+salud|salud\s+bucodental|informaci[oó]n\s+gen[eé]tica|biom[eé]tric|origen\s+racial|preferencia\s+sexual|creencias\s+religiosas/i.test(
    texto,
  );
}

function trataFinancieros(texto: string): boolean {
  return /datos\s+financieros|datos\s+patrimoniales|cuenta\s+bancaria|\bCLABE\b|tarjeta\s+de\s+(?:cr[eé]dito|d[eé]bito)|estado\s+de\s+cuenta|bur[oó]\s+de\s+cr[eé]dito/i.test(
    texto,
  );
}

function tieneConsentimientoExpreso(texto: string): boolean {
  const limpio = texto
    .replace(/sin\s+consentimiento\s+expreso/gi, " ")
    .replace(/no\s+(?:se\s+)?(?:recaba|otorga|requiere|requerimos)\s+(?:su\s+)?consentimiento\s+expreso/gi, " ");
  return /consentimiento\s+expreso/i.test(limpio);
}

function tipoAviso(texto: string): ContextoAviso["tipo_aviso"] {
  if (/aviso\s+de\s+privacidad\s+integral/i.test(texto)) return "integral";
  if (/aviso\s+de\s+privacidad\s+simplificado|modalidad\s+simplificada/i.test(texto)) return "simplificado";
  return "indeterminado";
}

export function analizarAviso(texto: string): Analisis {
  const encargado = esEncargadoDelTratamiento(texto);
  const menciona = transferenciaAfirmativa(texto);
  const plazos = plazosArco(texto);
  const plazoExcede = plazos.some((dias) => dias > 20);
  const plazoReferencia = plazoExcede
    ? Math.max(...plazos)
    : plazos.includes(20)
      ? 20
      : plazos.length > 0
        ? Math.min(...plazos)
        : null;

  const contexto: ContextoAviso = {
    tipo_aviso: tipoAviso(texto),
    trata_datos_sensibles: trataSensibles(texto),
    trata_datos_financieros: trataFinancieros(texto),
    menciona_transferencias_terceros: menciona,
    solo_remision_encargados: encargado && !menciona,
    excepcion_art36_aplica: /art[ií]culo\s+36/i.test(texto) && menciona,
    cobra_por_arco: cobraPorArco(texto),
    plazo_arco_dias: plazoReferencia,
  };

  return {
    contexto,
    senales: detectarSenalesLey2010(texto),
    clausulaTransferencia:
      /s[ií]\s+acepto\s+la\s+transferencia/i.test(texto) && /no\s+acepto\s+la\s+transferencia/i.test(texto),
    plazos,
    plazoExcede,
    consentimientoEscrito:
      /consentimiento\s+expreso\s+y\s+por\s+escrito/i.test(texto) ||
      /firma\s+aut[oó]grafa/i.test(texto) ||
      /firma\s+electr[oó]nica/i.test(texto),
    consentimientoTacito: /consentimiento\s+t[aá]cito/i.test(texto),
    consentimientoExpreso: tieneConsentimientoExpreso(texto),
  };
}

function tieneIdentidad(texto: string): boolean {
  return /S\.\s?A\.|S\.\s?C\.|S\.\s?A\.\s?P\.\s?I\.|S\.\s?de\s?R\.\s?L\.|responsable\s+del\s+tratamiento/i.test(
    texto,
  );
}

function tieneDomicilio(texto: string): boolean {
  return /domicilio|C\.\s?P\.|c[oó]digo postal|Calle |Av\.|Avenida /i.test(texto);
}

function listaDatos(texto: string): boolean {
  return /datos\s+(?:personales|de\s+identificaci[oó]n)|nombre|correo electr[oó]nico/i.test(texto);
}

function identificaSensibles(texto: string): boolean {
  return /datos\s+personales\s+sensibles/i.test(texto) || declaraSinSensibles(texto);
}

function distingueFinalidades(texto: string): boolean {
  const primarias =
    /finalidades?\s+(?:primarias|necesarias|principales)|dan\s+origen\s+a\s+la\s+relaci[oó]n|no\s+requieren\s+consentimiento/i.test(
      texto,
    );
  const secundarias = /finalidades?\s+secundarias|requieren\s+(?:su\s+)?consentimiento/i.test(texto);
  return primarias && secundarias;
}

function mencionaFinalidades(texto: string): boolean {
  return /finalidad|ser[aá]n\s+utilizados|utilizados\s+para/i.test(texto);
}

function limitaUso(texto: string): boolean {
  return /limitar\s+el\s+uso|limitaci[oó]n\s+de\s+uso|listado(?:\s+interno)?\s+de\s+exclusi[oó]n|REPEP|Registro\s+P[uú]blico\s+para\s+Evitar\s+Publicidad/i.test(
    texto,
  );
}

function tieneArco(texto: string): boolean {
  return /derechos?\s+ARCO|ARCO\s*\(|Acceso,\s*Rectificaci[oó]n/i.test(texto);
}

function cambios(texto: string): "cumple" | "incompleto" | "ausente" {
  const indice = texto.search(/cambios\s+al\s+aviso|comunicar\s+cambios|modificaciones?\s+a\s+este\s+aviso/i);
  if (indice >= 0) {
    const bloque = texto.slice(indice, indice + 500);
    if (/https?:\/\/|publicar|recepci[oó]n|correo|notific/i.test(bloque)) return "cumple";
    return "incompleto";
  }
  if (/aviso\s+podr[aá]\s+ser\s+modificado|podr[aá]\s+ser\s+modificado/i.test(texto)) return "incompleto";
  return "ausente";
}

function tieneRevocacion(texto: string): boolean {
  return /revocar\s+(?:el\s+|su\s+)?consentimiento|revocaci[oó]n\s+del\s+consentimiento/i.test(texto);
}

function tieneSecundarias(texto: string): boolean {
  return /finalidades?\s+secundarias|promociones|publicidad|boletines|encuestas|mercadotecnia/i.test(texto);
}

function tieneNegativa(texto: string): boolean {
  return /manifestar\s+su\s+negativa|no\s+autorizo|puede\s+negar/i.test(texto);
}

const CLAUSULAS: Partial<Record<CriterioId, string>> = {
  art15_fr1_identidad_domicilio:
    "[Denominación o razón social], con domicilio en [calle, número, colonia, código postal, municipio y entidad], es responsable del tratamiento de sus datos personales.",
  art15_fr2_datos_y_sensibles:
    "Datos personales sometidos a tratamiento: [categorías]. El responsable [no recaba datos personales sensibles / recaba los siguientes datos personales sensibles: …].",
  art15_fr3_finalidades_consentimiento:
    "Finalidades primarias, necesarias para la relación jurídica y que no requieren consentimiento adicional: […]. Finalidades secundarias, que sí requieren su consentimiento y que usted puede negar sin afectar el servicio: […].",
  art15_fr4_limitar_uso:
    "Usted puede limitar el uso o divulgación de sus datos personales inscribiéndose en nuestro listado de exclusión, mediante correo a [correo], o registrándose en el Registro Público para Evitar Publicidad (REPEP) de la PROFECO.",
  art15_fr5_derechos_arco:
    "Usted puede ejercer de forma gratuita sus derechos de acceso, rectificación, cancelación y oposición enviando una solicitud a [correo] o presentándola en el domicilio del responsable, con su identificación oficial y la descripción del derecho. Responderemos en un plazo máximo de 20 días hábiles y, de ser procedente, haremos efectivo el derecho dentro de los 15 días siguientes. La autoridad competente es la Secretaría Anticorrupción y Buen Gobierno.",
  art15_fr6_cambios_aviso:
    "Cualquier cambio a este aviso se comunicará mediante publicación en [sitio] y aviso por [correo o medio directo], con indicación de la fecha de actualización.",
  art8_sensibles_escrito:
    "Manifiesto que he leído este aviso y otorgo mi consentimiento expreso y por escrito, en términos del artículo 8 de la LFPDPPP, para el tratamiento de mis datos personales sensibles: [categorías]. Este consentimiento se recaba con firma autógrafa o electrónica.\n\nNombre: ____________________\nFirma: ____________________\nFecha: ____________________",
  art7_financieros_expreso:
    "Manifiesto mi consentimiento expreso, conforme al artículo 7 de la LFPDPPP, para el tratamiento de mis datos financieros o patrimoniales: [CLABE, cuenta, medio de pago].\n\n[ ] Sí otorgo mi consentimiento expreso.\n[ ] No otorgo mi consentimiento expreso.",
  art7_revocacion:
    "Usted puede revocar su consentimiento en cualquier momento, sin efectos retroactivos, enviando una solicitud a [correo] con su identificación oficial. La revocación no afecta los tratamientos realizados antes de esa fecha ni las finalidades que la ley permita sin consentimiento.",
  art35_clausula_transferencias:
    "Transferencias. Solo si usted lo autoriza, podremos transferir [datos] a [terceros] para [finalidad]. El tercero quedará obligado en los mismos términos que el responsable.\n\n[ ] Sí acepto la transferencia de mis datos.\n[ ] No acepto la transferencia de mis datos.\n\nLas remisiones a un encargado que trata datos por cuenta del responsable no son transferencias y no requieren esta aceptación (Reglamento, artículo 53).",
  reg14_negativa_secundarias:
    "Puede negar el tratamiento para finalidades secundarias, sin que ello afecte la prestación del servicio, marcando la casilla siguiente o escribiendo a [correo]:\n\n[ ] No autorizo el uso de mis datos para finalidades secundarias.",
  reg14_cookies:
    "Este sitio utiliza cookies y tecnologías que recaban datos de manera automática y simultánea cuando usted lo visita, en particular [categorías]. Puede deshabilitarlas en el banner de cookies o en la configuración de su navegador.",
  art16_simplificado:
    "Aviso simplificado. Responsable: [nombre y domicilio]. Datos tratados: [categorías, e identificar los sensibles]. Finalidades: [primarias y secundarias]. Para limitar el uso o divulgación: [medio]. El aviso integral está en [URL].",
};

function evaluar(texto: string, analisis: Analisis): Record<CriterioId, Eval> {
  const identidad = tieneIdentidad(texto);
  const domicilio = tieneDomicilio(texto);
  const fr1: Eval =
    identidad && domicilio
      ? {
          estado: "cumple",
          evidencia: fragmento(texto, /.{0,80}domicilio.{0,80}/i),
          explicacion:
            "El aviso identifica al responsable y señala un domicilio. Con eso se cubre el artículo 15, fracción I.",
          clausula: null,
        }
      : identidad || domicilio
        ? {
            estado: "incompleto",
            evidencia: fragmento(texto, /domicilio.{0,80}|S\.\s?A\..{0,40}/i),
            explicacion:
              "Aparece la identidad o el domicilio, pero no ambos. La fracción I del artículo 15 exige los dos.",
            clausula: CLAUSULAS.art15_fr1_identidad_domicilio ?? null,
          }
        : {
            estado: "ausente",
            evidencia: null,
            explicacion: "No se identifica al responsable ni se señala su domicilio.",
            clausula: CLAUSULAS.art15_fr1_identidad_domicilio ?? null,
          };

  const hayDatos = listaDatos(texto);
  const hayIdentificacionSensibles = identificaSensibles(texto);
  const fr2: Eval = !hayDatos
    ? {
        estado: "ausente",
        evidencia: null,
        explicacion:
          "No se enlistan los datos personales que serán tratados ni se dice si alguno es sensible, como pide el artículo 15, fracción II.",
        clausula: CLAUSULAS.art15_fr2_datos_y_sensibles ?? null,
      }
    : hayIdentificacionSensibles
      ? {
          estado: "cumple",
          evidencia:
            fragmento(texto, /datos\s+personales\s+sensibles.{0,120}/i) ??
            fragmento(texto, /no\s+(?:recaba|trata|recabamos|tratamos)\s+datos\s+personales\s+sensibles.{0,40}/i),
          explicacion: analisis.contexto.trata_datos_sensibles
            ? "El aviso enlista los datos y los identifica como sensibles. La fracción II queda cubierta; el tipo de consentimiento se califica aparte, en el artículo 8."
            : "El aviso enlista los datos y aclara que no recaba datos personales sensibles. Esa precisión cumple la fracción II.",
          clausula: null,
        }
      : {
          estado: "incompleto",
          evidencia: fragmento(texto, /datos\s+personales.{0,140}/i),
          explicacion:
            "Se mencionan datos personales, pero no se identifica cuáles son sensibles ni se aclara que no se tratan datos de esa naturaleza. La fracción II del artículo 15 pide esa identificación.",
          clausula: CLAUSULAS.art15_fr2_datos_y_sensibles ?? null,
        };

  const fr3: Eval = distingueFinalidades(texto)
    ? {
        estado: "cumple",
        evidencia: fragmento(texto, /[Ff]inalidades?\s+(?:primarias|necesarias|secundarias).{0,100}/),
        explicacion:
          "El aviso separa las finalidades necesarias para la relación jurídica de las que requieren consentimiento. Eso es lo que pide el artículo 15, fracción III.",
        clausula: null,
      }
    : mencionaFinalidades(texto)
      ? {
          estado: "incompleto",
          evidencia: fragmento(texto, /(?:ser[aá]n\s+utilizados\s+para|finalidad).{0,160}/i),
          explicacion:
            "Hay finalidades, pero quedan mezcladas: no se distingue cuáles requieren consentimiento de la persona titular y cuáles no.",
          clausula: CLAUSULAS.art15_fr3_finalidades_consentimiento ?? null,
        }
      : {
          estado: "ausente",
          evidencia: null,
          explicacion: "El aviso no informa las finalidades del tratamiento.",
          clausula: CLAUSULAS.art15_fr3_finalidades_consentimiento ?? null,
        };

  const fr4: Eval = limitaUso(texto)
    ? {
        estado: "cumple",
        evidencia: fragmento(
          texto,
          /limitar\s+el\s+uso.{0,100}|listado(?:\s+interno)?\s+de\s+exclusi[oó]n.{0,60}|REPEP.{0,40}/i,
        ),
        explicacion:
          "Hay un medio concreto para limitar el uso o la divulgación de los datos. La fracción IV del artículo 15 está atendida.",
        clausula: null,
      }
    : {
        estado: "ausente",
        evidencia: null,
        explicacion:
          "No se ofrecen opciones ni medios para limitar el uso o la divulgación de los datos. Falta el elemento de la fracción IV del artículo 15.",
        clausula: CLAUSULAS.art15_fr4_limitar_uso ?? null,
      };

  const arco = tieneArco(texto);
  const gratuito = /gratuit/i.test(texto);
  const plazoOk = analisis.plazos.some((dias) => dias <= 20) && !analisis.plazoExcede;
  let fr5: Eval;
  if (!arco) {
    fr5 = {
      estado: "ausente",
      evidencia: null,
      explicacion:
        "No se explican los mecanismos, medios y procedimientos para ejercer los derechos ARCO.",
      clausula: CLAUSULAS.art15_fr5_derechos_arco ?? null,
    };
  } else if (analisis.plazoExcede || analisis.contexto.cobra_por_arco) {
    const motivoPlazo = analisis.plazoExcede
      ? `el plazo indicado (${Math.max(...analisis.plazos)} días hábiles) supera el máximo de 20`
      : "se condiciona el ejercicio a un cobro";
    fr5 = {
      estado: "incompleto",
      evidencia: fragmento(texto, /ARCO[\s\S]{0,180}/i),
      explicacion: `Hay una vía para los derechos ARCO, pero ${motivoPlazo}. El procedimiento legal es gratuito y el plazo máximo de respuesta es de 20 días hábiles.`,
      clausula: CLAUSULAS.art15_fr5_derechos_arco ?? null,
      regla: "Plazo o cobro de ARCO",
    };
  } else if (plazoOk && gratuito) {
    fr5 = {
      estado: "cumple",
      evidencia: fragmento(texto, /(?:20|veinte)[\s\S]{0,40}d[ií]as?\s*h[aá]biles[\s\S]{0,40}/i),
      explicacion:
        "El aviso indica el medio, la gratuidad y un plazo de hasta 20 días hábiles para atender el ejercicio de los derechos ARCO.",
      clausula: null,
    };
  } else {
    fr5 = {
      estado: "incompleto",
      evidencia: fragmento(texto, /ARCO[\s\S]{0,160}/i),
      explicacion:
        "Se menciona el ejercicio de los derechos ARCO, pero falta el plazo máximo de 20 días hábiles, la gratuidad o un procedimiento utilizable.",
      clausula: CLAUSULAS.art15_fr5_derechos_arco ?? null,
    };
  }

  const estadoCambios = cambios(texto);
  const fr6: Eval =
    estadoCambios === "cumple"
      ? {
          estado: "cumple",
          evidencia: fragmento(texto, /[Cc]ambios[\s\S]{0,180}/),
          explicacion:
            "El aviso dice por qué medio se comunicarán los cambios. Cumple el artículo 15, fracción VI.",
          clausula: null,
        }
      : estadoCambios === "incompleto"
        ? {
            estado: "incompleto",
            evidencia: fragmento(texto, /modificad[oa].{0,80}/i),
            explicacion:
              "Se advierte que el aviso puede cambiar, pero no el procedimiento ni el medio por el que la persona titular se enterará.",
            clausula: CLAUSULAS.art15_fr6_cambios_aviso ?? null,
          }
        : {
            estado: "ausente",
            evidencia: null,
            explicacion:
              "No hay procedimiento ni medio para comunicar cambios al aviso de privacidad.",
            clausula: CLAUSULAS.art15_fr6_cambios_aviso ?? null,
          };

  let art8: Eval;
  if (!analisis.contexto.trata_datos_sensibles) {
    art8 = {
      estado: "no_aplica",
      evidencia: declaraSinSensibles(texto)
        ? fragmento(texto, /no\s+(?:recaba|trata|recabamos|tratamos)\s+datos\s+personales\s+sensibles.{0,50}/i)
        : null,
      explicacion:
        "El aviso no describe tratamiento de datos personales sensibles. El artículo 8 no se actualiza. Marcarlo como incumplimiento sería un falso positivo.",
      clausula: null,
    };
  } else if (analisis.consentimientoEscrito) {
    art8 = {
      estado: "cumple",
      evidencia: fragmento(texto, /consentimiento\s+expreso\s+y\s+por\s+escrito.{0,80}|firma\s+aut[oó]grafa.{0,40}/i),
      explicacion:
        "Hay datos sensibles y el aviso recaba consentimiento expreso y por escrito, con firma autógrafa, firma electrónica o un mecanismo equivalente. Eso es lo que exige el artículo 8.",
      clausula: null,
    };
  } else if (analisis.consentimientoTacito) {
    art8 = {
      estado: "incompleto",
      evidencia: fragmento(texto, /consentimiento\s+t[aá]cito.{0,90}/i),
      explicacion:
        "El aviso trata datos sensibles y solo prevé consentimiento tácito. El artículo 8 exige consentimiento expreso y por escrito, con firma autógrafa, firma electrónica u otro mecanismo de autenticación. El consentimiento tácito no lo sustituye.",
      clausula: CLAUSULAS.art8_sensibles_escrito ?? null,
      regla: "Consentimiento de datos sensibles",
    };
  } else {
    art8 = {
      estado: "ausente",
      evidencia: fragmento(texto, /datos\s+personales\s+sensibles.{0,100}/i),
      explicacion:
        "Hay datos sensibles y el aviso no recaba el consentimiento expreso y por escrito del artículo 8.",
      clausula: CLAUSULAS.art8_sensibles_escrito ?? null,
      regla: "Consentimiento de datos sensibles",
    };
  }

  let art7: Eval;
  if (!analisis.contexto.trata_datos_financieros) {
    art7 = {
      estado: "no_aplica",
      evidencia: null,
      explicacion:
        "No se describen datos financieros o patrimoniales (cuenta, CLABE u otros de ese tipo). El párrafo del artículo 7 que exige consentimiento expreso para esos datos no se actualiza. El RFC de facturación, por sí solo, no es ese supuesto.",
      clausula: null,
    };
  } else if (analisis.consentimientoExpreso) {
    art7 = {
      estado: "cumple",
      evidencia: fragmento(texto, /datos\s+financieros.{0,160}|cuenta\s+bancaria.{0,80}|CLABE.{0,80}/i),
      explicacion:
        "Hay datos financieros o patrimoniales y el aviso recaba consentimiento expreso, como exige el artículo 7.",
      clausula: null,
    };
  } else {
    art7 = {
      estado: "incompleto",
      evidencia: fragmento(texto, /datos\s+financieros.{0,120}|cuenta\s+bancaria.{0,80}|CLABE.{0,60}/i),
      explicacion:
        "Se tratan datos financieros o patrimoniales sin recabar el consentimiento expreso del artículo 7. El consentimiento tácito no basta para ese supuesto.",
      clausula: CLAUSULAS.art7_financieros_expreso ?? null,
      regla: "Consentimiento de datos financieros",
    };
  }

  const art7Rev: Eval = !tieneRevocacion(texto)
    ? {
        estado: "ausente",
        evidencia: null,
        explicacion:
          "El artículo 7, último párrafo, obliga a informar en el aviso el mecanismo para revocar el consentimiento. Ese mecanismo no aparece.",
        clausula: CLAUSULAS.art7_revocacion ?? null,
      }
    : /@|correo|solicitud|procedimiento/i.test(texto)
      ? {
          estado: "cumple",
          evidencia: fragmento(texto, /revocar\s+(?:el\s+|su\s+)?consentimiento.{0,90}/i),
          explicacion:
            "El aviso explica cómo revocar el consentimiento, con un medio identificable. Cumple el último párrafo del artículo 7.",
          clausula: null,
        }
      : {
          estado: "incompleto",
          evidencia: fragmento(texto, /revocaci[oó]n.{0,80}/i),
          explicacion: "Se menciona la revocación, pero no un medio o procedimiento para ejercerla.",
          clausula: CLAUSULAS.art7_revocacion ?? null,
        };

  let art35: Eval;
  if (analisis.contexto.solo_remision_encargados && !analisis.contexto.menciona_transferencias_terceros) {
    art35 = {
      estado: "no_aplica",
      evidencia: fragmento(
        texto,
        /no\s+(?:se\s+)?transfier\w*.{0,80}|encargad[oa]\s+del\s+tratamiento.{0,100}|como\s+encargad[oa].{0,80}/i,
      ),
      explicacion:
        "El aviso solo describe a un proveedor que trata los datos por cuenta del responsable, como encargado, y niega o no anuncia transferencias a terceros. Eso es remisión, no transferencia. El Reglamento, artículo 53, dice que la remisión no se informa al titular ni requiere su consentimiento. Forzar aquí un hallazgo del artículo 35 sería un falso positivo.",
      clausula: null,
      regla: "Remisión vs. transferencia",
    };
  } else if (!analisis.contexto.menciona_transferencias_terceros) {
    art35 = {
      estado: "no_aplica",
      evidencia: null,
      explicacion:
        "El aviso no anuncia transferencias a terceros. El artículo 35 no se actualiza. «No aplica» no significa que el elemento esté cumplido: significa que el supuesto no está presente.",
      clausula: null,
    };
  } else if (analisis.clausulaTransferencia) {
    art35 = {
      estado: "cumple",
      evidencia: fragmento(texto, /s[ií]\s+acepto\s+la\s+transferencia.{0,90}/i),
      explicacion:
        "Hay transferencias a terceros y una cláusula para aceptarlas o rechazarlas. Las que caben en el artículo 36 pueden hacerse sin consentimiento; las demás quedan sujetas a esa elección, como pide el artículo 35.",
      clausula: null,
    };
  } else if (analisis.contexto.excepcion_art36_aplica && !/socios\s+comerciales/i.test(texto)) {
    art35 = {
      estado: "cumple",
      evidencia: fragmento(texto, /art[ií]culo\s+36.{0,120}/i),
      explicacion:
        "Las transferencias descritas se colocan en los supuestos del artículo 36, que no exigen la cláusula de aceptación. No hay otra transferencia a terceros fuera de esa excepción.",
      clausula: null,
    };
  } else {
    art35 = {
      estado: "incompleto",
      evidencia: fragmento(texto, /transfer(?:ir|encia).{0,120}/i),
      explicacion:
        "El aviso anuncia transferencias a terceros y no incluye la cláusula para que la persona titular acepte o rechace, fuera de los supuestos del artículo 36.",
      clausula: CLAUSULAS.art35_clausula_transferencias ?? null,
      regla: "Cláusula de transferencia",
    };
  }

  let reg14: Eval;
  if (!tieneSecundarias(texto)) {
    reg14 = {
      estado: "no_aplica",
      evidencia: null,
      explicacion:
        "No se advierten finalidades distintas de las que dan origen a la relación jurídica. El mecanismo de negativa del artículo 14 del Reglamento no se actualiza.",
      clausula: null,
    };
  } else if (tieneNegativa(texto)) {
    reg14 = {
      estado: "cumple",
      evidencia: fragmento(texto, /negativa.{0,80}|[Nn]o autorizo.{0,80}|puede\s+negar.{0,60}/),
      explicacion:
        "Hay finalidades secundarias y un mecanismo para negarlas, como pide el artículo 14 del Reglamento.",
      clausula: null,
    };
  } else {
    reg14 = {
      estado: "ausente",
      evidencia: fragmento(texto, /promociones.{0,80}|encuestas.{0,60}|publicidad.{0,60}/i),
      explicacion:
        "Hay finalidades secundarias (promoción, publicidad o encuestas) y no se ofrece un mecanismo para negarlas. El artículo 14 del Reglamento lo exige.",
      clausula: CLAUSULAS.reg14_negativa_secundarias ?? null,
    };
  }

  const cookies = /cookies|tecnolog[ií]as de rastreo|web\s+beacons/i.test(texto);
  const regCookies: Eval = !cookies
    ? {
        estado: "no_aplica",
        evidencia: null,
        explicacion:
          "El aviso no menciona cookies ni otras tecnologías de rastreo. El párrafo tercero del artículo 14 del Reglamento no se actualiza.",
        clausula: null,
      }
    : /deshabilit/i.test(texto)
      ? {
          estado: "cumple",
          evidencia: fragmento(texto, /cookies.{0,160}/i),
          explicacion:
            "Se informa el uso de cookies o tecnologías de rastreo y la forma de deshabilitarlas, en los términos del artículo 14, párrafo tercero, del Reglamento.",
          clausula: null,
        }
      : {
          estado: "incompleto",
          evidencia: fragmento(texto, /cookies.{0,120}/i),
          explicacion:
            "Se mencionan cookies o tecnologías de rastreo, pero no la forma de deshabilitarlas.",
          clausula: CLAUSULAS.reg14_cookies ?? null,
        };

  let art16: Eval;
  if (analisis.contexto.tipo_aviso === "integral") {
    art16 = {
      estado: "no_aplica",
      evidencia: fragmento(texto, /AVISO DE PRIVACIDAD INTEGRAL/i),
      explicacion:
        "Este documento es el aviso integral. El artículo 16, fracción II, regula la modalidad simplificada, que es otro texto. Calificarlo aquí duplicaría los elementos del artículo 15.",
      clausula: null,
    };
  } else if (analisis.contexto.tipo_aviso === "simplificado") {
    const completo =
      identidad &&
      domicilio &&
      hayDatos &&
      hayIdentificacionSensibles &&
      mencionaFinalidades(texto) &&
      limitaUso(texto) &&
      /integral|https?:\/\//i.test(texto);
    art16 = completo
      ? {
          estado: "cumple",
          evidencia: fragmento(texto, /simplificad.{0,80}/i),
          explicacion:
            "La modalidad simplificada trae las fracciones I a IV del artículo 15 y señala dónde está el aviso integral.",
          clausula: null,
        }
      : {
          estado: "incompleto",
          evidencia: fragmento(texto, /simplificad.{0,80}/i),
          explicacion:
            "El aviso se presenta como simplificado y no reúne las fracciones I a IV del artículo 15 ni la liga al aviso integral, que exige el artículo 16, fracción II.",
          clausula: CLAUSULAS.art16_simplificado ?? null,
        };
  } else {
    art16 = {
      estado: "no_aplica",
      evidencia: null,
      explicacion:
        "El texto no se identifica como aviso simplificado. Las omisiones de contenido se califican en el artículo 15. Si este mismo texto se usa como aviso corto en un medio electrónico, tendría que cubrir las fracciones I a IV y enlazar al aviso integral.",
      clausula: null,
    };
  }

  return {
    art15_fr1_identidad_domicilio: fr1,
    art15_fr2_datos_y_sensibles: fr2,
    art15_fr3_finalidades_consentimiento: fr3,
    art15_fr4_limitar_uso: fr4,
    art15_fr5_derechos_arco: fr5,
    art15_fr6_cambios_aviso: fr6,
    art8_sensibles_escrito: art8,
    art7_financieros_expreso: art7,
    art7_revocacion: art7Rev,
    art35_clausula_transferencias: art35,
    reg14_negativa_secundarias: reg14,
    reg14_cookies: regCookies,
    art16_simplificado: art16,
  };
}

function textoUtil(valor: string | null | undefined): string | null {
  if (typeof valor !== "string") return null;
  const limpio = valor.trim();
  return limpio.length > 0 ? limpio : null;
}

function evidenciaSegura(texto: string, propuesta: string | null | undefined, respaldo: string | null): string | null {
  if (!propuesta) return respaldo;
  const limpia = propuesta.trim();
  if (limpia.length < 8) return respaldo;
  if (texto.includes(limpia)) return limpia;
  const compactar = (valor: string) => valor.replace(/\s+/g, " ").trim();
  if (compactar(texto).includes(compactar(limpia))) return compactar(limpia);
  return respaldo;
}

function falla(estado: EstadoCriterio): boolean {
  return estado === "ausente" || estado === "incompleto";
}

export function fraccionesDesdeHallazgos(
  hallazgos: Pick<HallazgoCriterio, "id" | "estado">[],
  analisis: Analisis,
): FraccionGrave[] {
  const fracciones: FraccionGrave[] = [];
  const estadoDe = (id: CriterioId) => hallazgos.find((hallazgo) => hallazgo.id === id)?.estado;
  if (falla(estadoDe("art8_sensibles_escrito") ?? "no_aplica") || falla(estadoDe("art7_financieros_expreso") ?? "no_aplica")) {
    fracciones.push("XIII");
  }
  if (falla(estadoDe("art35_clausula_transferencias") ?? "no_aplica")) fracciones.push("XII");
  if (analisis.plazoExcede || analisis.contexto.cobra_por_arco) fracciones.push("XVII");
  return fracciones;
}

function motivoGrave(fracciones: FraccionGrave[], sensibles: boolean): string {
  const consentimiento = fracciones.includes("XIII");
  const transferencia = fracciones.includes("XII");
  const soloArco = !consentimiento && !transferencia && fracciones.includes("XVII");
  if (soloArco) {
    return sensibles
      ? "Infracción grave por obstaculizar los derechos ARCO, con datos sensibles (Art. 58 fr. XVII / Art. 59 frs. III y IV)"
      : "Infracción grave por obstaculizar los derechos ARCO (Art. 58 fr. XVII / Art. 59 fr. III)";
  }
  if (sensibles && consentimiento && !transferencia) {
    return "Infracción grave por consentimiento o transferencia con datos sensibles (Art. 58 fr. XIII / Art. 59 frs. III y IV)";
  }
  if (sensibles && consentimiento && transferencia) {
    return "Infracción grave por consentimiento y transferencia con datos sensibles (Art. 58 frs. XII y XIII / Art. 59 frs. III y IV)";
  }
  if (sensibles && transferencia) {
    return "Infracción grave por transferencia ilícita con datos sensibles (Art. 58 fr. XII / Art. 59 frs. III y IV)";
  }
  if (consentimiento && transferencia) {
    return "Infracción grave por consentimiento y transferencia (Art. 58 frs. XII y XIII / Art. 59 fr. III)";
  }
  const fraccion = transferencia ? "XII" : "XIII";
  return `Infracción grave por consentimiento o transferencia (Art. 58 fr. ${fraccion} / Art. 59 fr. III)`;
}

function umaAMxn(umas: number, diaria: number): number {
  return Math.round(umas * diaria * 100) / 100;
}

function citarFracciones58(fracciones: FraccionGrave[]): string {
  const orden: FraccionGrave[] = ["XII", "XIII", "XVII"];
  const presentes = orden.filter((fraccion) => fracciones.includes(fraccion));
  if (presentes.length === 1) return `Art. 58, fracción ${presentes[0]}`;
  if (presentes.length === 2) return `Art. 58, fracciones ${presentes[0]} y ${presentes[1]}`;
  return `Art. 58, fracciones ${presentes.slice(0, -1).join(", ")} y ${presentes[presentes.length - 1]}`;
}

/**
 * Dos escalones, sin mezclarlos.
 * Fracción II (omisión del aviso, art. 58 fr. V): 100 a 160,000 UMA; con sensibles, tope 320,000.
 * Fracción III (fracciones XII, XIII o XVII): 200 a 320,000 UMA; con sensibles, tope 640,000.
 * Si ambos se actualizan, se muestra el escalón grave, que es el más alto, y no se suman.
 * El mínimo no se duplica: "hasta por dos veces" es el tope de la fracción IV.
 * No se suma la multa adicional por reincidencia.
 */
export function calcularExposicion(entrada: EntradaExposicion): RiesgoSancion {
  const diaria = entrada.umaDiaria ?? umaDiariaMxn();
  const base = {
    uma_diaria_mxn: diaria,
    uma_fuente: UMA_FUENTE,
    autoridad: AUTORIDAD,
    autoridad_fundamento: AUTORIDAD_FUNDAMENTO,
    articulo_59_literal: ART_59_LITERAL,
  };
  const graves = entrada.fraccionesGraves;
  const sensibles = entrada.datosSensibles;
  const notaReincidencia =
    "No se suma la multa adicional por reincidencia del primer enunciado del artículo 59, fracción IV: un aviso no demuestra que la infracción sea reiterada.";
  const nota2010 = entrada.alertaLey2010
    ? " La cita a la ley de 2010 es desactualización regulatoria; no sube por sí sola este escalón."
    : "";

  if (graves.length === 0 && !entrada.omisionAviso) {
    return {
      ...base,
      aplica: false,
      nivel: "ninguno",
      motivo: "Sin escalón de multa (Arts. 58 y 59)",
      uma_min: 0,
      uma_max: 0,
      uma_base_max: 0,
      mxn_min: 0,
      mxn_max: 0,
      doble_por_sensibles: false,
      fundamento: "Arts. 58 y 59, LFPDPPP 2025",
      detalle:
        "Los criterios aplicables no actualizan la fracción V del artículo 58 ni las fracciones XII, XIII o XVII. No hay exposición cuantificada en el artículo 59." +
        nota2010,
    };
  }

  if (graves.length > 0) {
    const umaMin = 200;
    const umaBaseMax = 320_000;
    const umaMax = sensibles ? 640_000 : umaBaseMax;
    const tambienOmision = entrada.omisionAviso
      ? " También hay omisiones del artículo 15 (Art. 58, fracción V, escalón de 100 a 160,000 UMA). No se suman los escalones: la tarjeta muestra solo el más alto."
      : "";
    const nexoFracciones = graves.length === 1 ? "por la fracción" : "por las fracciones";
    const detalle = sensibles
      ? `Escalón aplicado: artículo 59, fracción III, de 200 a 320,000 UMA, ${nexoFracciones} ${graves.join(", ")} del artículo 58. Como la infracción se comete en el tratamiento de datos sensibles, la fracción IV permite incrementar la sanción hasta por dos veces: el tope de exposición queda en 640,000 UMA. El mínimo del escalón permanece en 200 UMA. Ese tope no es el de una mera omisión del aviso, cuyo doble sería 320,000 UMA. ${notaReincidencia}${tambienOmision}${nota2010}`
      : `Escalón aplicado: artículo 59, fracción III, de 200 a 320,000 UMA, ${nexoFracciones} ${graves.join(", ")} del artículo 58. No hay datos sensibles, así que no se duplica el tope a 640,000 UMA. ${notaReincidencia}${tambienOmision}${nota2010}`;
    return {
      ...base,
      aplica: true,
      nivel: "grave",
      motivo: motivoGrave(graves, sensibles),
      uma_min: umaMin,
      uma_max: umaMax,
      uma_base_max: umaBaseMax,
      mxn_min: umaAMxn(umaMin, diaria),
      mxn_max: umaAMxn(umaMax, diaria),
      doble_por_sensibles: sensibles,
      fundamento: sensibles
        ? `${citarFracciones58(graves)}; Art. 59, fracciones III y IV, LFPDPPP 2025`
        : `${citarFracciones58(graves)}; Art. 59, fracción III, LFPDPPP 2025`,
      detalle,
    };
  }

  const umaMin = 100;
  const umaBaseMax = 160_000;
  const umaMax = sensibles ? 320_000 : umaBaseMax;
  const detalle = sensibles
    ? `Escalón aplicado: omisión de elementos del artículo 15 (Art. 58, fracción V), sancionada por el artículo 59, fracción II, de 100 a 160,000 UMA. Hay datos sensibles, así que la fracción IV permite duplicar ese tope hasta 320,000 UMA. No llega a 640,000 UMA: esa cifra es solo el doble del escalón grave de la fracción III. No se actualizan las fracciones XII o XIII. ${notaReincidencia}${nota2010}`
    : `Escalón aplicado: omisión de elementos del artículo 15 (Art. 58, fracción V), sancionada por el artículo 59, fracción II, de 100 a 160,000 UMA. No se actualiza el escalón grave de las fracciones XII o XIII, así que el tope no es 320,000 ni 640,000 UMA. ${notaReincidencia}${nota2010}`;
  return {
    ...base,
    aplica: true,
    nivel: "leve",
    motivo: sensibles
      ? "Omisión en el aviso con datos sensibles (Art. 58 fr. V / Art. 59 frs. II y IV)"
      : "Omisión en el aviso (Art. 58 fr. V / Art. 59 fr. II)",
    uma_min: umaMin,
    uma_max: umaMax,
    uma_base_max: umaBaseMax,
    mxn_min: umaAMxn(umaMin, diaria),
    mxn_max: umaAMxn(umaMax, diaria),
    doble_por_sensibles: sensibles,
    fundamento: sensibles
      ? "Art. 58, fracción V; Art. 59, fracciones II y IV, LFPDPPP 2025"
      : "Art. 58, fracción V; Art. 59, fracción II, LFPDPPP 2025",
    detalle,
  };
}

export function calcularSemaforo(alerta: boolean, hallazgos: { estado: EstadoCriterio }[]): Semaforo {
  const ausentes = hallazgos.filter((hallazgo) => hallazgo.estado === "ausente").length;
  const incompletos = hallazgos.filter((hallazgo) => hallazgo.estado === "incompleto").length;
  const fallos = ausentes + incompletos;
  if (fallos === 0 && !alerta) return "verde";
  if (alerta || ausentes >= 2 || fallos >= 4) return "rojo";
  return "amarillo";
}

function materializar(
  texto: string,
  evaluaciones: Record<CriterioId, Eval>,
  juicio: JuicioLLM | null,
  narrativa?: Partial<Record<CriterioId, NarrativaCriterio>> | null,
): HallazgoCriterio[] {
  return CRITERIO_IDS.map((id) => {
    const evalucion = evaluaciones[id];
    const meta = CRITERIOS[id];
    const delModelo = juicio?.criterios.find((criterio) => criterio.id === id);
    const curada = narrativa?.[id];
    const modeloCoincide = delModelo?.estado === evalucion.estado;
    const explicacion =
      (modeloCoincide ? delModelo?.explicacion : undefined) ||
      curada?.explicacion ||
      evalucion.explicacion;
    const evidencia = evidenciaSegura(
      texto,
      (modeloCoincide ? delModelo?.evidencia_aviso : undefined) ?? curada?.evidencia_aviso,
      evalucion.evidencia,
    );
    const clausulaPropuesta = falla(evalucion.estado)
      ? textoUtil(modeloCoincide ? delModelo?.clausula_sugerida : null) ??
        textoUtil(curada?.clausula_sugerida) ??
        textoUtil(evalucion.clausula) ??
        textoUtil(CLAUSULAS[id])
      : null;
    const conflicto = Boolean(delModelo && delModelo.estado !== evalucion.estado);
    const regla = evalucion.regla ?? (conflicto ? "Prevalece la regla determinista" : undefined);

    return {
      id,
      criterio: meta.criterio,
      grupo: meta.grupo,
      fundamento: fundamentoDe(id),
      infraccion: meta.infraccion,
      multa_uma: meta.multa_uma,
      estado: evalucion.estado,
      articulo_key: articuloKeyDe(id),
      articulo_literal: literalDe(id),
      evidencia_aviso: evidencia,
      explicacion,
      clausula_sugerida: clausulaPropuesta,
      regla_aplicada: regla,
    };
  });
}

export function aplicarReglas(
  texto: string,
  juicio: JuicioLLM | null,
  modo: ModoAnalisis,
  narrativa?: Partial<Record<CriterioId, NarrativaCriterio>> | null,
): ResultadoAuditoria {
  const analisis = analizarAviso(texto);
  const evaluaciones = evaluar(texto, analisis);
  const hallazgos = materializar(texto, evaluaciones, juicio, narrativa);
  const resumen = {
    cumple: hallazgos.filter((hallazgo) => hallazgo.estado === "cumple").length,
    incompleto: hallazgos.filter((hallazgo) => hallazgo.estado === "incompleto").length,
    ausente: hallazgos.filter((hallazgo) => hallazgo.estado === "ausente").length,
    no_aplica: hallazgos.filter((hallazgo) => hallazgo.estado === "no_aplica").length,
  };
  const aplicables = resumen.cumple + resumen.incompleto + resumen.ausente;
  const score = aplicables === 0 ? 100 : Math.round((resumen.cumple / aplicables) * 100);
  const alerta = analisis.senales.length > 0;
  const omisionAviso = ART15.some((id) => falla(evaluaciones[id].estado));
  const riesgo = calcularExposicion({
    omisionAviso,
    fraccionesGraves: fraccionesDesdeHallazgos(hallazgos, analisis),
    datosSensibles: analisis.contexto.trata_datos_sensibles,
    alertaLey2010: alerta,
  });

  return {
    modo,
    caso_id: identificarCaso(texto)?.id ?? null,
    tipo_aviso: analisis.contexto.tipo_aviso,
    semaforo: calcularSemaforo(alerta, hallazgos),
    score,
    alerta_ley_2010: alerta,
    senales_ley_2010: analisis.senales,
    contexto: analisis.contexto,
    hallazgos,
    resumen,
    riesgo_sancion: riesgo,
  };
}

export function auditarAviso(texto: string): ResultadoAuditoria {
  return aplicarReglas(texto, null, "fallback");
}
