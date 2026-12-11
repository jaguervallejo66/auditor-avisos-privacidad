import { etiquetaEstado, etiquetaSemaforo, formatoMxn, formatoUma } from "./formato";
import type { ResultadoAuditoria } from "./types";

function bloque(titulo: string, cuerpo: string | null | undefined): string {
  if (!cuerpo) return "";
  return `**${titulo}.** ${cuerpo}\n\n`;
}

export function dictamenMarkdown(resultado: ResultadoAuditoria): string {
  const riesgo = resultado.riesgo_sancion;
  const aplicables = resultado.resumen.cumple + resultado.resumen.incompleto + resultado.resumen.ausente;
  const literalesVistos = new Set<string>();
  const lineas: string[] = [
    "# Dictamen de auditoría de aviso de privacidad",
    "",
    "Herramienta de apoyo para revisión por un abogado; no sustituye la asesoría jurídica.",
    "LFPDPPP 2025 (DOF 20 de marzo de 2025, reforma 14 de noviembre de 2025).",
    "",
    `- Semáforo: **${etiquetaSemaforo(resultado.semaforo)}**`,
    `- Criterios aplicables en orden: ${resultado.resumen.cumple} de ${aplicables}`,
    `- Cumple: ${resultado.resumen.cumple} · Incompleto: ${resultado.resumen.incompleto} · Ausente: ${resultado.resumen.ausente} · No aplica: ${resultado.resumen.no_aplica}`,
    `- Alerta de la ley de 2010: ${resultado.alerta_ley_2010 ? "sí" : "no"}`,
    "",
  ];

  if (resultado.senales_ley_2010.length > 0) {
    lineas.push("## Señales de la ley anterior (2010)", "");
    for (const senal of resultado.senales_ley_2010) lineas.push(`- ${senal}`);
    lineas.push("");
  }

  lineas.push("## Exposición a multa", "", `**${riesgo.motivo}**`, "");
  if (riesgo.aplica) {
    lineas.push(
      `- Exposición: ${formatoUma(riesgo.uma_min)} a ${formatoUma(riesgo.uma_max)} UMA (${formatoMxn(riesgo.mxn_min)} a ${formatoMxn(riesgo.mxn_max)}).`,
      `- Escalón legal, antes de la fracción IV: ${formatoUma(riesgo.uma_min)} a ${formatoUma(riesgo.uma_base_max)} UMA.`,
      `- Doble por datos sensibles (Art. 59, fracción IV): ${riesgo.doble_por_sensibles ? `sí, tope ${formatoUma(riesgo.uma_max)} UMA` : "no"}.`,
    );
  } else {
    lineas.push("- No hay exposición cuantificada en el artículo 59.");
  }
  lineas.push(
    `- Autoridad: ${riesgo.autoridad} (${riesgo.autoridad_fundamento}).`,
    `- UMA diaria: ${formatoMxn(riesgo.uma_diaria_mxn)} (${riesgo.uma_fuente}).`,
    "",
    riesgo.detalle,
    "",
    "### Artículo 59, texto literal",
    "",
    riesgo.articulo_59_literal,
    "",
    "## Hallazgos",
    "",
  );

  for (const hallazgo of resultado.hallazgos) {
    lineas.push(`### ${hallazgo.criterio}`, "");
    lineas.push(`- ID: \`${hallazgo.id}\``);
    lineas.push(`- Estado: **${etiquetaEstado(hallazgo.estado)}**`);
    lineas.push(`- Fundamento: ${hallazgo.fundamento}`);
    if (hallazgo.regla_aplicada) lineas.push(`- Regla determinista: ${hallazgo.regla_aplicada}`);
    lineas.push("");
    lineas.push(bloque("Cita del aviso", hallazgo.evidencia_aviso));
    lineas.push(hallazgo.explicacion, "");
    if (hallazgo.clausula_sugerida) {
      lineas.push("**Cláusula sugerida para revisión del abogado.**", "", hallazgo.clausula_sugerida, "");
    }
    if (literalesVistos.has(hallazgo.articulo_key)) {
      lineas.push(`Texto literal ya transcrito en este dictamen (\`${hallazgo.articulo_key}\`).`, "");
    } else {
      literalesVistos.add(hallazgo.articulo_key);
      lineas.push("**Artículo literal cargado del acervo verificado.**", "", hallazgo.articulo_literal, "");
    }
  }

  lineas.push(
    "---",
    "",
    "Los artículos no fueron redactados por el modelo. Salen de `data/articulos-lfpdppp-2025.json`. Las multas las calcula el código con la UMA configurada.",
  );
  return lineas.join("\n");
}
