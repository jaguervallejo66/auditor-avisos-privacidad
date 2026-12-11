"use client";

import { dictamenMarkdown } from "@/lib/dictamen";
import { etiquetaEstado, etiquetaSemaforo, formatoMxn, formatoUma } from "@/lib/formato";
import { GRUPOS } from "@/lib/criterios";
import type { EstadoCriterio, HallazgoCriterio, ResultadoAuditoria, Semaforo } from "@/lib/types";
import { useState } from "react";

const ESTADO: Record<EstadoCriterio, string> = {
  cumple: "bg-[#e7f6ee] text-[#0f6b45]",
  incompleto: "bg-[#fff4d8] text-[#8a5a00]",
  ausente: "bg-[#fdeceb] text-[#8f1d1d]",
  no_aplica: "bg-[#ece7de] text-[#5c564c]",
};

const SEMAFORO: Record<Semaforo, { panel: string; punto: string; frase: string }> = {
  verde: {
    panel: "bg-[#e7f6ee] text-[#0f6b45]",
    punto: "bg-[#14804a]",
    frase: "Los criterios aplicables están en orden.",
  },
  amarillo: {
    panel: "bg-[#fff4d8] text-[#8a5a00]",
    frase: "Hay un incumplimiento puntual. Conviene corregirlo antes de usar el aviso.",
    punto: "bg-[#c4840a]",
  },
  rojo: {
    panel: "bg-[#fdeceb] text-[#8f1d1d]",
    punto: "bg-[#b42318]",
    frase: "Hay incumplimientos graves o señales de la ley abrogada de 2010.",
  },
};

function BotonCopiar({ texto, etiqueta, prueba }: { texto: string; etiqueta: string; prueba?: string }) {
  const [copiado, setCopiado] = useState(false);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(texto);
    } catch {
      const area = document.createElement("textarea");
      area.value = texto;
      document.body.appendChild(area);
      area.select();
      document.execCommand("copy");
      area.remove();
    }
    setCopiado(true);
    window.setTimeout(() => setCopiado(false), 1800);
  }

  return (
    <button
      type="button"
      onClick={copiar}
      data-testid={prueba}
      className="rounded-full border border-[#cfc4b0] bg-white px-3 py-1.5 text-sm font-semibold text-[#1c2430] transition hover:border-[#0f4c5c] hover:text-[#0f4c5c]"
    >
      {copiado ? "Copiado" : etiqueta}
    </button>
  );
}

function TarjetaCriterio({ hallazgo }: { hallazgo: HallazgoCriterio }) {
  return (
    <article
      data-testid={`criterio-${hallazgo.id}`}
      className="rounded-2xl border border-[#e3d9c8] bg-[#fffdf8] p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-serif text-xl text-[#1c2430]">{hallazgo.criterio}</h3>
        </div>
        <span className={`rounded-full px-3 py-1 text-sm font-semibold ${ESTADO[hallazgo.estado]}`}>
          {etiquetaEstado(hallazgo.estado)}
        </span>
      </div>
      <p className="mt-3 text-sm text-[#3d4a5c]">{hallazgo.fundamento}</p>
      {hallazgo.regla_aplicada ? (
        <p
          data-testid={`regla-${hallazgo.id}`}
          className="mt-3 inline-flex rounded-full bg-[#e7eef8] px-3 py-1 text-sm font-semibold text-[#1d3f73]"
        >
          Regla determinista · {hallazgo.regla_aplicada}
        </p>
      ) : null}
      {hallazgo.evidencia_aviso ? (
        <blockquote className="mt-4 border-l-2 border-[#8d6a2f] pl-3 text-sm leading-relaxed break-words whitespace-normal text-[#1c2430]">
          <span className="mb-1 block text-xs font-semibold tracking-wide text-[#8d6a2f] uppercase">
            Cita del aviso
          </span>
          <span data-testid={`cita-${hallazgo.id}`} className="break-words">“{hallazgo.evidencia_aviso}”</span>
        </blockquote>
      ) : null}
      <p className="mt-4 text-[15px] leading-relaxed break-words text-[#243044]">{hallazgo.explicacion}</p>
      <details className="legal-details mt-4 rounded-xl bg-[#f6f1e7] px-4 py-3">
        <summary className="text-sm font-semibold text-[#0f4c5c]">Ver artículo literal</summary>
        <p className="legal-pre mt-3 break-words text-[#243044]">{hallazgo.articulo_literal}</p>
      </details>
      {hallazgo.clausula_sugerida?.trim() ? (
        <div className="mt-4 border-t border-[#efe6d6] pt-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-[#5c564c]">Cláusula sugerida para que el abogado la revise.</p>
            <BotonCopiar texto={hallazgo.clausula_sugerida.trim()} etiqueta="Copiar cláusula" />
          </div>
          <p
            data-testid={`clausula-${hallazgo.id}`}
            className="legal-pre mt-3 break-words text-[15px] text-[#243044]"
          >
            {hallazgo.clausula_sugerida.trim()}
          </p>
        </div>
      ) : null}
    </article>
  );
}

