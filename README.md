# Auditor de Avisos de Privacidad (LFPDPPP 2025)

Revisión de avisos de privacidad para el Legal AI Hackathon by Lawgic. Una sola página, en español (es-MX), sin cuentas ni base de datos.

Herramienta de apoyo para revisión por un abogado; no sustituye la asesoría jurídica.

## Qué hace

Compara un aviso con la LFPDPPP publicada en el DOF el 20 de marzo de 2025 (reforma del 14 de noviembre de 2025) y con los artículos 14 y 53 del Reglamento de 2011.

- El modelo, si hay clave, solo propone explicación, cita y cláusula.
- El código fija el estado de cada criterio (`cumple`, `incompleto`, `ausente`, `no_aplica`), la alerta de la ley de 2010, la distinción entre remisión y transferencia, el texto literal de los artículos y la multa.
- Los artículos salen de `data/articulos-lfpdppp-2025.json`. El modelo no los redacta.

## Arranque

```bash
npm install
cp .env.example .env.local
npm run dev
```

Abra `http://localhost:3000`. Sin clave de API la demo corre igual: `MOCK_MODE=true` o la ausencia de claves activan el modo determinista.

```bash
npm test
npm run build
```

## Demo para el jurado

1. **Cafetería (Ley 2010).** Cita la ley abrogada y al INAI. Semáforo rojo y banda «Señales de la ley anterior (2010)». La multa es el escalón de omisión: 100 a 160,000 UMA (Art. 58 fr. V / Art. 59 fr. II). No hay datos sensibles, así que no se duplica.
2. **Consultorio Dental.** Trata datos de salud con consentimiento tácito. Eso marca `art8_sensibles_escrito` como incompleto. NubeDental actúa como encargado: `art35_clausula_transferencias` queda en `no_aplica` por la regla «Remisión vs. transferencia» (Reglamento, art. 53). No es un falso positivo de transferencia. La multa es el escalón grave, Art. 58 fr. XIII / Art. 59 fr. III, y por datos sensibles el tope sube hasta 640,000 UMA (fr. IV). El doble de una mera omisión sería 320,000, no 640,000.
3. **Empresa Cumplida.** Aviso integral de 2025. Semáforo verde, cero criterios en ausente o incompleto, sin multa. La persona encargada de datos personales del responsable no se confunde con un encargado del tratamiento. Las transferencias a socios sí traen cláusula de aceptación.

En cada hallazgo se puede abrir el artículo literal y copiar la cláusula sugerida. «Copiar dictamen en Markdown» arma el memo.

## Importar desde una URL

El campo opcional acepta una página o un PDF públicos (`http` o `https`). Si la dirección es la portada del sitio, se busca un enlace al aviso de privacidad —de preferencia en español o integral— y se sigue un solo salto. El texto recuperado queda en el recuadro para que usted lo revise antes de pulsar «Auditar aviso». Los tres avisos de demostración y el pegado manual no cambian.

La consulta dura unos 10 segundos como máximo y no baja archivos de más de 5 MB. No se consultan direcciones locales, de loopback ni de redes privadas, tampoco después de una redirección. Si el sitio bloquea solicitudes automáticas, el aviso solo aparece tras ejecutar JavaScript o el PDF es un escaneo sin texto, la herramienta lo dice y usted puede pegar el aviso a mano.

## Los dos escalones de la multa

La UMA diaria de 2026 es $117.31 MXN (INEGI, DOF 9 de enero de 2026), en `UMA_MXN_VALUE`.

| Escalón | Supuesto | Rango | Con datos sensibles (Art. 59 fr. IV) |
| --- | --- | --- | --- |
| Art. 59 fr. II | Omisión de elementos del aviso (Art. 58 fr. V) | 100 a 160,000 UMA | tope 320,000 UMA |
| Art. 59 fr. III | Consentimiento o transferencia ilícitos (Art. 58 fr. XII o XIII), u obstáculo a los derechos ARCO (fr. XVII) | 200 a 320,000 UMA | tope 640,000 UMA |

Si se actualizan los dos, se muestra el escalón grave, que es el más alto, y no se suman los rangos. El mínimo no se duplica: «hasta por dos veces» es el tope. No se suma la multa adicional por reincidencia, porque un aviso no demuestra reiteración. La autoridad que sanciona es la Secretaría Anticorrupción y Buen Gobierno (Art. 2, fr. XV).

## Claves de criterio

Las claves operativas son las de `por_criterio` en el JSON de artículos. El checklist `R01`–`R09` queda como mapa de referencia en `data/checklist_auditoria_lfpdppp_2025.json`.

| Clave | Tema | Checklist |
| --- | --- | --- |
| `art15_fr1_identidad_domicilio` | Identidad y domicilio | R01 |
| `art15_fr2_datos_y_sensibles` | Datos y sensibles | R02 |
| `art15_fr3_finalidades_consentimiento` | Finalidades | R03 |
| `art15_fr4_limitar_uso` | Limitar uso o divulgación | R04 |
| `art15_fr5_derechos_arco` | Derechos ARCO | R05 |
| `art15_fr6_cambios_aviso` | Cambios al aviso | R06 |
| `art35_clausula_transferencias` | Transferencias, no remisión | R07 |
| `art8_sensibles_escrito`, `art7_financieros_expreso`, `art7_revocacion` | Consentimiento | R08 |
| Alerta de ley 2010 (no es un criterio) | Actualización 2025 | R09 |
| `reg14_negativa_secundarias`, `reg14_cookies`, `art16_simplificado` | Reglamento y modalidad | — |

## Variables

Vea `.env.example`. No hay secretos en el repositorio. Las claves solo viven en `.env.local`.

`LLM_PROVIDER=openai` usa `OPENAI_API_KEY`. `anthropic` usa `ANTHROPIC_API_KEY` y, por defecto, `claude-haiku-4-5` (`ANTHROPIC_MODEL` lo sustituye). La llamada a Anthropic corta a los 50 segundos y no reintenta; si el modelo no responde, la auditoría cae al modo determinista.
