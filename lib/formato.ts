export function formatoUma(valor: number): string {
  return new Intl.NumberFormat("es-MX", { maximumFractionDigits: 0 }).format(valor);
}

export function formatoMxn(valor: number): string {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(valor);
}

export function etiquetaEstado(estado: "cumple" | "incompleto" | "ausente" | "no_aplica"): string {
  switch (estado) {
    case "cumple":
      return "Cumple";
    case "incompleto":
      return "Incompleto";
    case "ausente":
      return "Ausente";
    case "no_aplica":
      return "No aplica";
  }
}

export function etiquetaSemaforo(semaforo: "verde" | "amarillo" | "rojo"): string {
  switch (semaforo) {
    case "verde":
      return "Verde";
    case "amarillo":
      return "Amarillo";
    case "rojo":
      return "Rojo";
  }
}
