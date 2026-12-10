# Método de producción (común a todos los canales)

Adaptado el 10/12/2026 del kit «Finn × Blender MCP» a este motor (Remotion + three.js, vertical 1080×1920, 30 fps).
Se aplicará por parejas (gym-es / gym-en y gta-es / gta-en). Todavía no se exige en ninguna: la pareja de Historias en 3D,
que iba a ser la primera, se retiró el 10/12/2026.

> **Este documento fija el método y los controles de calidad, no el aspecto.**
> La dirección visual (luz, composición, paleta, lente, escenario y recursos) la decide **cada vídeo según su idea**
> y no puede repetirse vídeo tras vídeo. Nada de lo de aquí es una plantilla visual: si dos vídeos seguidos se
> parecen, el método se ha aplicado mal.

Lo que cada canal conserva siempre, sin tocarlo: su temática, su idioma, su voz/TTS (`channels/<canal>.json`),
su marca y colores, y sus rutas (`videos/<canal>/`, `out/<canal>/`).

## La idea en una línea

**Acordar una imagen, construir hacia esa imagen, demostrarla con fotogramas y solo entonces renderizar.**

## 1. Dirección del vídeo (antes de escribir escenas)

Cada vídeo lleva en `guion.json` un bloque `direccion` con sus decisiones visuales (los valores de cada pareja irán en
`docs/pareja-<familia>.md` cuando se migre). Se responden estas preguntas, y si el briefing no da la respuesta se elige y se dice:

1. ¿Qué **idea única** debe entender quien mira en el primer segundo? (`direccion.idea`)
2. ¿Cuál es el **momento clave**: el fotograma que funcionaría como imagen fija? (`direccion.momento`)
3. ¿Qué **estructura** tiene el vídeo: objeto con etiquetas, maqueta desde arriba, escala, dato hecho objeto…?
4. ¿Dónde está: qué hay detrás y alrededor para que nada flote sobre un fondo vacío?
5. ¿De dónde viene la **luz** y de qué color es el vídeo? (`direccion.luz`, `direccion.acento`)
6. ¿Qué **lente**: angular (escala, espacio), normal (salas, personas) o tele (objetos, datos sin deformar)?
7. ¿Qué texto sale en pantalla, palabra por palabra, y cuándo?

El briefing diario (`tools/preparar_briefing.py`) propone una dirección que no repite las recientes; se puede
cambiar si la idea pide otra cosa, pero nunca para volver a la del vídeo anterior.

## 2. Reglas de plano (se comprueban con código)

**Una idea por plano.**
- Cada escena lleva `idea`: una sola frase corta (máx. 16 palabras) con lo único que debe quedar de esa escena.
- Los elementos entran uno tras otro, nunca todos a la vez: como mucho 3 etiquetas por escena y cada una en su
  propio momento (`at` distinto).

**La cámara siempre se mueve, con suavidad.**
- Nunca un plano quieto: o hay más de un encuadre en `cam`, o la órbita lenta (`orbit`) no es 0.
- Movimiento por defecto: acercarse (*push-in*); alejarse para revelar; desplazarse para ir de un sujeto a otro
  en vez de cortar. Un movimiento con motivo por escena; empujar y derivar a la vez vale, tres movimientos no.
- Cada movimiento dura al menos 0,6 s (`dur` ≥ 18 fotogramas) y entra y sale suave (el motor ya lo suaviza).
- El movimiento **aterriza en la palabra**: el `at` de cada encuadre es una palabra que se dice en esa escena.
- No más de un movimiento cada ~2 s de locución.

**Textos dentro de la franja segura.**
- Los subtítulos ya van en su sitio. Las etiquetas 3D tienen que caer dentro de la franja visible
  (x 90–990, y 290–1180 en 1080×1920) al aparecer, a mitad de su vida y al final, también con la órbita.
  Fuera de esa franja el motor las esconde: una etiqueta escondida es un dato perdido.
- Textos firmes y legibles: cifras, unidades o un concepto corto; nunca lo que ya dicen los subtítulos.

**Mirar como algo filmado, no como una demo 3D.**
- Siempre un fondo con luz y algo de aire (cielo, sala, mesa, relieve): nada sobre negro vacío.
- Una luz principal con dirección clara, un contraluz que separe al sujeto y algo de relleno; lo oscuro no es
  «sin luz»: el sujeto y sus bordes se leen.
- El objeto principal es el más detallado y el mejor iluminado del plano.

## 3. Validación con código (antes de cualquier render)

