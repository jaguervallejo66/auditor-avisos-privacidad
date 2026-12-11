import { lookup } from "node:dns/promises";
import { BlockList, isIP } from "node:net";
import { parse, type HTMLElement } from "node-html-parser";

const LIMITE_BYTES = 5 * 1024 * 1024;
const TIEMPO_MS = 10_000;
const MAX_REDIRECCIONES = 5;
const AGENTE =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";

const redesBloqueadas = new BlockList();

function bloquearRed(red: string, prefijo: number, tipo: "ipv4" | "ipv6") {
  redesBloqueadas.addSubnet(red, prefijo, tipo);
}

bloquearRed("0.0.0.0", 8, "ipv4");
bloquearRed("10.0.0.0", 8, "ipv4");
bloquearRed("100.64.0.0", 10, "ipv4");
bloquearRed("127.0.0.0", 8, "ipv4");
bloquearRed("169.254.0.0", 16, "ipv4");
bloquearRed("172.16.0.0", 12, "ipv4");
bloquearRed("192.0.0.0", 24, "ipv4");
bloquearRed("192.0.2.0", 24, "ipv4");
bloquearRed("192.168.0.0", 16, "ipv4");
bloquearRed("198.18.0.0", 15, "ipv4");
bloquearRed("198.51.100.0", 24, "ipv4");
bloquearRed("203.0.113.0", 24, "ipv4");
bloquearRed("224.0.0.0", 4, "ipv4");
bloquearRed("240.0.0.0", 4, "ipv4");
bloquearRed("::", 128, "ipv6");
bloquearRed("::1", 128, "ipv6");
bloquearRed("fc00::", 7, "ipv6");
bloquearRed("fe80::", 10, "ipv6");
bloquearRed("fec0::", 10, "ipv6");
bloquearRed("ff00::", 8, "ipv6");
bloquearRed("2001:db8::", 32, "ipv6");

export class ErrorExtraccion extends Error {
  constructor(
    public readonly mensaje: string,
    public readonly estado = 422,
  ) {
    super(mensaje);
  }
}

export type OrigenExtraccion = "directo" | "descubierto";

export interface AvisoExtraido {
  texto: string;
  urlFinal: string;
  origen: OrigenExtraccion;
}

export type ResolvedorDns = (host: string) => Promise<string[]>;

export function direccionBloqueada(direccion: string): boolean {
  const limpia = direccion.trim().toLowerCase().split("%")[0] ?? "";
  const mapeada = limpia.startsWith("::ffff:") ? limpia.slice("::ffff:".length) : limpia;
  if (isIP(mapeada) === 4) return redesBloqueadas.check(mapeada, "ipv4");
  if (isIP(limpia) === 6) return redesBloqueadas.check(limpia, "ipv6");
  return true;
}

function hostnameSinCorchetes(hostname: string): string {
  const host = hostname.trim().toLowerCase().replace(/\.$/, "");
  if (host.startsWith("[") && host.endsWith("]")) return host.slice(1, -1);
  return host;
}

export function hostBloqueado(hostname: string): boolean {
  const host = hostnameSinCorchetes(hostname);
  if (!host) return true;
  if (host === "localhost" || host.endsWith(".localhost") || host.endsWith(".localdomain")) return true;
  if (host.endsWith(".local") || host.endsWith(".internal")) return true;
  if (host === "metadata.google.internal" || host === "metadata.google.com" || host === "metadata") return true;
  return false;
}

export function validarFormaUrl(entrada: string): URL {
  let url: URL;
  try {
    url = new URL(entrada.trim());
  } catch {
    throw new ErrorExtraccion("Escriba una URL pública que empiece por http:// o https://.", 400);
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new ErrorExtraccion("Escriba una URL pública que empiece por http:// o https://.", 400);
  }
  if (url.username || url.password) {
    throw new ErrorExtraccion("La URL no debe incluir usuario ni contraseña.", 400);
  }
  const host = hostnameSinCorchetes(url.hostname);
  if (hostBloqueado(host) || (isIP(host) !== 0 && direccionBloqueada(host))) {
    throw new ErrorExtraccion("Esa dirección no está permitida. Use una página pública en internet.", 400);
  }
  return url;
}

async function resolverDns(host: string): Promise<string[]> {
  const registros = await lookup(host, { all: true, verbatim: true });
  return registros.map((registro) => registro.address);
}

