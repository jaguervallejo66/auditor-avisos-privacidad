import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { hayLlaveDeModelo, prepararAviso } from "./llm";

const CLAVES = ["OPENAI_API_KEY", "ANTHROPIC_API_KEY"] as const;
const previas = Object.fromEntries(CLAVES.map((nombre) => [nombre, process.env[nombre]]));

afterEach(() => {
  for (const nombre of CLAVES) {
    const previa = previas[nombre];
    if (previa === undefined) delete process.env[nombre];
    else process.env[nombre] = previa;
  }
});

describe("hayLlaveDeModelo", { concurrency: 1 }, () => {
  it("ignora claves vacías o de solo espacios", () => {
    process.env.OPENAI_API_KEY = "  ";
    process.env.ANTHROPIC_API_KEY = "";
    assert.equal(hayLlaveDeModelo(), false);
  });

  it("acepta cualquiera de las dos claves con texto", () => {
    delete process.env.OPENAI_API_KEY;
    process.env.ANTHROPIC_API_KEY = " sk-ant-test ";
    assert.equal(hayLlaveDeModelo(), true);
  });
});

describe("prepararAviso", () => {
  it("deja intacto un aviso de hasta 45 000 caracteres, aunque pase de 35 000", () => {
    const aviso = `inicio ${"a".repeat(36_000)} cierre`;
    assert.ok(aviso.length > 35_000);
    assert.ok(aviso.length <= 45_000);
    assert.equal(prepararAviso(aviso), aviso);
  });

  it("recorta un aviso de ~50 KB conservando el inicio y el cierre", () => {
    const inicio = "IDENTIDAD DEL RESPONSABLE Spotify AB";
    const cierre = "DERECHOS ARCO Y TRANSFERENCIAS FINALES";
    const aviso = `${inicio}\n\n${"m".repeat(52_000)}\n\n${cierre}`;
    const recortado = prepararAviso(aviso);

    assert.ok(recortado.length <= 45_000);
    assert.ok(recortado.startsWith(inicio));
    assert.ok(recortado.endsWith(cierre));
    assert.match(recortado, /tramo intermedio/);
  });
});
