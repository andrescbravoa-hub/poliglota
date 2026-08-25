# Especificación de contenido — Poliglota Clínico

Documento de referencia para redactar los archivos `data/pt-wN.json` y `data/en-wN.json`.
**Léelo entero antes de escribir una sola línea.**

---

## 1. Para quién es este contenido

Andrés, **médico ortopedista ecuatoriano**, hispanohablante nativo.
**Fellow de hombro y codo en la Santa Casa de Porto Alegre (Rio Grande do Sul, Brasil)**; también trabaja en el
Hospital Medcenter con el Grupo de Ombro e Cotovelo. Vive en Porto Alegre.

Su semana real: ambulatorio por la mañana, cirugías, **reunión de casos del servicio los jueves**, guardias
(plantões), residentes a su cargo, secretaria, café del hospital, congresos, papers.
Fuera del hospital: su departamento en Porto Alegre, gimnasio, videojuegos, churrascaria, mercado, Uber,
chimarrão, condominio.

**TODAS las frases de práctica salen de esa vida.** Cero contenido genérico de libro de texto: nada de
"la casa de mi tía", "el perro de Juan" ni frases de aeropuerto sin relación con él.

### Su portugués (diagnóstico ya hecho, no lo repitas ni lo cuestiones)
- Nivel **B1+ productivo / B2 receptivo**. Gramática teórica excelente. Lee textos clínicos sin dificultad.
- Su problema **no** es gramática ni vocabulario: es **interferencia del español y falta de automatización**.
- Errores reales documentados, que el contenido debe atacar de frente:
  - Orden de palabras calcado del español: *"ainda eu não me acostumo"*, *"gosto de jogar muito videogame"*,
    *"mas o tempo não tenho"*, *"coisas que fazer"*.
  - Repite "eu" en cada oración.
  - Ortografía de interferencia: façer→fazer, quixou→queixou, huvesse→houvesse, tambén→também, yeso→gesso.
    Omite acentos.
  - Regência: *"acostumar-se ao"* (→ **com**); usa presente donde va pretérito perfeito.
  - Miedo a hablar 4/5: por eso las misiones deben ser de habla o escucha real.
- Portugués objetivo: **brasileño, registro gaúcho de Porto Alegre**. **Nunca** portugués europeo
  (nada de "chamo-me", "estou a fazer", "casa de banho", "autocarro", "pequeno-almoço", "telemóvel").

### Su inglés
Sin diagnosticar. Prioridades, en orden: (1) leer y escribir papers, (2) presentar y responder preguntas en
congresos, (3) conversación profesional y social, (4) inglés médico de hombro y codo.
Inglés objetivo: **americano** (spelling y terminología: *anesthesia*, *physical therapy*, *X-ray*, *OR*).

---

## 2. Formato exacto del archivo

Un archivo por semana. Nombre: `data/pt-w3.json`, `data/en-w5.json`, etc.

```json
{
"course": "pt",          // "pt" o "en" — debe coincidir con el nombre del archivo
"w": 3,                  // número de semana 1-8
"title": "Título de la semana",
"days": [ ...exactamente 6 días... ]
}
```

Cada día:

```json
{
  "d": 13,                        // día global: (w-1)*6 + posición. Semana 3 = días 13..18
  "w": 3,                         // misma semana
  "title": "Título corto en español",
  "rule": {
    "h": "La regla en una línea, en español",
    "body": "2-3 frases en español, prácticas, sin teoría innecesaria",
    "pairs": [["forma incorrecta típica", "forma correcta"], ...exactamente 3 pares]
  },
  "ex": [ ...exactamente 10 ejercicios... ],
  "vocab": [["palabra en el idioma meta", "significado en español"], ...exactamente 6],
  "mission": "Una tarea de habla o escucha REAL, ejecutable hoy en su hospital o su vida"
}
```

### Tipos de ejercicio

```json
{"t":"mc","q":"Frase con ___","opts":["a","b","c"],"a":1,"why":"1 frase en español"}
{"t":"fix","q":"Frase con su error típico","a":["corrección aceptada","variante"],"why":"..."}
{"t":"tr","q":"Frase en ESPAÑOL a traducir","a":["traducción","variante"],"why":"..."}
{"t":"listen","q":"Frase que se reproduce con voz","a":["transcripción","variante"],"why":"..."}
```

- `mc`: `a` es el **índice** (0-based) de la opción correcta. Mínimo 3 opciones, todas distintas
  como texto literal. El enunciado `q` debe contener `___` **o** terminar en `?`, `...` o `:`.
