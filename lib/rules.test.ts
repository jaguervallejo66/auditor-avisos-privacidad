import assert from "node:assert/strict";
import { describe, it } from "node:test";
import articulos from "../data/articulos-lfpdppp-2025.json";
import { AVISOS_EJEMPLO } from "./casos";
import { narrativaPorCaso } from "./mock";
import {
  aplicarReglas,
  auditarAviso,
  calcularExposicion,
  detectarSenalesLey2010,
  extraerCita,
} from "./rules";
import { CRITERIO_IDS, type CriterioId, type EstadoCriterio, type JuicioLLM } from "./types";

process.env.UMA_MXN_VALUE = "117.31";

function mapa(texto: string) {
  const resultado = auditarAviso(texto);
  return Object.fromEntries(resultado.hallazgos.map((hallazgo) => [hallazgo.id, hallazgo.estado])) as Record<
    CriterioId,
    EstadoCriterio
  >;
}

const caso1 = AVISOS_EJEMPLO[0];
const caso2 = AVISOS_EJEMPLO[1];
const caso3 = AVISOS_EJEMPLO[2];

describe("casos de demostración", () => {
  it("caso 1 dispara la alerta de la ley de 2010 y queda en rojo", () => {
    const resultado = auditarAviso(caso1.texto);
    assert.equal(resultado.alerta_ley_2010, true);
    assert.equal(resultado.semaforo, "rojo");
    assert.equal(resultado.caso_id, "caso_1_cafeteria_ley_2010");
    const senales = resultado.senales_ley_2010.join(" ");
    assert.match(senales, /INAI/);
    assert.match(senales, /2010/);
    assert.match(senales, /Instituto Nacional de Transparencia/);
    assert.deepEqual(mapa(caso1.texto), {
      art15_fr1_identidad_domicilio: "cumple",
      art15_fr2_datos_y_sensibles: "incompleto",
      art15_fr3_finalidades_consentimiento: "incompleto",
      art15_fr4_limitar_uso: "ausente",
      art15_fr5_derechos_arco: "incompleto",
      art15_fr6_cambios_aviso: "incompleto",
      art8_sensibles_escrito: "no_aplica",
      art7_financieros_expreso: "no_aplica",
      art7_revocacion: "ausente",
      art35_clausula_transferencias: "no_aplica",
      reg14_negativa_secundarias: "ausente",
      reg14_cookies: "no_aplica",
      art16_simplificado: "no_aplica",
    });
    const art35 = resultado.hallazgos.find((hallazgo) => hallazgo.id === "art35_clausula_transferencias");
    assert.equal(art35?.regla_aplicada, undefined);
    assert.equal(resultado.riesgo_sancion.nivel, "leve");
    assert.equal(resultado.riesgo_sancion.doble_por_sensibles, false);
    assert.equal(
      resultado.riesgo_sancion.motivo,
      "Omisión en el aviso (Art. 58 fr. V / Art. 59 fr. II)",
    );
    assert.equal(resultado.riesgo_sancion.uma_min, 100);
    assert.equal(resultado.riesgo_sancion.uma_max, 160_000);
    assert.equal(resultado.riesgo_sancion.uma_base_max, 160_000);
    assert.equal(resultado.riesgo_sancion.mxn_min, 11_731);
    assert.equal(resultado.riesgo_sancion.mxn_max, 18_769_600);
    assert.equal(resultado.riesgo_sancion.autoridad, "Secretaría Anticorrupción y Buen Gobierno");
  });

  it("caso 2 marca el consentimiento de sensibles y fuerza la remisión como no aplica", () => {
    const resultado = auditarAviso(caso2.texto);
    assert.equal(resultado.alerta_ley_2010, false);
    assert.equal(resultado.semaforo, "amarillo");
    assert.equal(resultado.contexto.trata_datos_sensibles, true);
    assert.equal(resultado.contexto.solo_remision_encargados, true);
    assert.equal(resultado.contexto.menciona_transferencias_terceros, false);
    const art8 = resultado.hallazgos.find((hallazgo) => hallazgo.id === "art8_sensibles_escrito");
    const art35 = resultado.hallazgos.find((hallazgo) => hallazgo.id === "art35_clausula_transferencias");
    assert.equal(art8?.estado, "incompleto");
    assert.equal(art8?.regla_aplicada, "Consentimiento de datos sensibles");
    assert.equal(art35?.estado, "no_aplica");
    assert.equal(art35?.regla_aplicada, "Remisión vs. transferencia");
    assert.equal(resultado.resumen.ausente, 0);
    assert.equal(resultado.resumen.incompleto, 1);
    assert.equal(resultado.riesgo_sancion.nivel, "grave");
    assert.equal(resultado.riesgo_sancion.doble_por_sensibles, true);
    assert.equal(
      resultado.riesgo_sancion.motivo,
      "Infracción grave por consentimiento o transferencia con datos sensibles (Art. 58 fr. XIII / Art. 59 frs. III y IV)",
    );
    assert.equal(resultado.riesgo_sancion.uma_min, 200);
    assert.equal(resultado.riesgo_sancion.uma_base_max, 320_000);
    assert.equal(resultado.riesgo_sancion.uma_max, 640_000);
    assert.equal(resultado.riesgo_sancion.mxn_max, 75_078_400);
    assert.equal(
      resultado.riesgo_sancion.fundamento,
      "Art. 58, fracción XIII; Art. 59, fracciones III y IV, LFPDPPP 2025",
    );
    assert.match(resultado.riesgo_sancion.detalle, /por la fracción XIII del artículo 58/);
    assert.match(resultado.riesgo_sancion.detalle, /640,000/);
    assert.match(resultado.riesgo_sancion.detalle, /no es el de una mera omisión/i);
  });

  it("caso 3 queda en verde, sin falsos positivos y sin multa", () => {
    const resultado = auditarAviso(caso3.texto);
    assert.equal(resultado.alerta_ley_2010, false);
    assert.equal(resultado.semaforo, "verde");
    assert.equal(resultado.contexto.solo_remision_encargados, false);
    assert.equal(resultado.contexto.menciona_transferencias_terceros, true);
    assert.equal(resultado.contexto.trata_datos_sensibles, false);
    assert.equal(resultado.contexto.trata_datos_financieros, true);
    const falsos = resultado.hallazgos.filter(
      (hallazgo) => hallazgo.estado === "ausente" || hallazgo.estado === "incompleto",
    );
    assert.deepEqual(falsos, []);
    assert.deepEqual(mapa(caso3.texto), {
      art15_fr1_identidad_domicilio: "cumple",
      art15_fr2_datos_y_sensibles: "cumple",
      art15_fr3_finalidades_consentimiento: "cumple",
      art15_fr4_limitar_uso: "cumple",
      art15_fr5_derechos_arco: "cumple",
      art15_fr6_cambios_aviso: "cumple",
      art8_sensibles_escrito: "no_aplica",
      art7_financieros_expreso: "cumple",
      art7_revocacion: "cumple",
      art35_clausula_transferencias: "cumple",
      reg14_negativa_secundarias: "cumple",
      reg14_cookies: "cumple",
      art16_simplificado: "no_aplica",
    });
    const art35 = resultado.hallazgos.find((hallazgo) => hallazgo.id === "art35_clausula_transferencias");
    assert.equal(art35?.regla_aplicada, undefined);
    assert.equal(resultado.riesgo_sancion.aplica, false);
    assert.equal(resultado.riesgo_sancion.uma_max, 0);
  });
});

