import type { CriterioId, NarrativaCriterio } from "./types";

type Narrativa = Partial<Record<CriterioId, NarrativaCriterio>>;

const cafeteria: Narrativa = {
  art15_fr1_identidad_domicilio: {
    evidencia_aviso:
      "Cafetería El Grano Tapatío, S.A. de C.V., con domicilio en Calle Libertad 1840, Colonia Americana, Guadalajara, Jalisco, C.P. 44160",
    explicacion:
      "El responsable y su domicilio sí están. Ese elemento del artículo 15, fracción I, no es el problema de este aviso. El problema es que el resto sigue redactado con la ley de 2010.",
  },
  art15_fr2_datos_y_sensibles: {
    evidencia_aviso: "nombre, correo electrónico, teléfono y RFC",
    explicacion:
      "Enlista datos de identificación y contacto, pero no dice si alguno es sensible ni aclara que no trata datos de esa clase. La fracción II del artículo 15, en el texto de 2025, pide esa identificación. El aviso de 2010 no estaba armado así.",
    clausula_sugerida:
      "Datos personales sometidos a tratamiento: nombre, correo electrónico, teléfono y RFC, recabados al registrarse en el programa de lealtad o al solicitar factura. El responsable no recaba datos personales sensibles.",
  },
  art15_fr3_finalidades_consentimiento: {
    evidencia_aviso:
      "enviar promociones de temporada por correo o WhatsApp y realizar encuestas de satisfacción",
    explicacion:
      "Acumular puntos y emitir facturas no están en el mismo plano que enviar promociones o hacer encuestas. El aviso las pone en una sola frase y no dice cuáles requieren consentimiento. La fracción III pide distinguirlas.",
    clausula_sugerida:
      "Finalidades primarias, necesarias para la relación con el programa de lealtad y la facturación, que no requieren consentimiento adicional: identificarle, acumular puntos y emitir comprobantes fiscales. Finalidades secundarias, que sí requieren su consentimiento y que puede negar sin perder el servicio: envío de promociones de temporada y encuestas de satisfacción.",
  },
  art15_fr4_limitar_uso: {
    explicacion:
      "No hay listado de exclusión, correo para limitar el uso ni mención del REPEP. La fracción IV del artículo 15 no está. En un aviso simplificado esta fracción también es obligatoria.",
    clausula_sugerida:
      "Usted puede limitar el uso o divulgación de sus datos escribiendo a hola@elgranotapatio.mx con el asunto \"Limitación de uso\", o registrándose en el Registro Público para Evitar Publicidad (REPEP) de la PROFECO.",
  },
  art15_fr5_derechos_arco: {
    evidencia_aviso: "puede enviar un correo a hola@elgranotapatio.mx",
    explicacion:
      "El correo existe, pero no el procedimiento, el plazo máximo de 20 días hábiles ni la gratuidad. Además remite al INAI y al artículo 16 de la ley de 2010. La autoridad competente es la Secretaría Anticorrupción y Buen Gobierno.",
    clausula_sugerida:
      "Para ejercer de forma gratuita sus derechos ARCO, envíe una solicitud a hola@elgranotapatio.mx con su identificación y la descripción del derecho. Responderemos en un máximo de 20 días hábiles. Si considera vulnerado su derecho, puede acudir ante la Secretaría Anticorrupción y Buen Gobierno.",
  },
  art15_fr6_cambios_aviso: {
    evidencia_aviso: "Este aviso podrá ser modificado en cualquier momento por la empresa.",
    explicacion:
      "Anuncia que el aviso puede cambiar y no dice dónde ni cómo se enterará la persona titular. La fracción VI pide el procedimiento y el medio, no solo la facultad de modificarlo.",
    clausula_sugerida:
      "Los cambios a este aviso se comunicarán mediante publicación en el establecimiento y aviso al correo registrado en el programa de lealtad, con la fecha de actualización.",
  },
  art8_sensibles_escrito: {
    explicacion:
      "No se describen datos de salud, biométricos ni otros datos sensibles. El artículo 8 no se actualiza. No hay que inventar un incumplimiento de consentimiento escrito.",
  },
  art7_financieros_expreso: {
    explicacion:
      "El RFC para facturar se enlista como dato de identificación fiscal. El aviso no describe cuentas, CLABE ni otros datos financieros o patrimoniales que, conforme al artículo 7, exigirían consentimiento expreso.",
  },
  art7_revocacion: {
    explicacion:
      "No hay mecanismo para revocar el consentimiento. El último párrafo del artículo 7 obliga a establecerlo en el aviso.",
    clausula_sugerida:
      "Usted puede revocar su consentimiento en cualquier momento, sin efectos retroactivos, escribiendo a hola@elgranotapatio.mx. La revocación no afecta la facturación ya emitida ni los puntos acumulados conforme a la relación vigente.",
  },
  art35_clausula_transferencias: {
    explicacion:
      "No hay transferencias a terceros ni remisión a un encargado. El artículo 35 no se actualiza. No aplica: el supuesto no está en el texto. No es un cumplimiento ni una transferencia omitida.",
  },
  reg14_negativa_secundarias: {
    evidencia_aviso: "enviar promociones de temporada por correo o WhatsApp y realizar encuestas de satisfacción",
    explicacion:
      "Promociones y encuestas son finalidades distintas de las que dan origen a la relación, y no hay casilla ni otro medio para negarlas. Falta el mecanismo del artículo 14 del Reglamento.",
    clausula_sugerida:
      "Puede negar el uso de sus datos para promociones y encuestas, sin afectar la facturación ni el programa de lealtad, marcando esta casilla o escribiendo a hola@elgranotapatio.mx:\n\n[ ] No autorizo el uso de mis datos para finalidades secundarias.",
  },
  reg14_cookies: {
    explicacion:
      "El aviso no menciona cookies ni tecnologías de rastreo. El párrafo tercero del artículo 14 del Reglamento no se actualiza.",
  },
  art16_simplificado: {
    explicacion:
      "El texto no se presenta como aviso simplificado ni como aviso integral. Las omisiones de contenido se califican en el artículo 15. Si este mismo escrito se entrega como aviso corto en un medio electrónico, tendría que traer las fracciones I a IV y la liga al integral.",
  },
};