- `fix`: `q` es la frase **incorrecta** (con un error que él comete de verdad). `a[0]` es la corrección
  principal; añade variantes igual de válidas. `q` no puede ser igual a `a[0]`.
- `tr`: `q` va **en español**; `a` son las traducciones aceptables al idioma meta.
- `listen`: `q` **es la propia frase en el idioma meta** (la app la lee en voz alta y no la muestra);
  `a` son las transcripciones aceptadas, empezando por la idéntica a `q`.

---

## 3. Reglas de contenido — se comprueban automáticamente

1. **6 días** por archivo, con `d` y `w` correctos.
2. **10 ejercicios** por día, sin enunciados `q` repetidos dentro del mismo día.
3. **Mínimo 4** de los 10 son producción activa (`fix`, `tr` o `listen`). Apunta a 5-7.
4. **6 entradas de vocabulario** por día, sin repetir la misma palabra dentro del día,
   relacionadas con el tema de ese día.
5. **3 pares** exactos en `rule.pairs`, y el lado incorrecto nunca puede ser igual al correcto.
6. `mission` de al menos 25 caracteres, concreta y ejecutable hoy.
7. Explicaciones, consignas, títulos y `why` **en español**; el material a practicar en el idioma meta.
8. `why`: **una sola frase**, en español, sin punto final intermedio (el validador avisa si hay más de
   un punto). Explica *por qué*, no repitas la respuesta.
9. **Progresión de dificultad dentro de la semana**: el día 1 de la semana es el más simple.
10. **El día 6 de cada semana es de revisión**: más difícil, frases más largas, mezcla todo lo de la semana.
11. Nada de acentos comidos ni ortografía descuidada en el idioma meta: el material es el modelo correcto.
12. UTF-8 sin BOM. JSON válido. Comillas dobles dentro de cadenas escapadas como `\"`.

---

## 4. Cómo escribir buenos ejercicios

- **Ataca el error, no el tema en abstracto.** Un `fix` bueno es una frase que él escribiría de verdad
  un martes por la tarde, con exactamente un error diagnóstico.
- **Contextualiza siempre.** No "yo como una manzana": "*na reunião de quinta a residente apresentou o caso*".
- **`why` útil**: "El brasileño coloca el pronombre delante del verbo" es útil;
  "Es la forma correcta" no lo es.
