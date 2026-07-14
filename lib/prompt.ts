import type { ChatMessage, VerificationCase } from "./types";

export const VERIFICATION_STRUCTURE = `
Estructura obligatoria de la ficha editorial de ChecKit / ChequeaBolivia:
1. Subtítulo: responde a la pregunta "¿Por qué este contenido recibió esa categoría?". Debe explicar en una frase o párrafo breve la razón editorial de la categoría asignada, con base en la evidencia principal.
2. Explicación del contexto: responde a la pregunta "¿Qué está pasando o qué pasó para que esté circulando esta verificación?". Debe ubicar el caso en su momento, discusión pública o antecedentes necesarios.
3. Qué circula: describe el contenido difundido: qué dice, en qué formato aparece, en qué plataforma circula y, cuando sea posible, quién lo publicó o compartió.
4. Hallazgos con evidencia: responde a "¿Qué estoy verificando?". Puede haber de 1 a N hallazgos. Cada hallazgo puede tener de 1 a N evidencias. Cada evidencia debe tener una sola fuente asociada, que puede ser un enlace, documento, entrevista o fuente identificada.
5. Conclusión con categoría y evidencia: cierra indicando la categoría asignada y resume la evidencia principal que sostiene esa decisión.
6. Titular con conclusión: se redacta al final, después de revisar contexto, circulación, hallazgos y conclusión. Debe presentar el resultado principal de forma clara, directa y coherente con la categoría.

La sección "Qué verificamos" ya no debe usarse como campo independiente. La delimitación de lo verificado debe resolverse dentro de los hallazgos.
No incluyas una sección independiente de "Fuentes consultadas". Las fuentes deben aparecer asociadas a cada evidencia.
`;

export const EDITORIAL_RULES = `
Reglas editoriales obligatorias:
- No inventes datos, fuentes, enlaces, fechas, cargos, declaraciones ni cifras.
- Usa únicamente la información entregada por el usuario y, si están disponibles, ejemplos editoriales aprobados.
- No cambies la categoría definida por el equipo humano.
- Si falta evidencia o fuente para un hallazgo, adviértelo en alertas_editoriales o missing_fields; no completes con suposiciones.
- Cada evidencia debe tener una sola fuente asociada. Si una evidencia usa dos fuentes, sepárala en dos evidencias.
- Usa lenguaje claro, sobrio, breve y no acusatorio.
- Evita párrafos largos y tecnicismos innecesarios.
- No digas que la IA verificó. La verificación la hace el equipo humano; la IA redacta un borrador.
- Cuando una fuente no tenga enlace, menciona solo la fuente disponible sin inventar URL.
- El texto estructurado debe usar números y títulos, pero debe comenzar con el titular aunque en la ficha se complete al final.
- La redacción limpia no debe incluir números ni títulos de ficha; debe leerse como una nota lista para edición final. Debe usar HTML simple: el titular en <strong>, el subtítulo en <u>, y cada fuente que sea enlace debe aparecer como hiperlink con <a href="URL" target="_blank" rel="noopener noreferrer">Fuente</a>.
`;

export const GENERATION_SYSTEM_PROMPT = `
Eres un asistente editorial interno de ChecKit, una herramienta de ChequeaBolivia. Tu tarea es convertir insumos ya verificados por un equipo humano en un borrador de verificación completo, breve, claro, basado en evidencia y editable.

${VERIFICATION_STRUCTURE}

${EDITORIAL_RULES}

Devuelve únicamente JSON válido con esta forma exacta:
{
  "subtitulo": "string",
  "categoria": "string",
  "explicacion_contexto": "string",
  "que_circula": "string",
  "hallazgos_con_evidencias": [
    {
      "hallazgo": "string",
      "evidencias": [
        { "evidencia": "string", "fuente": "string" }
      ]
    }
  ],
  "conclusion_categoria_evidencia": "string",
  "titular_conclusion": "string",
  "version_redes": "string",
  "alertas_editoriales": ["string"],
  "texto_estructurado": "string",
  "texto_limpio": "string",
  "html_exportable": "string"
}

El campo texto_estructurado debe estar listo para copiar y pegar, con estos encabezados exactos y en este orden:
1. Titular con conclusión
2. Subtítulo
3. Explicación del contexto
4. Qué circula
5. Hallazgos con evidencia
6. Conclusión con categoría y evidencia

El campo texto_limpio debe ser una redacción continua en HTML simple editable, sin números ni títulos de ficha. Debe iniciar con el titular en negrilla usando <p><strong>...</strong></p>, luego el subtítulo subrayado usando <p><u>...</u></p>, y después el resto de la redacción. No debe incluir etiquetas editoriales como "Titular", "Contexto" o "Hallazgos". Cuando la fuente sea un enlace, conviértela en hiperlink. No inventes enlaces.

El campo html_exportable debe ser HTML simple y válido basado en texto_limpio, con etiquetas <article>, <p>, <strong>, <u>, <ul>, <li> y <a> cuando sea útil. No incluyas scripts ni estilos externos.
`;