const dental: Narrativa = {
  art15_fr1_identidad_domicilio: {
    evidencia_aviso:
      "Consultorio Dental Sonrisa Clara, S.C., con domicilio en Av. Guadalupe 4120, Colonia Chapalita, C.P. 45040, Zapopan, Jalisco",
    explicacion: "Identidad y domicilio del responsable, con el artículo 15, fracción I, cubierto.",
  },
  art15_fr2_datos_y_sensibles: {
    evidencia_aviso:
      "datos personales sensibles relativos a su estado de salud bucodental, antecedentes médicos, alergias, medicamentos y radiografías dentales",
    explicacion:
      "Identifica los datos y señala cuáles son sensibles. La fracción II está cubierta. El defecto no es de identificación: es que el consentimiento para esos datos sensibles es tácito, y eso se califica en el artículo 8.",
  },
  art15_fr3_finalidades_consentimiento: {
    evidencia_aviso: "Finalidades secundarias (requieren consentimiento)",
    explicacion:
      "Separa las finalidades necesarias para la atención dental de las secundarias, y dice que estas últimas requieren consentimiento. Cumple la fracción III.",
  },
  art15_fr4_limitar_uso: {
    evidencia_aviso: "listado interno de exclusión",
    explicacion:
      "Ofrece un listado interno de exclusión por correo. Hay un medio para limitar el uso o la divulgación, como pide la fracción IV.",
  },
  art15_fr5_derechos_arco: {
    evidencia_aviso: "20 días hábiles de forma gratuita",
    explicacion:
      "Hay medio, identificación, plazo de 20 días hábiles y gratuidad. También señala a la Secretaría Anticorrupción y Buen Gobierno. El procedimiento ARCO está en orden.",
  },
  art15_fr6_cambios_aviso: {
    evidencia_aviso:
      "Las modificaciones a este aviso se publicarán en recepción y en https://sonrisaclara.mx/privacidad.",
    explicacion: "Dice el medio: recepción y el sitio web. La fracción VI está cubierta.",
  },
  art8_sensibles_escrito: {
    evidencia_aviso: "usted otorga su consentimiento tácito para el tratamiento de todos estos datos",
    explicacion:
      "Salud bucodental, antecedentes, alergias, medicamentos y radiografías son datos sensibles: el propio aviso los llama así y el artículo 2, fracción VI, los comprende. El artículo 8 exige consentimiento expreso y por escrito, con firma autógrafa, firma electrónica u otro mecanismo de autenticación. El consentimiento tácito que el aviso dice recabar al agendar la cita no cumple ese estándar.",
    clausula_sugerida:
      "Consentimiento expreso y por escrito para datos personales sensibles.\n\nManifiesto que he leído el aviso de privacidad de Consultorio Dental Sonrisa Clara, S.C. y otorgo mi consentimiento expreso y por escrito, en términos del artículo 8 de la LFPDPPP, para el tratamiento de mis datos personales sensibles: estado de salud bucodental, antecedentes médicos, alergias, medicamentos y radiografías dentales, con la finalidad de integrar el expediente clínico y prestar la atención odontológica.\n\nNombre: ____________________\nFirma autógrafa o electrónica: ____________________\nFecha: ____________________",
  },
  art7_financieros_expreso: {
    explicacion:
      "RFC y forma de pago, para facturar, no se describen como cuenta bancaria, CLABE u otro dato financiero o patrimonial. El párrafo del artículo 7 sobre consentimiento expreso para datos financieros no se actualiza.",
  },
  art7_revocacion: {
    evidencia_aviso: "revocar su consentimiento",
    explicacion:
      "La revocación está prevista, por el mismo medio que los derechos ARCO y sin costo. Cumple el último párrafo del artículo 7.",
  },
  art35_clausula_transferencias: {
    evidencia_aviso: "El consultorio no transfiere sus datos personales a terceros.",
    explicacion:
      "NubeDental México, S.A.P.I. de C.V. resguarda el expediente por cuenta e instrucciones del consultorio, sin fines propios. Es encargado del tratamiento. La comunicación al encargado es remisión, no transferencia: el artículo 2, fracción XX, excluye de la transferencia a la persona encargada, y el artículo 53 del Reglamento dice que la remisión no se informa al titular ni requiere su consentimiento. El artículo 35 no se actualiza. Un hallazgo de transferencia aquí sería un falso positivo.",
  },
  reg14_negativa_secundarias: {
    evidencia_aviso: "Puede manifestar su negativa marcando la casilla correspondiente",
    explicacion:
      "Las finalidades secundarias (recordatorios y promociones estéticas) tienen casilla de negativa y un correo. El artículo 14 del Reglamento está atendido.",
  },
  reg14_cookies: {
    explicacion: "No se mencionan cookies ni tecnologías de rastreo. El supuesto no se actualiza.",
  },
  art16_simplificado: {
    evidencia_aviso: "AVISO DE PRIVACIDAD INTEGRAL",
    explicacion:
      "Este es el aviso integral, no la modalidad simplificada del artículo 16, fracción II. No corresponde exigirle aquí la estructura del aviso corto.",
  },
};

