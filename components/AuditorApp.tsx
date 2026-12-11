"use client";

import { Resultados } from "@/components/Resultados";
import { AVISOS_EJEMPLO } from "@/lib/casos";
import type { ResultadoAuditoria } from "@/lib/types";
import { useState } from "react";

export function AuditorApp() {
  const [texto, setTexto] = useState("");
  const [casoActivo, setCasoActivo] = useState<string | null>(null);
  const [resultado, setResultado] = useState<ResultadoAuditoria | null>(null);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [urlAviso, setUrlAviso] = useState("");
  const [extrayendo, setExtrayendo] = useState(false);
  const [notaUrl, setNotaUrl] = useState<string | null>(null);

  const avisoActivo = AVISOS_EJEMPLO.find((aviso) => aviso.id === casoActivo) ?? null;

  function cargar(id: string) {
    const aviso = AVISOS_EJEMPLO.find((item) => item.id === id);
    if (!aviso) return;
    setCasoActivo(id);
    setTexto(aviso.texto);
    setResultado(null);
    setError(null);
    setNotaUrl(null);
    setUrlAviso("");
  }

  async function extraer() {
    setExtrayendo(true);
    setError(null);
    setNotaUrl(null);
    try {
      const respuesta = await fetch("/api/extraer-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: urlAviso }),
      });
      const cuerpo = (await respuesta.json()) as {
        texto?: string;
        urlFinal?: string;
        origen?: "directo" | "descubierto";
        error?: string;
      };
      if (!respuesta.ok || !cuerpo.texto || !cuerpo.urlFinal) {
        setError(cuerpo.error ?? "No se pudo obtener el aviso. Puede pegar el texto manualmente.");
        return;
      }
      setTexto(cuerpo.texto);
      setCasoActivo(null);
      setResultado(null);
      setNotaUrl(
        cuerpo.origen === "descubierto"
          ? `La dirección indicada no era el aviso. Se encontró en ${cuerpo.urlFinal}. Revíselo y pulse Auditar aviso.`
          : `Se recuperó el texto de ${cuerpo.urlFinal}. Revíselo y pulse Auditar aviso.`,
      );
    } catch {
      setError("No hubo respuesta al consultar la página. Puede pegar el texto manualmente.");
    } finally {
      setExtrayendo(false);
    }
  }

  async function auditar() {
    setCargando(true);
    setError(null);
    try {
      const respuesta = await fetch("/api/audit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ texto }),
      });
      const cuerpo = (await respuesta.json()) as ResultadoAuditoria & { error?: string };
      if (!respuesta.ok) {
        setError(cuerpo.error ?? "No se pudo auditar el aviso.");
        setResultado(null);
        return;
      }
      setResultado(cuerpo);
      window.setTimeout(() => {
        document.getElementById("resultados")?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 40);
    } catch {
      setError("No hubo respuesta del auditor. Intente de nuevo.");
    } finally {
      setCargando(false);
    }
  }

  return (
    <div className="min-h-screen">
      <header className="border-b border-[#e3d9c8] bg-[#f7f3ea]">
        <div className="mx-auto max-w-6xl px-5 py-8">
          <p className="text-xs font-semibold tracking-[0.18em] text-[#8d6a2f] uppercase">
            Legal AI Hackathon by Lawgic
          </p>
          <div className="mt-3 flex flex-wrap items-end justify-between gap-6">
            <div>
              <h1 className="font-serif text-4xl text-[#172033] sm:text-5xl">Auditor de Avisos de Privacidad</h1>
              <p className="mt-2 max-w-2xl text-base text-[#3d4a5c]">
                LFPDPPP 2025 · DOF 20 de marzo de 2025 · reforma 14 de noviembre de 2025
              </p>
            </div>
            <p className="max-w-xs text-sm leading-relaxed text-[#3d4a5c]">
              Secretaría Anticorrupción y Buen Gobierno
              <span className="mt-1 block text-[#6d6458]">Artículo 2, fracción XV</span>
            </p>
          </div>
          <p className="mt-6 rounded-xl border border-[#e0c98a] bg-[#fff8e8] px-4 py-3 text-sm leading-relaxed text-[#5c4314]">
            Herramienta de apoyo para revisión por un abogado; no sustituye la asesoría jurídica.
          </p>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 py-8">
        <section className="rounded-3xl border border-[#e3d9c8] bg-[#fffdf8] p-5 sm:p-6">
          <h2 className="font-serif text-2xl text-[#172033]">Aviso a revisar</h2>
          <p className="mt-1 text-sm text-[#5c564c]">
            Cargue un caso de demostración, importe una página o pegue cualquier aviso. El texto no se guarda.
          </p>
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            {AVISOS_EJEMPLO.map((aviso, indice) => {
              const activo = casoActivo === aviso.id;
              return (
                <button
                  key={aviso.id}
                  type="button"
                  data-testid={`caso-${indice + 1}`}
                  onClick={() => cargar(aviso.id)}
                  className={`rounded-2xl border px-4 py-3 text-left transition ${
                    activo
                      ? "border-[#0f4c5c] bg-[#e7f1f3]"
                      : "border-[#e3d9c8] bg-white hover:border-[#0f4c5c]"
                  }`}
                >
                  <span className="block text-xs font-semibold tracking-wide text-[#0f4c5c] uppercase">
                    Caso {indice + 1}
                  </span>
                  <span className="mt-1 block font-semibold text-[#172033]">{aviso.etiqueta_demo}</span>
                </button>
              );
            })}
          </div>
          {avisoActivo ? <p className="mt-3 text-sm leading-relaxed text-[#3d4a5c]">{avisoActivo.descripcion}</p> : null}
          <label htmlFor="url-aviso" className="mt-5 block text-sm font-semibold text-[#172033]">
            Importar desde una URL (opcional)
          </label>
          <div className="mt-2 flex flex-col gap-2 sm:flex-row">
            <input
              id="url-aviso"
              data-testid="url-aviso"
              type="url"
              inputMode="url"
              value={urlAviso}
              onChange={(evento) => setUrlAviso(evento.target.value)}
              placeholder="https://ejemplo.com/aviso-de-privacidad"
              className="min-w-0 flex-1 rounded-2xl border border-[#e3d9c8] bg-white px-4 py-2.5 text-[15px] text-[#172033] outline-none focus:border-[#0f4c5c]"
            />
            <button
              type="button"
              data-testid="extraer"
              onClick={extraer}
              disabled={extrayendo || cargando || urlAviso.trim().length < 8}
              className="rounded-full border border-[#0f4c5c] px-4 py-2.5 text-sm font-semibold text-[#0f4c5c] disabled:cursor-not-allowed disabled:border-[#c5cdd0] disabled:text-[#9aa8ad]"
            >
              {extrayendo ? "Extrayendo…" : "Extraer aviso"}
            </button>
          </div>
          {notaUrl ? (
            <p data-testid="nota-url" className="mt-2 text-sm leading-relaxed text-[#0f4c5c]">
              {notaUrl}
            </p>
          ) : null}
          <label htmlFor="aviso" className="mt-5 block text-sm font-semibold text-[#172033]">
            Texto del aviso
          </label>
          <textarea
            id="aviso"
            data-testid="texto-aviso"
            value={texto}
            onChange={(evento) => {
              setTexto(evento.target.value);
              setCasoActivo(null);
              setNotaUrl(null);
            }}
            placeholder="Pegue aquí el aviso de privacidad."
            className="mt-2 min-h-64 w-full rounded-2xl border border-[#e3d9c8] bg-white px-4 py-3 text-[15px] leading-relaxed text-[#172033] outline-none focus:border-[#0f4c5c]"
          />
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-[#6d6458]">{texto.trim().length.toLocaleString("es-MX")} caracteres</p>
            <button
              type="button"
              data-testid="auditar"
              onClick={auditar}
              disabled={cargando || texto.trim().length < 30}
              className="rounded-full bg-[#0f4c5c] px-5 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-[#9aa8ad]"
            >
              {cargando ? "Auditando…" : "Auditar aviso"}
            </button>
          </div>
          {error ? <p className="mt-3 text-sm text-[#8f1d1d]">{error}</p> : null}
        </section>

        {resultado ? <Resultados resultado={resultado} /> : (
          <section className="mt-8 grid gap-3 md:grid-cols-3">
            {[
              ["Ley vigente", "Contrasta el aviso con la LFPDPPP 2025 y marca si sigue citando la ley de 2010 o al INAI."],
              ["Remisión y transferencia", "Que un proveedor en la nube actúe como encargado no implica, por sí solo, una transferencia del artículo 35."],
              ["Multa en código", "Los dos escalones del artículo 59 y la UMA 2026 se calculan en código. El modelo no inventa el monto."],
            ].map(([titulo, copia]) => (
              <article key={titulo} className="rounded-2xl border border-[#e3d9c8] bg-[#fffdf8] p-4">
                <h2 className="font-serif text-xl text-[#172033]">{titulo}</h2>
                <p className="mt-2 text-sm leading-relaxed text-[#3d4a5c]">{copia}</p>
              </article>
            ))}
          </section>
        )}
      </main>
      <footer className="mx-auto max-w-6xl px-5 pb-10 text-xs leading-relaxed text-[#6d6458]">
        Los textos de ley se cargan desde el acervo verificado y no los redacta el modelo. UMA diaria 2026: $117.31 MXN
        (INEGI, DOF 9 de enero de 2026), configurable con UMA_MXN_VALUE.
      </footer>
    </div>
  );
}