describe("textos de ley y multa", () => {
  it("inyecta el artículo literal del acervo, sin redactarlo", () => {
    const resultado = auditarAviso(caso2.texto);
    for (const hallazgo of resultado.hallazgos) {
      assert.equal(hallazgo.articulo_literal, articulos.por_criterio[hallazgo.id].articulo_literal);
      assert.equal(hallazgo.fundamento, articulos.por_criterio[hallazgo.id].fundamento);
    }
    assert.equal(resultado.riesgo_sancion.articulo_59_literal, articulos.lfpdppp_2025.art_59);
    assert.equal(resultado.riesgo_sancion.autoridad, articulos.metadata.autoridad);
  });

  it("separa el doble de la omisión (320,000) del doble del escalón grave (640,000)", () => {
    const omisionSensibles = calcularExposicion({
      omisionAviso: true,
      fraccionesGraves: [],
      datosSensibles: true,
      umaDiaria: 117.31,
    });
    assert.equal(omisionSensibles.uma_min, 100);
    assert.equal(omisionSensibles.uma_base_max, 160_000);
    assert.equal(omisionSensibles.uma_max, 320_000);
    assert.equal(
      omisionSensibles.motivo,
      "Omisión en el aviso con datos sensibles (Art. 58 fr. V / Art. 59 frs. II y IV)",
    );
    assert.match(omisionSensibles.detalle, /No llega a 640,000 UMA: esa cifra/);
    assert.equal(omisionSensibles.detalle.includes("ese cifra"), false);

    const graveSensibles = calcularExposicion({
      omisionAviso: false,
      fraccionesGraves: ["XIII"],
      datosSensibles: true,
      umaDiaria: 117.31,
    });
    assert.equal(graveSensibles.uma_min, 200);
    assert.equal(graveSensibles.uma_base_max, 320_000);
    assert.equal(graveSensibles.uma_max, 640_000);
    assert.equal(graveSensibles.mxn_max, 75_078_400);
    assert.equal(
      graveSensibles.fundamento,
      "Art. 58, fracción XIII; Art. 59, fracciones III y IV, LFPDPPP 2025",
    );

    const graveSinSensibles = calcularExposicion({
      omisionAviso: true,
      fraccionesGraves: ["XII"],
      datosSensibles: false,
      umaDiaria: 117.31,
    });
    assert.equal(graveSinSensibles.nivel, "grave");
    assert.equal(graveSinSensibles.uma_max, 320_000);
    assert.equal(graveSinSensibles.doble_por_sensibles, false);
    assert.match(graveSinSensibles.motivo, /Art\. 58 fr\. XII \/ Art\. 59 fr\. III/);
    assert.equal(
      graveSinSensibles.fundamento,
      "Art. 58, fracción XII; Art. 59, fracción III, LFPDPPP 2025",
    );
    assert.match(graveSinSensibles.detalle, /No se suman/);

    const varias = calcularExposicion({
      omisionAviso: false,
      fraccionesGraves: ["XVII", "XII"],
      datosSensibles: false,
      umaDiaria: 117.31,
    });
    assert.equal(varias.fundamento, "Art. 58, fracciones XII y XVII; Art. 59, fracción III, LFPDPPP 2025");
    assert.match(varias.detalle, /por las fracciones XVII, XII del artículo 58/);
  });

  it("respeta UMA_MXN_VALUE", () => {
    process.env.UMA_MXN_VALUE = "10";
    const resultado = auditarAviso(caso1.texto);
    assert.equal(resultado.riesgo_sancion.uma_diaria_mxn, 10);
    assert.equal(resultado.riesgo_sancion.mxn_min, 1_000);
    assert.equal(resultado.riesgo_sancion.mxn_max, 1_600_000);
    process.env.UMA_MXN_VALUE = "117.31";
  });
});