const cumplida: Narrativa = {
  art15_fr1_identidad_domicilio: {
    evidencia_aviso:
      "Soluciones Logísticas de Occidente, S.A.P.I. de C.V. (en lo sucesivo, \"la Empresa\"), con domicilio en Av. Américas 1545, Piso 8, Colonia Providencia, C.P. 44630, Guadalajara, Jalisco, México",
    explicacion: "Razón social y domicilio completo. Fracción I cubierta.",
  },
  art15_fr2_datos_y_sensibles: {
    evidencia_aviso: "La Empresa no recaba datos personales sensibles de sus clientes.",
    explicacion:
      "Enlista identificación, contacto, RFC y datos financieros, y declara que no recaba datos sensibles. La fracción II no exige inventar un dato sensible que el responsable no trata.",
  },
  art15_fr3_finalidades_consentimiento: {
    evidencia_aviso: "Finalidades primarias necesarias para la relación jurídica",
    explicacion:
      "Separa finalidades primarias y secundarias, y dice que las segundas requieren consentimiento y pueden negarse sin afectar el servicio. Cumple la fracción III.",
  },
  art15_fr4_limitar_uso: {
    evidencia_aviso: "Puede limitar el uso o divulgación de sus datos",
    explicacion:
      "Cuenta con listado de exclusión y referencia al REPEP. La fracción IV está cubierta, con un medio propio y uno previsto en otra norma.",
  },
  art15_fr5_derechos_arco: {
    evidencia_aviso: "plazo máximo de veinte (20) días hábiles",
    explicacion:
      "Medio, identificación, gratuidad, plazo de 20 días hábiles para responder y 15 días para hacer efectivo el derecho. También identifica a la Secretaría Anticorrupción y Buen Gobierno. El procedimiento ARCO está completo.",
  },
  art15_fr6_cambios_aviso: {
    evidencia_aviso:
      "Cualquier cambio a este Aviso de Privacidad se dará a conocer mediante publicación en https://logisticaoccidente.mx/aviso-de-privacidad",
    explicacion:
      "Publicación en el sitio y correo a clientes activos, con fecha de actualización. La fracción VI está cubierta.",
  },
  art8_sensibles_escrito: {
    evidencia_aviso: "La Empresa no recaba datos personales sensibles de sus clientes.",
    explicacion:
      "No hay datos sensibles. El artículo 8 no se actualiza. Exigir firma para un dato que no se recaba sería un falso positivo.",
  },
  art7_financieros_expreso: {
    evidencia_aviso: "recabamos su consentimiento expreso mediante casilla de aceptación",
    explicacion:
      "Cuenta CLABE y datos de pago son financieros o patrimoniales. El aviso recaba consentimiento expreso con casilla, como pide el artículo 7, y no los esconde bajo un consentimiento tácito.",
  },
  art7_revocacion: {
    evidencia_aviso: "revocar el consentimiento otorgado",
    explicacion:
      "La revocación está en el mismo procedimiento gratuito que los derechos ARCO, ante la persona encargada de datos personales del responsable. No confundir ese cargo interno con un encargado del tratamiento.",
  },
  art35_clausula_transferencias: {
    evidencia_aviso: "Sí acepto la transferencia de mis datos a socios comerciales del sector empaque.",
    explicacion:
      "Hay dos planos y los dos están bien armados. Las transferencias del artículo 36 (autoridades o seguro de carga en interés del titular) no requieren consentimiento. La transferencia adicional a socios del sector empaque sí trae casillas para aceptarla o rechazarla. Esto no es remisión a un encargado: hay terceros y hay cláusula. El artículo 35 se cumple.",
  },
  reg14_negativa_secundarias: {
    evidencia_aviso: "No autorizo el uso de mis datos para finalidades secundarias",
    explicacion:
      "Boletines, descuentos y encuestas son secundarias, y hay casilla más un correo para negarlas en cualquier momento. El artículo 14 del Reglamento está cubierto.",
  },
  reg14_cookies: {
    evidencia_aviso: "Usted puede deshabilitarlas",
    explicacion:
      "Informa que las cookies recaban datos de forma automática y simultánea, dice qué datos y explica cómo deshabilitarlas. Cumple el párrafo tercero del artículo 14 del Reglamento.",
  },
  art16_simplificado: {
    evidencia_aviso: "AVISO DE PRIVACIDAD INTEGRAL",
    explicacion:
      "El documento es el aviso integral. La modalidad simplificada del artículo 16 es otro instrumento. No falta un elemento del integral por no llamarse aviso corto.",
  },
};

const POR_CASO: Record<string, Narrativa> = {
  caso_1_cafeteria_ley_2010: cafeteria,
  caso_2_consultorio_dental_sensibles_nube: dental,
  caso_3_empresa_cumplida_2025: cumplida,
};

export function narrativaPorCaso(casoId: string): Narrativa | null {
  return POR_CASO[casoId] ?? null;
}