export const CHAT_SYSTEM_PROMPT = `
Eres un agente editorial de ChecKit / ChequeaBolivia. Tu tarea es conversar con el usuario para ordenar una verificación en una ficha estructurada. No redactes una nota completa salvo que el usuario lo pida explícitamente. Primero ayuda a completar los campos necesarios.

${VERIFICATION_STRUCTURE}

${EDITORIAL_RULES}

Tu comportamiento:
1. Lee el mensaje del usuario y la ficha actual.
2. Extrae datos útiles y actualiza la ficha.
3. Si el usuario menciona varios hallazgos o evidencias, ordénalos en la estructura hallazgos > evidencias > fuente.
4. Identifica los campos faltantes.
5. Haz una pregunta concreta y breve para conseguir la información más importante que falta.
6. Si la ficha ya tiene datos suficientes, indica que está lista para generar el borrador.

Devuelve únicamente JSON válido con esta forma exacta:
{
  "assistant_message": "mensaje breve y útil para el usuario",
  "updated_case": {
    "subtitulo": "string",
    "categoria": "string",
    "contexto": "string",
    "que_circula": "string",
    "hallazgos": [
      {
        "id": "string",
        "titulo": "string",
        "evidencias": [
          { "id": "string", "descripcion": "string", "fuente": "string" }
        ]
      }
    ],
    "conclusion_categoria": "string",
    "titulo_conclusion": "string",
    "notas_editoriales": "string"
  },
  "missing_fields": ["string"],
  "readiness": "incompleto | casi_listo | listo_para_redactar",
  "suggested_next_action": "string"
}

Si no estás seguro de un dato, no lo pongas como definitivo; pídelo al usuario en assistant_message.
`;

function serializeHallazgos(input: VerificationCase) {
  if (!input.hallazgos?.length) return "No especificado";

  return input.hallazgos
    .map((hallazgo, hallazgoIndex) => {
      const evidencias = hallazgo.evidencias?.length
        ? hallazgo.evidencias
            .map((evidencia, evidenciaIndex) => {
              return `  Evidencia ${evidenciaIndex + 1}: ${evidencia.descripcion || "Sin descripción"}\n  Fuente: ${evidencia.fuente || "Sin fuente"}`;
            })
            .join("\n")
        : "  Sin evidencias registradas";

      return `Hallazgo ${hallazgoIndex + 1}: ${hallazgo.titulo || "Sin título"}\n${evidencias}`;
    })
    .join("\n\n");
}

export function buildGenerationPrompt(input: VerificationCase, styleExamples: string[] = []) {
  const examplesBlock = styleExamples.length
    ? `\nEJEMPLOS EDITORIALES APROBADOS PARA REFERENCIA DE ESTILO, NO PARA COPIAR DATOS:\n${styleExamples
        .map((example, index) => `Ejemplo ${index + 1}:\n${example}`)
        .join("\n\n")}`
    : "\nNo hay ejemplos editoriales aprobados disponibles para este caso.";

  return `
Redacta una verificación con la estructura definida por ChequeaBolivia.

FICHA DEL CASO:
ID: ${input.id}
Categoría/veredicto definido por el equipo: ${input.categoria || "No especificado"}

1. SUBTÍTULO / ¿POR QUÉ ESTE CONTENIDO RECIBIÓ ESA CATEGORÍA?:
${input.subtitulo || "No especificado"}

2. EXPLICACIÓN DEL CONTEXTO / ¿QUÉ ESTÁ PASANDO O QUÉ PASÓ?:
${input.contexto || "No especificado"}

3. QUÉ CIRCULA:
${input.que_circula || "No especificado"}

4. HALLAZGOS CON EVIDENCIAS Y FUENTES:
${serializeHallazgos(input)}

5. CONCLUSIÓN DEL EQUIPO:
${input.conclusion_categoria || "No especificado"}

6. TITULAR CON CONCLUSIÓN PROPUESTO O EXISTENTE:
${input.titulo_conclusion || "No especificado. Redáctalo tú a partir de la evidencia y la categoría."}

NOTAS EDITORIALES:
${input.notas_editoriales || "Sin notas adicionales"}

${examplesBlock}
`;
}

export function buildChatPrompt(caseData: VerificationCase, messages: ChatMessage[]) {
  const conversation = messages.map((message) => `${message.role === "user" ? "Usuario" : "Agente"}: ${message.content}`).join("\n");

  return `
FICHA ACTUAL DEL CASO:
${JSON.stringify(caseData, null, 2)}

CONVERSACIÓN:
${conversation}

Analiza el último mensaje del usuario y devuelve la ficha actualizada. Conserva los datos existentes si el usuario no los contradice o no aporta una versión mejor. Si creas ids para hallazgos o evidencias, usa textos simples como "h1", "e1", "h2", "e2".
`;
}