export async function afirmarUrlPublica(url: URL, resolver: ResolvedorDns = resolverDns): Promise<void> {
  validarFormaUrl(url.toString());
  const host = hostnameSinCorchetes(url.hostname);
  if (isIP(host) !== 0) return;
  let direcciones: string[] = [];
  try {
    direcciones = await resolver(url.hostname);
  } catch {
    throw new ErrorExtraccion("No se pudo resolver esa dirección. Verifique la URL o pegue el texto manualmente.", 422);
  }
  if (direcciones.length === 0 || direcciones.some((direccion) => direccionBloqueada(direccion))) {
    throw new ErrorExtraccion("Esa dirección no está permitida. Use una página pública en internet.", 400);
  }
}

export function normalizarEspacios(texto: string): string {
  return texto.replace(/\u00a0/g, " ").replace(/\s+/g, " ").trim();
}

const RUIDO_HTML = "title, script, style, noscript, svg, iframe, nav, header, footer, aside";
const MINIMO_CONTENEDOR = 400;

export function limpiarHtml(html: string): string {
  const preliminar = html.replace(/<!doctype\b[^>]*>/gi, "").replace(/<!--[\s\S]*?-->/g, "");
  const documento = parse(preliminar, { blockTextElements: { script: false, style: false, noscript: false } });
  documento.querySelectorAll(RUIDO_HTML).forEach((nodo) => nodo.remove());
  const contenedor = contenedorSustancial(documento);
  return textoLegibleDesdeHtml(contenedor ? contenedor.innerHTML : documento.innerHTML);
}

function contenedorSustancial(documento: HTMLElement): HTMLElement | null {
  const main = masLargo(documento.querySelectorAll("main"));
  if (main) return main;
  return masLargo(documento.querySelectorAll("article"));
}

function masLargo(nodos: HTMLElement[]): HTMLElement | null {
  let elegido: HTMLElement | null = null;
  let largo = 0;
  for (const nodo of nodos) {
    const medida = nodo.text.replace(/\s+/g, " ").trim().length;
    if (medida >= MINIMO_CONTENEDOR && medida > largo) {
      elegido = nodo;
      largo = medida;
    }
  }
  return elegido;
}