function TarjetaMulta({ resultado }: { resultado: ResultadoAuditoria }) {
  const riesgo = resultado.riesgo_sancion;
  const grave = riesgo.nivel === "grave";

  return (
    <section data-testid="multa" className="rounded-2xl bg-[#0f4c5c] p-6 text-[#f4efe6]">
      <p className="text-xs font-semibold tracking-[0.16em] text-[#d5e4e8] uppercase">Exposición a multa</p>
      <p
        className={`mt-3 inline-flex rounded-full px-3 py-1 text-xs font-semibold tracking-wide ${
          grave ? "bg-[#f3d2a4] text-[#5c3b12]" : riesgo.aplica ? "bg-[#d7ebe3] text-[#0f4c3a]" : "bg-white/15 text-white"
        }`}
      >
        {grave ? "Escalón grave · Art. 59 fr. III" : riesgo.aplica ? "Escalón de omisión · Art. 59 fr. II" : "Sin escalón"}
      </p>
      <p data-testid="motivo-multa" className="mt-4 text-base leading-snug font-semibold text-white">
        {riesgo.motivo}
      </p>
      {riesgo.aplica ? (
        <>
          <p className="mt-5 font-serif text-3xl leading-tight">
            {formatoUma(riesgo.uma_min)} a {formatoUma(riesgo.uma_max)} UMA
          </p>
          <p className="mt-1 text-lg text-[#d7ebe3]">
            {formatoMxn(riesgo.mxn_min)} a {formatoMxn(riesgo.mxn_max)} MXN
          </p>
          <dl className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
            <div className="rounded-xl bg-white/10 p-3">
              <dt className="text-[#d5e4e8]">Escalón legal, sin la fracción IV</dt>
              <dd className="mt-1 font-semibold">
                {formatoUma(riesgo.uma_min)} a {formatoUma(riesgo.uma_base_max)} UMA
              </dd>
            </div>
            <div className="rounded-xl bg-white/10 p-3">
              <dt className="text-[#d5e4e8]">
                {riesgo.doble_por_sensibles ? "Con datos sensibles (Art. 59 fr. IV)" : "Doble por datos sensibles"}
              </dt>
              <dd className="mt-1 font-semibold">
                {riesgo.doble_por_sensibles
                  ? `Hasta ${formatoUma(riesgo.uma_max)} UMA`
                  : "No se actualiza"}
              </dd>
            </div>
          </dl>
          {riesgo.nivel === "leve" && riesgo.doble_por_sensibles ? (
            <p className="mt-3 text-sm text-[#f3d2a4]">
              El doble de este escalón llega a 320,000 UMA. 640,000 UMA es solo el doble del escalón grave.
            </p>
          ) : null}
          {riesgo.nivel === "grave" && riesgo.doble_por_sensibles ? (
            <p className="mt-3 text-sm text-[#f3d2a4]">
              El doble del escalón grave llega a 640,000 UMA. No es el tope de una omisión del aviso.
            </p>
          ) : null}
        </>
      ) : (
        <p className="mt-4 text-lg">No hay exposición cuantificada en el artículo 59.</p>
      )}
      <p className="mt-5 text-justify text-sm leading-relaxed text-[#e7f2f4]">{riesgo.detalle}</p>
      <p className="mt-4 text-sm">
        Autoridad: {riesgo.autoridad}. {riesgo.autoridad_fundamento}.
      </p>
      <p className="mt-1 text-sm text-[#d5e4e8]">
        UMA diaria: {formatoMxn(riesgo.uma_diaria_mxn)} MXN. {riesgo.uma_fuente}.
      </p>
      <details className="legal-details mt-4">
        <summary className="text-sm font-semibold text-[#f3d2a4]">Ver artículo 59 literal</summary>
        <p className="legal-pre mt-3 text-[#f4efe6]">{riesgo.articulo_59_literal}</p>
      </details>
    </section>
  );
}

