import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import { hayLlaveDeModelo, modelo, prepararAviso } from "./llm";

const CLAVES = ["OPENAI_API_KEY", "ANTHROPIC_API_KEY", "LLM_MODEL", "ANTHROPIC_MODEL"] as const;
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

describe("modelo de Anthropic", { concurrency: 1 }, () => {
  it("usa claude-haiku-4-5 si no hay override", () => {
    delete process.env.ANTHROPIC_MODEL;
    delete process.env.LLM_MODEL;
    assert.equal(modelo("anthropic"), "claude-haiku-4-5");
  });

  it("ANTHROPIC_MODEL sustituye el default y recorta espacios", () => {
    process.env.ANTHROPIC_MODEL = " claude-sonnet-4-6 ";
    process.env.LLM_MODEL = "claude-opus-4-5";
    assert.equal(modelo("anthropic"), "claude-sonnet-4-6");
  });

  it("ignora un ANTHROPIC_MODEL vacío y un LLM_MODEL de OpenAI", () => {
    process.env.ANTHROPIC_MODEL = "   ";
    process.env.LLM_MODEL = "gpt-4o-mini";
    assert.equal(modelo("anthropic"), "claude-haiku-4-5");
  });

  it("LLM_MODEL de Claude sustituye el default si ANTHROPIC_MODEL no está", () => {
    delete process.env.ANTHROPIC_MODEL;
    process.env.LLM_MODEL = "claude-sonnet-4-6";
    assert.equal(modelo("anthropic"), "claude-sonnet-4-6");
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