function textoLegibleDesdeHtml(fragmento: string): string {
  const conSeparadores = fragmento
    .replace(/<!doctype\b[^>]*>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/&nbsp;|&#160;|&#x0*a0;/gi, " ")
    .replace(/<br\b[^>]*>\s*/gi, "\n")
    .replace(/<hr\b[^>]*>\s*/gi, "\n")
    .replace(/<\/(?:p|div|li|tr|h[1-6]|section|article|blockquote)>\s*/gi, "\n")
    .replace(/<t[dh]\b[^>]*>\s*<\/t[dh]>[ \t]*/gi, " ")
    .replace(/<\/t[dh]>[ \t]*/gi, " | ");
  const sinEtiquetas = conSeparadores.replace(/<[^>]*>/g, "");
  return normalizarLineasHtml(decodificarEntidades(sinEtiquetas));
}

function decodificarEntidades(texto: string): string {
  if (!texto.includes("&")) return texto;
  return texto.replace(/&(#x?[0-9a-f]+|[a-z][a-z0-9]+);/gi, (entidad) => {
    const nodo = parse(`<span>${entidad}</span>`);
    const decodificado = nodo.querySelector("span")?.text;
    return decodificado && decodificado !== entidad ? decodificado : entidad;
  });
}

function normalizarLineasHtml(texto: string): string {
  const lineas = texto.split("\n").map((linea) => limpiarPipes(linea.replace(/\u00a0/g, " ")));
  return lineas.join("\n").replace(/\n{3,}/g, "\n\n").trim();
}

function limpiarPipes(linea: string): string {
  let actual = linea.replace(/[ \t]+/g, " ").trim();
  let previo = "";
  while (actual !== previo) {
    previo = actual;
    actual = actual.replace(/\|\s*\|/g, "|");
  }
  return actual
    .replace(/^\|+\s*/, "")
    .replace(/\s*\|+$/, "")
    .replace(/\s*\|\s*/g, " | ")
    .replace(/[ \t]{2,}/g, " ")
    .trim();
}

export function pareceAvisoDePrivacidad(texto: string): boolean {
  const normalizado = texto.toLowerCase();
  const mencionaAviso = normalizado.includes("aviso de privacidad");
  const mencionaDatos = normalizado.includes("datos personales");
  const mencionaArco = /\barco\b/.test(normalizado) || normalizado.includes("acceso, rectificación");
  return texto.length >= 800 && ((mencionaAviso && (mencionaDatos || mencionaArco)) || (mencionaDatos && mencionaArco));
}

function puntajeEnlace(href: string, texto: string): number {
  const ruta = href.toLowerCase();
  const etiqueta = texto.toLowerCase();
  const combo = `${ruta} ${etiqueta}`;
  let puntaje = 0;
  if (combo.includes("aviso de privacidad integral") || combo.includes("aviso-de-privacidad-integral")) puntaje += 100;
  if (combo.includes("aviso de privacidad") || combo.includes("aviso-de-privacidad") || combo.includes("avisodeprivacidad")) {
    puntaje += 80;
  }
  if (combo.includes("privacidad")) puntaje += 40;
  if (combo.includes("datos-personales") || combo.includes("datos personales")) puntaje += 30;
  if (combo.includes("proteccion-de-datos") || combo.includes("protección-de-datos") || combo.includes("proteccion de datos")) {
    puntaje += 25;
  }
  if (combo.includes("privacy")) puntaje += 10;
  if (combo.includes("english") || combo.includes("/en/") || combo.includes("inglés") || combo.includes("ingles")) puntaje -= 30;
  return puntaje;
}

export function descubrirEnlaceAviso(html: string, base: string): string | null {
  const documento = parse(html);
  let mejor: { url: string; puntaje: number } | null = null;
  for (const enlace of documento.querySelectorAll("a")) {
    const crudo = enlace.getAttribute("href")?.trim();
    if (!crudo || /^(javascript:|mailto:|tel:|#)/i.test(crudo)) continue;
    let destino: URL;
    try {
      destino = new URL(crudo, base);
    } catch {
      continue;
    }
    if (destino.protocol !== "http:" && destino.protocol !== "https:") continue;
    const puntaje = puntajeEnlace(`${destino.pathname}${destino.search}`, textoDeEnlace(enlace));
    if (puntaje <= 0) continue;
    if (!mejor || puntaje > mejor.puntaje) mejor = { url: destino.toString(), puntaje };
  }
  return mejor?.url ?? null;
}

function textoDeEnlace(enlace: HTMLElement): string {
  return normalizarEspacios(enlace.text);
}

function esPdf(tipo: string, url: string, datos: Uint8Array): boolean {
  if (tipo.toLowerCase().includes("application/pdf")) return true;
  try {
    if (new URL(url).pathname.toLowerCase().endsWith(".pdf")) return true;
  } catch {
    /* la URL ya fue validada antes de llegar aquí */
  }
  const firma = new TextDecoder().decode(datos.subarray(0, 5));
  return firma.startsWith("%PDF");
}

function pareceBloqueo(estado: number, cuerpo: string): boolean {
  if (estado === 401 || estado === 403 || estado === 429 || estado === 503) return true;
  const muestra = cuerpo.slice(0, 2000).toLowerCase();
  return muestra.includes("cloudflare") || muestra.includes("cf-ray") || muestra.includes("just a moment");
}

async function leerConLimite(respuesta: Response): Promise<Uint8Array> {
  const anunciado = Number(respuesta.headers.get("content-length") ?? "0");
  if (Number.isFinite(anunciado) && anunciado > LIMITE_BYTES) {
    throw new ErrorExtraccion("El archivo supera 5 MB. Puede pegar el texto del aviso manualmente.", 413);
  }
  if (!respuesta.body) {
    const datos = new Uint8Array(await respuesta.arrayBuffer());
    if (datos.byteLength > LIMITE_BYTES) {
      throw new ErrorExtraccion("El archivo supera 5 MB. Puede pegar el texto del aviso manualmente.", 413);
    }
    return datos;
  }
  const lector = respuesta.body.getReader();
  const partes: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await lector.read();
    if (done) break;
    if (!value) continue;
    total += value.byteLength;
    if (total > LIMITE_BYTES) {
      await lector.cancel();
      throw new ErrorExtraccion("El archivo supera 5 MB. Puede pegar el texto del aviso manualmente.", 413);
    }
    partes.push(value);
  }
  const salida = new Uint8Array(total);
  let desplazamiento = 0;
  for (const parte of partes) {
    salida.set(parte, desplazamiento);
    desplazamiento += parte.byteLength;
  }
  return salida;
}

async function descargar(
  urlInicial: string,
  resolver: ResolvedorDns,
): Promise<{ datos: Uint8Array; tipo: string; urlFinal: string }> {
  let actual = validarFormaUrl(urlInicial);
  for (let salto = 0; salto <= MAX_REDIRECCIONES; salto += 1) {
    await afirmarUrlPublica(actual, resolver);
    let respuesta: Response;
    try {
      respuesta = await fetch(actual, {
        redirect: "manual",
        signal: AbortSignal.timeout(TIEMPO_MS),
        headers: {
          "User-Agent": AGENTE,
          Accept: "text/html,application/pdf,application/xhtml+xml;q=0.9,*/*;q=0.8",
          "Accept-Language": "es-MX,es;q=0.9",
        },
      });
    } catch (error) {
      const nombre = error instanceof Error ? error.name : "";
      if (nombre === "TimeoutError" || nombre === "AbortError") {
        throw new ErrorExtraccion("La página tardó demasiado en responder. Puede pegar el texto del aviso manualmente.", 504);
      }
      throw new ErrorExtraccion("No se pudo conectar con esa página. Puede pegar el texto del aviso manualmente.", 502);
    }
    if (respuesta.status >= 300 && respuesta.status < 400) {
      const ubicacion = respuesta.headers.get("location");
      if (!ubicacion) {
        throw new ErrorExtraccion("La página redirigió sin indicar un destino. Puede pegar el texto del aviso manualmente.", 502);
      }
      if (salto === MAX_REDIRECCIONES) {
        throw new ErrorExtraccion("La página redirigió demasiadas veces. Puede pegar el texto del aviso manualmente.", 502);
      }
      actual = validarFormaUrl(new URL(ubicacion, actual).toString());
      continue;
    }
    const datos = await leerConLimite(respuesta);
    const textoError = new TextDecoder().decode(datos.subarray(0, 2500));
    if (pareceBloqueo(respuesta.status, textoError)) {
      throw new ErrorExtraccion("El sitio bloqueó la solicitud automática. Puede pegar el texto del aviso manualmente.", 403);
    }
    if (!respuesta.ok) {
      throw new ErrorExtraccion("La página no pudo consultarse. Puede pegar el texto del aviso manualmente.", respuesta.status);
    }
    return {
      datos,
      tipo: respuesta.headers.get("content-type") ?? "",
      urlFinal: actual.toString(),
    };
  }
  throw new ErrorExtraccion("La página redirigió demasiadas veces. Puede pegar el texto del aviso manualmente.", 502);
}

export async function extraerTextoPdf(datos: Uint8Array): Promise<string> {
  const { extractText } = await import("unpdf");
  const resultado = await extractText(datos, { mergePages: true });
  const texto = Array.isArray(resultado.text) ? resultado.text.join("\n") : resultado.text;
  return normalizarEspacios(texto);
}

function textoDesdeContenido(datos: Uint8Array, tipo: string, url: string): Promise<string> | string {
  if (esPdf(tipo, url, datos)) return extraerTextoPdf(datos);
  const html = new TextDecoder().decode(datos);
  if (tipo.toLowerCase().includes("html") || /<html|<body|<a\s/i.test(html)) return limpiarHtml(html);
  return normalizarEspacios(html);
}

export async function extraerAvisoDesdeUrl(
  entrada: string,
  resolver: ResolvedorDns = resolverDns,
): Promise<AvisoExtraido> {
  const primera = await descargar(entrada, resolver);
  const htmlPrimero = new TextDecoder().decode(primera.datos);
  if (!esPdf(primera.tipo, primera.urlFinal, primera.datos)) {
    const textoDirecto = await textoDesdeContenido(primera.datos, primera.tipo, primera.urlFinal);
    if (pareceAvisoDePrivacidad(textoDirecto)) {
      return { texto: textoDirecto, urlFinal: primera.urlFinal, origen: "directo" };
    }
    const enlace = descubrirEnlaceAviso(htmlPrimero, primera.urlFinal);
    if (!enlace) {
      if (textoDirecto.length < 400) {
        throw new ErrorExtraccion(
          "La página no devolvió texto suficiente. Es posible que el aviso se cargue con JavaScript. Puede pegar el texto manualmente.",
          422,
        );
      }
      throw new ErrorExtraccion(
        "No encontré en esa página un enlace identificable al aviso de privacidad. Puede pegar el texto manualmente.",
        422,
      );
    }
    const segunda = await descargar(enlace, resolver);
    const texto = await textoDesdeContenido(segunda.datos, segunda.tipo, segunda.urlFinal);
    if (texto.length < 200) {
      throw new ErrorExtraccion(
        "El enlace del aviso no devolvió texto suficiente. Si la página depende de JavaScript, pegue el texto manualmente.",
        422,
      );
    }
    return { texto, urlFinal: segunda.urlFinal, origen: "descubierto" };
  }

  const textoPdf = await extraerTextoPdf(primera.datos);
  if (textoPdf.length < 80) {
    throw new ErrorExtraccion(
      "No pude leer texto en ese PDF. Si es un documento escaneado, copie el texto y péguelo manualmente.",
      422,
    );
  }
  return { texto: textoPdf, urlFinal: primera.urlFinal, origen: "directo" };
}