describe("el modelo no pisa las reglas", () => {
  it("un juicio hostil no convierte la remisión en transferencia ni absuelve el art. 8", () => {
    const juicio: JuicioLLM = {
      tipo_aviso: "integral",
      criterios: CRITERIO_IDS.map((id) => ({
        id,
        estado: id === "art8_sensibles_escrito" ? "cumple" : "ausente",
        evidencia_aviso: "ESTA CITA NO ESTÁ EN EL AVISO",
        explicacion: "el modelo se equivocó",
        clausula_sugerida: "cláusula inventada",
      })),
    };
    const resultado = aplicarReglas(caso2.texto, juicio, "llm");
    const art8 = resultado.hallazgos.find((hallazgo) => hallazgo.id === "art8_sensibles_escrito");
    const art35 = resultado.hallazgos.find((hallazgo) => hallazgo.id === "art35_clausula_transferencias");
    assert.equal(art8?.estado, "incompleto");
    assert.equal(art35?.estado, "no_aplica");
    assert.equal(art35?.regla_aplicada, "Remisión vs. transferencia");
    assert.match(art8?.explicacion ?? "", /tácito/);
    assert.equal(art8?.explicacion.includes("el modelo se equivocó"), false);
    assert.equal(art8?.evidencia_aviso?.includes("ESTA CITA"), false);
    assert.equal(resultado.riesgo_sancion.uma_max, 640_000);
  });

  it("detecta un aviso simplificado que omite las fracciones II y IV", () => {
    const senales = detectarSenalesLey2010(
      "AVISO DE PRIVACIDAD SIMPLIFICADO. Comercial del Centro, S.A. de C.V., domicilio en Calle 1. Finalidad: vender.",
    );
    assert.ok(senales.some((senal) => /II y IV/.test(senal)));
  });
});