`python tools/make.py <vídeo>` para con «ERROR de colocación» si algo falla. No se renderiza con un error abierto;
una excepción solo con un motivo escrito que el usuario acepte. Al migrar cada pareja, make.py tiene que comprobar,
además de las reglas de siempre (choques, personas cortadas, encuadre, anti-clones):
- `direccion` completa y con valores válidos; la luz y la lente coinciden con lo que hay en las escenas, y el
  acento aparece en alguna pieza o etiqueta;
- la dirección no repite la de los últimos vídeos de la pareja (salvo su gemelo en el otro idioma, que debe ser
  idéntica);
- cada escena con su `idea`; textos de uno en uno y dentro de la franja; cámara que se mueve y aterriza en
  palabras de la locución;
- el `momento` clave existe.

(Esas comprobaciones se escribieron para el kit de Historias en 3D y se retiraron con él; para gym y GTA hay que
escribirlas sobre sus elementos 3D.)

## 4. Revisión previa (antes del render final)

`python tools/make.py <vídeo> --stills` genera, en `out/<canal>/<slug>/`:
- `fotogramas.png`: los fotogramas clave de siempre;
- `hoja.png`: una hoja de contacto con **un fotograma cada 0,5 s** de todo el vídeo (para ver piezas que se
  hunden, cámaras dentro de objetos, textos que se salen o planos que no cambian);
- `momento.png`: el momento clave a tamaño completo.

Se mira **la hoja entera** antes de decir «listo». Si algo falla, se corrige **en este orden** y de una cosa en una
(cambiar cinco cosas a la vez esconde cuál importaba):
1. **Composición:** ¿el sujeto tiene el tamaño y el sitio correctos? ¿Hay un punto claro donde mirar? ¿Cabe el texto?
2. **Luz:** ¿una dirección clara? ¿El sujeto se separa del fondo? ¿Se lee su forma?
3. **Materiales:** ¿las superficies tienen textura (`texture`) o parecen plástico?
4. **Atmósfera:** ¿hay aire, profundidad, un fondo que no es plano?
5. **Acabado:** brillo, color, viñeta. Pulen un buen plano; no salvan uno malo.

Si tras dos vueltas sigue sin funcionar, **simplificar** en este orden: quitar elementos; reducir el movimiento de
cámara; oscurecer el fondo y dejar la luz en lo que funciona; cambiar el tratamiento de la parte débil (silueta,
maqueta); acortar la escena; o cambiar de estructura. Un fotograma flojo se convierte en un vídeo flojo, solo
que más lento.

## 5. Síntomas y arreglos rápidos

| Parece… | Causa probable | Arreglo |
|---|---|---|
| Una demo 3D | Fondo vacío, luz plana, superficies limpias | Escenario con fondo, una luz con dirección, `texture` en las piezas |
| Plano, sin profundidad | Luz de frente, nada delante | Luz lateral o contraluz; algo cerca de la cámara; plano `contrapicado` o `macro` |
| Demasiado oscuro | Luz principal débil | Subir la luz antes de añadir relleno; bordes del sujeto iluminados |
| Lavado, gris | Demasiada bruma o brillo general | Menos bruma; brillo solo en lo que de verdad brilla |
| Recargado | Todo igual de brillante e importante | Apagar lo secundario; quitar piezas; fondo más simple |
| Robótico | Todo arranca y para a la vez | Escalonar las entradas (`at` distintos); movimientos suaves |
| Demasiado rápido | Muchos eventos para la escena | Quitar eventos o alargar la frase |
| No pasa nada | Solo se mueve la cámara | Un cambio claro en la escena: algo se dobla, se enciende, se mueve |
| Mareante | Varios movimientos a la vez | Un movimiento; más corto |
| Etiqueta que desaparece | Sale de la franja con la órbita | Acercarla al centro, menos `orbit` o encuadre más abierto |

## 6. Variedad: lo que nunca se fija

Para que los vídeos no salgan monótonos, cada vídeo elige de nuevo (y el código impide repetir):
- **estructura** (cómo se cuenta: objeto con etiquetas, maqueta, escala, dato hecho objeto, despiece, antes/después);
- **luz** (día, atardecer, noche, laboratorio, estudio oscuro);
- **lente** (angular, normal, tele) y planos dentro del vídeo;
- **acento** de color del objeto principal;
- escenarios, objetos principales y personajes, como ya exigían las reglas de cada pareja.

## 7. Lo que no se toma del kit original

Blender, Cycles, 4K horizontal, renders de horas, imágenes de referencia generadas (Higgsfield) y su estética
propia (fondo oscuro con un solo acento, viñeta…). Del kit se toma el **método y los controles**; el aspecto de
cada vídeo sale de su idea. Si algún día se usa Blender (hay conector), sería solo para preparar modelos `.glb`
ligeros para `public/models/`, con las mismas reglas de licencia.