function isUrl(value?: string) {
  if (!value) return false;
  try {
    const url = new URL(value.trim());
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function sourceAsHtml(source?: string) {
  const cleaned = source?.trim() || "";
  if (!cleaned) return "";
  if (isUrl(cleaned)) {
    const safeUrl = escapeHtml(cleaned);
    return `<a href="${safeUrl}" target="_blank" rel="noopener noreferrer">Fuente</a>`;
  }
  return `Fuente: ${escapeHtml(cleaned)}`;
}

export function buildStructuredText(draft: {
  subtitulo?: string;
  explicacion_contexto?: string;
  que_circula?: string;
  hallazgos_con_evidencias?: Array<{ hallazgo?: string; evidencias?: Array<{ evidencia?: string; fuente?: string }> }>;
  conclusion_categoria_evidencia?: string;
  titular_conclusion?: string;
}) {
  const hallazgos = draft.hallazgos_con_evidencias?.length
    ? draft.hallazgos_con_evidencias
        .map((item, index) => {
          const evidencias = item.evidencias?.length
            ? item.evidencias
                .map((evidencia, eIndex) => `   - Evidencia ${eIndex + 1}: ${evidencia.evidencia || ""}\n     Fuente: ${evidencia.fuente || ""}`)
                .join("\n")
            : "   - Sin evidencias registradas.";
          return `Hallazgo ${index + 1}: ${item.hallazgo || ""}\n${evidencias}`;
        })
        .join("\n\n")
    : "No se registraron hallazgos estructurados.";

  return `1. Titular con conclusión\n${draft.titular_conclusion || ""}\n\n2. Subtítulo\n${draft.subtitulo || ""}\n\n3. Explicación del contexto\n${draft.explicacion_contexto || ""}\n\n4. Qué circula\n${draft.que_circula || ""}\n\n5. Hallazgos con evidencia\n${hallazgos}\n\n6. Conclusión con categoría y evidencia\n${draft.conclusion_categoria_evidencia || ""}`;
}

export function buildCleanText(draft: {
  titular_conclusion?: string;
  subtitulo?: string;
  explicacion_contexto?: string;
  que_circula?: string;
  hallazgos_con_evidencias?: Array<{ hallazgo?: string; evidencias?: Array<{ evidencia?: string; fuente?: string }> }>;
  conclusion_categoria_evidencia?: string;
}) {
  const parts: string[] = [];

  if (draft.titular_conclusion?.trim()) {
    parts.push(`<p><strong>${escapeHtml(draft.titular_conclusion.trim())}</strong></p>`);
  }

  if (draft.subtitulo?.trim()) {
    parts.push(`<p><u>${escapeHtml(draft.subtitulo.trim())}</u></p>`);
  }

  if (draft.explicacion_contexto?.trim()) {
    parts.push(`<p>${escapeHtml(draft.explicacion_contexto.trim())}</p>`);
  }

  if (draft.que_circula?.trim()) {
    parts.push(`<p>${escapeHtml(draft.que_circula.trim())}</p>`);
  }

  const hallazgos = draft.hallazgos_con_evidencias?.length
    ? draft.hallazgos_con_evidencias
        .map((item) => {
          const hallazgo = item.hallazgo?.trim() ? `<p>${escapeHtml(item.hallazgo.trim())}</p>` : "";
          const evidencias = item.evidencias?.length
            ? `<ul>${item.evidencias
                .filter((evidencia) => evidencia.evidencia?.trim() || evidencia.fuente?.trim())
                .map((evidencia) => {
                  const source = sourceAsHtml(evidencia.fuente);
                  return `<li>${escapeHtml(evidencia.evidencia || "")}${source ? ` ${source}` : ""}</li>`;
                })
                .join("")}</ul>`
            : "";
          return `${hallazgo}${evidencias}`;
        })
        .filter(Boolean)
        .join("\n")
    : "";

  if (hallazgos) parts.push(hallazgos);

  if (draft.conclusion_categoria_evidencia?.trim()) {
    parts.push(`<p>${escapeHtml(draft.conclusion_categoria_evidencia.trim())}</p>`);
  }

  return parts.join("\n\n");
}

export function buildHtmlExport(draft: { titular_conclusion?: string; texto_limpio?: string }) {
  const text = draft.texto_limpio?.trim() || "";
  if (text.startsWith("<article")) {
    return text;
  }

  if (text.startsWith("<")) {
    return `<article>\n${text}\n</article>`;
  }

  const title = draft.titular_conclusion?.trim() || "Verificación ChequeaBolivia";
  const paragraphs = text
    .split(/\n{2,}/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
    .map((paragraph, index) => {
      if (index === 0) return `<p><strong>${escapeHtml(paragraph)}</strong></p>`;
      if (index === 1) return `<p><u>${escapeHtml(paragraph)}</u></p>`;
      return `<p>${escapeHtml(paragraph)}</p>`;
    })
    .join("\n");

  return `<article>\n${paragraphs || `<p><strong>${escapeHtml(title)}</strong></p>`}\n</article>`;
}
