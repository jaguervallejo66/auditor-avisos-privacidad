import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  ErrorExtraccion,
  afirmarUrlPublica,
  direccionBloqueada,
  descubrirEnlaceAviso,
  extraerTextoPdf,
  hostBloqueado,
  limpiarHtml,
  pareceAvisoDePrivacidad,
  validarFormaUrl,
} from "./extraer-url";

const avisoLargo = `${"Aviso de privacidad integral. ".repeat(20)} Tratamos datos personales y usted puede ejercer sus derechos ARCO de acceso, rectificación, cancelación y oposición. ${"Finalidad del tratamiento. ".repeat(20)}`;

describe("direcciones no permitidas", () => {
  it("bloquea loopback, redes privadas, enlace local y metadatos", () => {
    for (const direccion of ["127.0.0.1", "10.1.2.3", "192.168.1.20", "172.16.5.5", "169.254.169.254", "::1", "0.0.0.0"]) {
      assert.equal(direccionBloqueada(direccion), true, direccion);
    }
    assert.equal(direccionBloqueada("::ffff:127.0.0.1"), true);
    assert.equal(direccionBloqueada("8.8.8.8"), false);
    assert.equal(direccionBloqueada("1.1.1.1"), false);
  });

  it("rechaza localhost y protocolos distintos de http", () => {
    for (const entrada of ["http://localhost/aviso", "http://127.0.0.1/aviso", "http://[::1]/aviso", "file:///tmp/aviso.pdf"]) {
      assert.throws(() => validarFormaUrl(entrada), ErrorExtraccion);
    }
    assert.equal(hostBloqueado("metadata.google.internal"), true);
    assert.equal(validarFormaUrl("https://ejemplo.com/aviso-de-privacidad").hostname, "ejemplo.com");
  });

  it("rechaza un nombre público que resuelve a una IP privada", async () => {
    const url = validarFormaUrl("https://aviso.ejemplo.com/privacidad");
    await assert.rejects(
      () => afirmarUrlPublica(url, async () => ["10.0.0.8"]),
      (error: unknown) => error instanceof ErrorExtraccion && /no está permitida/.test(error.mensaje),
    );
    await afirmarUrlPublica(url, async () => ["1.1.1.1"]);
  });
});

describe("html del aviso", () => {
  it("limpia scripts y conserva el texto del aviso", () => {
    const html = `<html><head><style>.x{color:red}</style><script>secretoInterno()</script></head><body><svg><text>logo</text></svg><noscript>active javascript</noscript><p>${avisoLargo}</p></body></html>`;
    const texto = limpiarHtml(html);
    assert.equal(texto.includes("secretoInterno"), false);
    assert.equal(texto.includes("active javascript"), false);
    assert.equal(texto.includes("color:red"), false);
    assert.equal(pareceAvisoDePrivacidad(texto), true);
  });

  it("prioriza el aviso en español e integral frente a un enlace genérico", () => {
    const html = `<html><body>
      <a href="/en/privacy">Privacy</a>
      <a href="/privacidad">Privacidad</a>
      <a href="/aviso-de-privacidad-integral">Aviso de privacidad integral</a>
      <a href="mailto:privacidad@ejemplo.com">Correo</a>
    </body></html>`;
    assert.equal(
      descubrirEnlaceAviso(html, "https://ejemplo.com/"),
      "https://ejemplo.com/aviso-de-privacidad-integral",
    );
  });

  it("no trata una portada breve como aviso", () => {
    assert.equal(pareceAvisoDePrivacidad("Bienvenido. Consulte nuestro aviso de privacidad."), false);
  });
});

describe("pdf", () => {
  it("extrae el texto de un PDF mínimo", async () => {
    const texto = await extraerTextoPdf(pdfMinimo("Aviso de privacidad de prueba"));
    assert.match(texto, /Aviso de privacidad de prueba/);
  });
});

function pdfMinimo(frase: string): Uint8Array {
  const flujo = `BT /F1 12 Tf 72 720 Td (${frase}) Tj ET`;
  const objetos = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${flujo.length} >>\nstream\n${flujo}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let cuerpo = "%PDF-1.4\n";
  const offsets = [0];
  objetos.forEach((objeto, indice) => {
    offsets.push(cuerpo.length);
    cuerpo += `${indice + 1} 0 obj\n${objeto}\nendobj\n`;
  });
  const xref = cuerpo.length;
  cuerpo += `xref\n0 ${objetos.length + 1}\n`;
  cuerpo += "0000000000 65535 f \n";
  for (let indice = 1; indice < offsets.length; indice += 1) {
    cuerpo += `${String(offsets[indice]).padStart(10, "0")} 00000 n \n`;
  }
  cuerpo += `trailer\n<< /Size ${objetos.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new TextEncoder().encode(cuerpo);
}