export function Resultados({ resultado }: { resultado: ResultadoAuditoria }) {
  const semaforo = SEMAFORO[resultado.semaforo];
  const aplicables = resultado.resumen.cumple + resultado.resumen.incompleto + resultado.resumen.ausente;
  const modo =
    resultado.modo === "fallback"
      ? "Modo demostración · sin clave de API. Reglas deterministas activas."
      : resultado.modo === "mock"
        ? "Modo demostración · análisis curado y reglas deterministas."
        : "El modelo redacta la explicación cuando coincide con el código. Artículos, estados y multas no los decide el modelo.";

  return (
    <div id="resultados" className="mt-8 scroll-mt-6">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-serif text-3xl text-[#1c2430]">Dictamen</h2>
          <p data-testid="modo-analisis" className="mt-1 max-w-xl text-sm text-[#5c564c]">
            {modo}
          </p>
        </div>
        <BotonCopiar
          texto={dictamenMarkdown(resultado)}
          etiqueta="Copiar dictamen en Markdown"
          prueba="copiar-dictamen"
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <section data-testid="semaforo" className={`rounded-2xl p-6 ${semaforo.panel}`}>
          <div className="flex items-center gap-3">
            <span className={`h-4 w-4 rounded-full ${semaforo.punto}`} aria-hidden />
            <p className="font-serif text-4xl">{etiquetaSemaforo(resultado.semaforo)}</p>
          </div>
          <p className="mt-3 text-base leading-relaxed">
            {resultado.semaforo === "amarillo" && resultado.riesgo_sancion.nivel === "grave"
              ? "Cumple la mayoría de los criterios, pero tiene un fallo crítico con exposición a multa grave. Corríjalo antes de usar el aviso."
              : semaforo.frase}
          </p>
          <p className="mt-4 text-sm font-semibold">
            {resultado.resumen.cumple} de {aplicables} criterios aplicables en orden
          </p>
          <dl className="mt-4 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
            {(
              [
                ["Cumple", resultado.resumen.cumple],
                ["Incompleto", resultado.resumen.incompleto],
                ["Ausente", resultado.resumen.ausente],
                ["No aplica", resultado.resumen.no_aplica],
              ] as const
            ).map(([etiqueta, valor]) => (
              <div key={etiqueta} className="rounded-xl bg-white/60 px-3 py-2">
                <dt>{etiqueta}</dt>
                <dd className="font-serif text-2xl">{valor}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-3 text-xs leading-relaxed">
            «No aplica» significa que el supuesto no se actualiza. No suma como cumplimiento ni como incumplimiento.
          </p>
        </section>
        <TarjetaMulta resultado={resultado} />
      </div>

      {resultado.alerta_ley_2010 ? (
        <section
          data-testid="alerta-2010"
          className="mt-4 rounded-2xl border border-[#e7b4ae] bg-[#fdeceb] px-5 py-4 text-[#6f1d18]"
        >
          <h3 className="font-serif text-2xl">Señales de la ley anterior (2010)</h3>
          <ul className="mt-3 space-y-2 text-sm leading-relaxed">
            {resultado.senales_ley_2010.map((senal) => (
              <li key={senal}>{senal}</li>
            ))}
          </ul>
        </section>
      ) : null}

      <div className="mt-8 space-y-8">
        {GRUPOS.map((grupo) => {
          const hallazgos = resultado.hallazgos.filter((hallazgo) => hallazgo.grupo === grupo.id);
          if (hallazgos.length === 0) return null;
          return (
            <section key={grupo.id}>
              <div className="mb-3">
                <h3 className="font-serif text-2xl text-[#1c2430]">{grupo.titulo}</h3>
                <p className="text-sm text-[#5c564c]">{grupo.subtitulo}</p>
              </div>
              <div className="grid gap-3">{hallazgos.map((hallazgo) => <TarjetaCriterio key={hallazgo.id} hallazgo={hallazgo} />)}</div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