describe("citas del aviso", () => {
  it("abre la cita hasta la oración, separa palomitas y no corta a mitad de palabra", () => {
    const texto =
      "Nota previa del responsable.\nDatos financieros y patrimoniales.✓✓✓Identificadores en línea.✓✓✓Interacciones posteriores del titular.";
    const cita = extraerCita(texto, /datos\s+financieros.{0,24}/i);
    assert.equal(
      cita,
      "Datos financieros y patrimoniales. ✓ Identificadores en línea. ✓ Interacciones posteriores del titular.",
    );
    assert.equal(/Identif(?!icadores)/.test(cita ?? ""), false);
    assert.equal(/Interac(?!ciones)/.test(cita ?? ""), false);
    assert.equal(/[✓✔]{2,}/.test(cita ?? ""), false);
    assert.equal(cita?.includes("…"), false);
  });

  it("recorta en el límite de la palabra y marca el corte con puntos suspensivos", () => {
    const izquierda = Array.from({ length: 40 }, (_, indice) => `previo${indice}`);
    const derecha = Array.from({ length: 40 }, (_, indice) => `posterior${indice}`);
    const texto = `Antes.\n${izquierda.join(" ")} Datos financieros aqui mismo ${derecha.join(" ")}. Después.`;
    const cita = extraerCita(texto, /Datos financieros/);
    assert.ok(cita);
    assert.ok(cita.length <= 320, `largo ${cita.length}`);
    assert.match(cita, /^…/);
    assert.match(cita, /…$/);
    assert.match(cita, /Datos financieros/);
    const cuerpo = cita.replace(/^…/, "").replace(/…$/, "");
    assert.equal(cuerpo.startsWith(" "), false);
    assert.equal(cuerpo.endsWith(" "), false);
    const palabras = new Set([...izquierda, ...derecha, "Datos", "financieros", "aqui", "mismo"]);
    for (const token of cuerpo.split(" ")) {
      assert.equal(palabras.has(token), true, token);
    }
    assert.equal(cuerpo.includes("Antes"), false);
    assert.equal(cuerpo.includes("Después"), false);
  });

  it("no parte abreviaturas como S.A. al buscar el domicilio", () => {
    const texto = "Acme, S.A. de C.V., con domicilio en Calle Libertad 10. Siguiente oración del aviso.";
    const cita = extraerCita(texto, /domicilio.{0,12}/i);
    assert.match(cita ?? "", /S\.A\. de C\.V\., con domicilio en Calle Libertad 10\./);
    assert.equal(cita?.includes("Siguiente"), false);
  });
});