- **Variantes en `a`**: incluye las alternativas realmente equivalentes (con y sin sujeto explícito, "tenho
  que" / "preciso", "a gente" / "nós"). El corrector normaliza mayúsculas, acentos y puntuación, así que no
  añadas variantes que solo cambian eso.
- **`listen`**: frases de 8-16 palabras, de situación real, que valga la pena poder transcribir de oído.
- **Vocabulario**: prioriza lo que él usa en el hospital y lo que un diccionario no le resuelve bien.

---

## 5. Validación obligatoria antes de dar el archivo por bueno

Desde `poliglota-clinico/`:

```
python tools/validate.py pt-w3
```

Debe salir `0 error(es)`. Los avisos revísalos uno a uno y corrígelos salvo que sean claramente
un falso positivo. **No entregues un archivo que no pase el validador.**

Referencia de calidad ya aprobada: `data/pt-w1.json` y `data/en-w1.json`. Léelos antes de escribir.

---

## 6. Plan de días por semana

### PORTUGUÉS

**W2 — Contar casos: perfeito vs imperfeito** (días 7-12)
- d7 Perfeito: la acción terminada del caso
- d8 Imperfeito: el decorado (cómo era, qué hacía habitualmente)
- d9 Contraste de los dos en un relato clínico
- d10 Irregulares I: fui, tive, fiz, pus, vi
- d11 Irregulares II: vim, trouxe, disse, pude, soube + mais-que-perfeito composto (tinha feito)
- d12 Revisão: contar un caso completo de principio a fin

**W3 — Ortografia e falsos amigos** (días 13-18)
- d13 ç / ss / s / x / ch
- d14 La H: haver, houve, houvesse, hoje, hora (y por qué "huvesse" no existe)
- d15 Acentos y nasales: ão/am/õe, ê/é, ô/ó
- d16 Falsos amigos generales (borracha, exquisito/esquisito, apellido/apelido, embaraçada, rato, salada)
- d17 Falsos amigos clínicos: constipado, escritório, quarto, tela, ambulatório, prontuário, plantão,
  gesso, tipoia, maca, curativo, alta
- d18 Revisão: dictado ortográfico duro

**W4 — Regência: as preposições certas** (días 19-24)
- d19 Verbos con DE: gostar, precisar, lembrar, queixar-se, reclamar
- d20 Verbos con COM: acostumar-se, preocupar-se, contar, sonhar, se importar
- d21 Movimiento: ir a / ir para, chegar EM, voltar PARA, entrar EM
- d22 Verbos clínicos: submeter A, evoluir PARA, optar POR, encaminhar PARA, dar entrada EM, responder A
- d23 Por vs para y contracciones (do, no, pelo, à, num, dum)
- d24 Revisão

**W5 — Português clínico I: consulta e exame físico** (días 25-30)
- d25 Abrir la consulta y anamnesis
- d26 Describir el dolor (tipo, irradiación, ritmo, nocturno)
- d27 Anatomía de hombro y codo en portugués
- d28 Órdenes del examen físico (levante, gire, empurre, relaxe)
- d29 Maniobras: Jobe, Neer, Hawkins, apreensão, Speed, gaveta
- d30 Revisão: explicar el diagnóstico en lenguaje sencillo al paciente y a la familia

**W6 — Português clínico II: centro cirúrgico e enfermaria** (días 31-36)
- d31 Instrumental y pedidos en quirófano
- d32 Posicionamiento y anestesia
- d33 Descripción operatoria escrita
- d34 Evolução e prescrição
- d35 Alta y orientaciones al paciente
- d36 Revisão: comunicación con el equipo y guardias

**W7 — Hipóteses, condicionais e discussão de casos** (días 37-42)
- d37 Futuro do subjuntivo automatizado (se/quando/enquanto + for, tiver, puder, fizer)
- d38 Se + imperfeito do subjuntivo + condicional
- d39 Presente do subjuntivo tras opinión y duda (acho que não seja, é possível que)
- d40 Lenguaje de discusión académica: concordar, discordar, ponderar, matizar
- d41 Presentar un caso con conectores (portanto, entretanto, ou seja, no entanto)
- d42 Revisão

**W8 — Português informal e gaúcho** (días 43-48)
- d43 Habla real: cê, tá, né, pra, tô, tipo, "tem" por "hay"
- d44 Gauchês: bah, tchê, tri, guri/guria, chimarrão, "tu vai", capaz
- d45 Teléfono y WhatsApp
- d46 Social en el hospital: café, cumpleaños, invitaciones, despedidas
- d47 Vida fuera: churrascaria, mercado, Uber, academia, gaming, condominio
- d48 Revisão general del curso

### INGLÉS

**W2 — Tenses on autopilot** (días 7-12)
- d7 Present perfect vs past simple (el error clásico del hispanohablante)
- d8 Present perfect continuous, for / since / how long
- d9 Continuous vs simple y verbos de estado
- d10 Future forms: will, going to, present continuous
- d11 Conditionals 0-1-2-3 y mixtas
- d12 Review

**W3 — Los errores del hispanohablante** (días 13-18)
- d13 Falsos amigos I: actually, eventually, assist, sensible, constipated
- d14 Falsos amigos II y verbos: discuss about, explain me, comment, suffer from, realize
- d15 Orden de adjetivos y cadenas de sustantivos
- d16 Artículos: a / an / the / cero
- d17 Preposiciones dependientes (depend on, consist of, result in, associated with)
- d18 Review: people is/are, concordancia, "informations", "the people"

**W4 — Shoulder and elbow English** (días 19-24)
- d19 Anatomy
- d20 Pathology
- d21 Physical examination and special tests
- d22 Imaging
- d23 Surgical terminology and procedure verbs
- d24 Review

**W5 — Presenting a case** (días 25-30)
- d25 Structure of a case presentation
- d26 History and examination out loud
- d27 Clinical hedging (it appears, suggestive of, we elected to)
- d28 Numbers and statistics spoken aloud
- d29 Short answers and defending your plan
- d30 Review

**W6 — Reading and writing papers** (días 31-36)
- d31 IMRAD structure
- d32 Abstract language
- d33 Describing methods
- d34 Describing results, figures and tables
- d35 Citation verbs, discussion and limitations
- d36 Review: writing your own abstract and an email to the editor

**W7 — Conference English** (días 37-42)
- d37 Opening a talk
- d38 Slide transitions and signposting
- d39 Q&A: understanding the question
- d40 Q&A: buying time, answering, disagreeing politely
- d41 Networking and small talk
- d42 Review

**W8 — Professional and social fluency** (días 43-48)
- d43 Professional email
- d44 Phone and video calls
- d45 Fellowship interviews
- d46 High-frequency phrasal verbs
- d47 Idioms and humour
- d48 Review: informal conversation
