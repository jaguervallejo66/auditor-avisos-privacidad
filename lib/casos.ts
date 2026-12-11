import avisos from "../data/avisos-ejemplo.json";

export interface AvisoEjemplo {
  id: string;
  titulo: string;
  etiqueta_demo: string;
  descripcion: string;
  semaforo_esperado: "verde" | "amarillo" | "rojo";
  alerta_ley_2010_esperada: boolean;
  texto: string;
}

export const AVISOS_EJEMPLO = avisos as AvisoEjemplo[];

export function normalizarAviso(texto: string): string {
  return texto.replace(/\r\n/g, "\n").trim();
}

export function identificarCaso(texto: string): AvisoEjemplo | null {
  const normalizado = normalizarAviso(texto);
  return AVISOS_EJEMPLO.find((aviso) => normalizarAviso(aviso.texto) === normalizado) ?? null;
}