describe("cláusulas de hallazgos incompletos o ausentes", () => {
  it("el modo determinista siempre propone una cláusula y el art. 7 financiero no queda vacío", () => {
    const aviso = [
      "Taller del Centro, S.A. de C.V., con domicilio en Calle Reforma 100, Colonia Centro, C.P. 06000, Ciudad de México.",
      "Recabamos datos personales de identificación y contacto: nombre y correo electrónico.",
      "Tratamos datos financieros y patrimoniales.✓✓✓Identificadores en línea.✓✓✓Interacciones de pago con la cuenta bancaria y la CLABE.",
      "También tratamos datos personales sensibles de salud. Al contratar, usted otorga su consentimiento tácito.",
      "Los datos serán utilizados para cobrar el servicio y enviar promociones.",
    ].join("\n");
    const resultado = auditarAviso(aviso);
    const art7 = resultado.hallazgos.find((hallazgo) => hallazgo.id === "art7_financieros_expreso");
    const art8 = resultado.hallazgos.find((hallazgo) => hallazgo.id === "art8_sensibles_escrito");
    assert.equal(art7?.estado, "incompleto");
    assert.equal(art7?.regla_aplicada, "Consentimiento de datos financieros");
    assert.match(art7?.clausula_sugerida ?? "", /artículo 7/i);
    assert.match(art7?.evidencia_aviso ?? "", /financieros/);
    assert.equal(/[✓✔]{2,}/.test(art7?.evidencia_aviso ?? ""), false);
    assert.equal(art7?.evidencia_aviso?.endsWith("Interac"), false);
    assert.equal(art8?.estado, "incompleto");
    assert.match(art8?.clausula_sugerida ?? "", /artículo 8/i);
    for (const hallazgo of resultado.hallazgos) {
      if (hallazgo.estado === "incompleto" || hallazgo.estado === "ausente") {
        assert.ok(hallazgo.clausula_sugerida?.trim(), hallazgo.id);
      }
    }
  });

  it("si el modelo coincide pero deja la cláusula en blanco, se usa el texto determinista", () => {
    const base = auditarAviso(caso1.texto);
    const juicio: JuicioLLM = {
      criterios: base.hallazgos.map((hallazgo) => ({
        id: hallazgo.id,
        estado: hallazgo.estado,
        evidencia_aviso: null,
        explicacion: hallazgo.explicacion,
        clausula_sugerida: hallazgo.id === "art15_fr4_limitar_uso" ? "Cláusula concreta del modelo para limitar el uso." : "   ",
      })),
    };
    const resultado = aplicarReglas(caso1.texto, juicio, "fallback");
    const limitar = resultado.hallazgos.find((hallazgo) => hallazgo.id === "art15_fr4_limitar_uso");
    assert.equal(limitar?.clausula_sugerida, "Cláusula concreta del modelo para limitar el uso.");
    for (const hallazgo of resultado.hallazgos) {
      if (hallazgo.estado === "incompleto" || hallazgo.estado === "ausente") {
        assert.ok(hallazgo.clausula_sugerida?.trim(), hallazgo.id);
        assert.notEqual(hallazgo.clausula_sugerida?.trim(), "");
      } else {
        assert.equal(hallazgo.clausula_sugerida, null, hallazgo.id);
      }
    }
  });
});

describe("citas curadas", () => {
  it("las citas de los tres casos son fragmentos del aviso", () => {
    for (const aviso of AVISOS_EJEMPLO) {
      const narrativa = narrativaPorCaso(aviso.id);
      assert.ok(narrativa);
      for (const [id, item] of Object.entries(narrativa)) {
        if (item?.evidencia_aviso) {
          assert.equal(
            aviso.texto.includes(item.evidencia_aviso),
            true,
            `${aviso.id} ${id}`,
          );
        }
      }
    }
  });
});
