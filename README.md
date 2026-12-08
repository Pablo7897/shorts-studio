# Shorts Studio

Sistema para producir YouTube Shorts animados (1080×1920, 30-40 s) para 4 canales: Gym ES, Gym EN, GTA 6 ES y GTA 6 EN.
Todo se hace con código: animación en Remotion, voz IA, subtítulos palabra a palabra, música original generada por código y audio masterizado a -14 LUFS.

## Carpetas

| Carpeta | Qué hay |
|---|---|
| `channels/` | Un JSON por canal: colores, mascota, voz, música |
| `videos/<canal>/<NNN-tema>/guion.json` | El guion de cada vídeo, escena a escena |
| `src/` | Animación (Remotion): mascota, escenas, subtítulos, montaje |
| `tools/` | `make.py` (el comando único), voz, música, render |
| `public/sfx/` | Efectos de sonido (originales, sintetizados) |
| `out/` | Resultados: fotogramas y MP4 (no se sube a git) |
| `privado/` | Rutas, IDs de cuentas e instrucciones internas (no se sube a git) |
| `.github/workflows/` | CI pública sin secretos (ver «Repositorio público y GitHub») |

Lo pesado (dependencias, audios, renders intermedios) vive en `%TEMP%\ss`, no aquí. Las voces de ElevenLabs se guardan en caché en `%LOCALAPPDATA%\shorts_studio\voice` para no pagar dos veces la misma frase.

## Requisitos (una vez)
- Node.js, Python con `edge-tts` y `numpy`, y ffmpeg.
- Para la voz final: copia `.env.example` como `.env` y pon `ELEVENLABS_API_KEY`. El `.env` nunca se sube a git.

## Cómo crear un vídeo nuevo

1. Copia una carpeta de `videos/` (por ejemplo `videos/gym-es/001-proteina-30g`) con el nuevo número y tema.
2. Edita `guion.json`:
   - `channel`: el canal (`gym-es`, ...).
   - `scenes`: lista de escenas. Cada una tiene:
     - `say`: lo que dice la voz. Escribe los números en letra ("treinta gramos").
     - `show`: lo que se ve. `type` es uno de los tipos de abajo.
     - Para que algo aparezca justo cuando la voz dice una palabra, ponle `"at": "palabra"` (o `"palabra#2"` para la segunda vez que sale).
   - `subs`: cómo se escriben en los subtítulos algunas palabras habladas, p. ej. `"treinta gramos"` → `"30 g"`.
   - `sources`: las fuentes de los datos.
3. Revisa los fotogramas clave:
   ```
   python tools/make.py videos/gym-es/002-mi-tema --stills
   ```
   Muestra la duración de cada escena y guarda `out/<canal>/<video>/fotogramas.png`.
4. Vídeo completo con la voz gratuita (para revisar):
   ```
   python tools/make.py videos/gym-es/002-mi-tema
   ```
5. Vídeo final con ElevenLabs (gasta créditos; sin `--gastar` solo te dice cuántos usaría):
   ```
   python tools/make.py videos/gym-es/002-mi-tema --voz elevenlabs --gastar
   ```

## Formatos (`"format"` en el guion)

Pon `"format"` en cada guion para comparar la retención por formato en el panel de métricas:
- `historia`: "Imagina que…", con personajes en lugares que cambian (escenas `shot` y `split`). Unos 6 de cada 10 vídeos.
- `mito`: explicador mito o verdad (escenas `hook`, `myth`, `study`, `bars`...). Unos 2 de cada 10.
- `comparativa`: ranking o "A vs B" (`split`, `bars`, `chips`). Unos 2 de cada 10.

## Escenas de historia: `shot` y `split`

Un `shot` es un mundo dibujado de 1080×1920 con una cámara que se mueve por él.

| Campo | Qué es |
|---|---|
| `env` | El lugar: `gym-weights` (zona de peso libre), `gym-kitchen` (cocina de meal prep), `gym-lab` (laboratorio deportivo con pizarra) —nuevos del 02/12/2026, ver «Escenarios por capas de gym»—, `kitchen`, `gym`, `lab`, `blood` (dentro de la sangre), `site` (obra en el músculo), `bedroom`, `gymdoor`, `park`; GTA: `city`, `studio`, `beach`, `dock` (muelle de día en los cayos), `gas` (gasolinera al atardecer, 02/12/2026), `showroom` (concesionario de coches de día con escaparate de cristal, deportivo azul genérico dentro, banderas y reflejos que pasan; 03/12/2026); por capas del 04/12/2026 (personajes en x 200–880, lo comprueba make.py): `gta-penthouse` (ático de noche con ventanal y skyline, neón en el techo y suelo brillante), `gta-board` (tablón de investigación con fotos, notas e hilos rojos, luz de persiana), `gta-marina` (puerto deportivo al atardecer con barcos que se mecen y palmeras), `gta-garage` (garaje de coleccionista con techo LED hexagonal y coche sobre luz de bajos), `gta-studio` (estudio de radio de madrugada con cartel ON AIR y ondas en vivo) |

**Cama (`bedroom`)**: la cama y la manta solo tapan a los muñecos tumbados (con `rotate`, p. ej. `x 716, y 930, rotate -90, scale 0.85`). Los muñecos de pie se dibujan siempre delante de la cama, así que nunca la atraviesan. Para forzarlo en cualquier lugar, pon `"over": true` en el muñeco (delante del primer plano) o `"over": false` (detrás).

| `cam` | Movimientos de cámara: `[{at, x, y, zoom, dur}]`. El primero con `"at": 0` es la posición inicial |
| `actors` | Personajes: `x`, `y`, `scale`, `kind` (sin kind = mascota del canal; `person`, `worker`, `scientist`: en GTA tienen su propio aspecto desde el 02/12/2026 —chico con chándal turquesa de cremallera y pantalón de chándal negro, obrero de amarillo con casco blanco, experto con americana morada y gafas— para no parecer los mismos que en gym; `make.py` para con «ERROR de colocación» si un guion de GTA usa `"kind": "gym"` o uno de gym `"kind": "gta"`), `pose`/`poses`, `face`/`faces`, `itemBoth`, `itemScale`, `itemLevel`, `flip`, `rotate`, `talk`, `move [{at, x, dur}]` (camina solo) |
| `props` | Objetos en el mundo: `name`, `x`, `y`, `scale`, `at`, `bob`, `level`, `move` |
| `signs` | Carteles: `text`, `sub`, `style` (`road`, `board`, `warning`, `note`, `big`, `tag`), `size`, `x`, `y`, `rotate`, `color`, `at`. Con `"screen": true` el cartel queda fijo en pantalla y no se mueve con la cámara |
| `bubble` | Bocadillo de pensamiento: `x`, `y`, `icons` u `text`, `at`, `tail` |
| `fiber` | Fibra muscular que crece: `x`, `y`, `w`, `h`, `at`, `from`, `to`, `dur` |

`split` divide la pantalla en dos mundos (`left` y `right`, cada uno con los campos de `shot` y un `label`) con un "VS" en medio.

Consejo: que la última escena termine con el mismo encuadre que el primer fotograma, para que el bucle no se note.

## Escenas animadas: `motion`

Infografía animada **sin personajes**, con los colores del canal (`src/motion.tsx`). Sirve para cortar las escenas de personajes y mantener la atención.

```
"show": {"type": "motion", "bg": "beams|grid|dots|rays", "cam": {"z0": 1, "z1": 1.06}, "els": [ ... ]}
```

Cada elemento de `els` lleva `k` (tipo) y `at` (palabra en la que aparece):

| `k` | Qué hace | Campos |
|---|---|---|
| `trial` | **Estudio visual:** participantes que se reparten en grupos, barras y grupo ganador. Con grupos de distinto tamaño, `leftN` = participantes del grupo izquierdo (03/12/2026; p. ej. 11 vs 7) | `figures`, `leftN`, `each`, `crossover`, `label`, `at`, `splitAt`, `resultAt`, `dec`, `prefix`, `suffix`, `max`, `left`/`right {label, v, win}`, `y` |
| `title` | Título grande palabra a palabra | `text`, `hi` (palabras en color), `sub`, `y`, `size` |
| `count` | Número que sube hasta la cifra | `to`, `from`, `dec`, `prefix`, `suffix`, `label`, `sub`, `y`, `size`, `dur` |
| `rain` | Lluvia de iconos que rebotan | `item`, `n`, `gap`, `floor`, `s` |
| `burst` | Icono grande con onda y chispas | `item`, `x`, `y`, `s`, `level` |
| `ring` | Anillo que se llena | `pct`, `text`, `label`, `x`, `y`, `r` |
| `versus` | Dos tarjetas A vs B; gana una | `left`/`right {text, sub, item}`, `rightAt`, `win: left|right`, `winAt`, `y` |
| `chart` | Gráfica de línea que se dibuja | `pts [valores]`, `labels`, `endText`, `y`, `h`, `dur` |
| `timeline` | Línea de tiempo con hitos | `marks [{label, sub, item, at}]`, `y` |
| `stamp` | Sello que golpea (y tiembla la pantalla) | `text`, `sub`, `color: red`, `y`, `size`, `rot` |
| `flash` | Destello con ondas y temblor | `x`, `y` |
| `ticker` | Teletipo tipo noticia de última hora | `label`, `text`, `y` |
| `cards` | Tarjetas numeradas que se voltean | `items [{item, text, at}]`, `y` |
| `meter` | Barra de progreso | `pct`, `text`, `label`, `color: red`, `y` |
| `icon` | Un icono flotando | `item`, `x`, `y`, `s` |
| `peek` | **La mascota asoma un momento** desde una esquina | `side: left|right|bottom`, `at`, `out` (palabra en la que se va), `pose`, `face`, `s` |
| `muscle` | **Músculo que trabaja** (02/12/2026). `mode: contract` (por defecto): el vientre se acorta y engorda en repeticiones, con un impulso nervioso antes de cada una y una tira de sarcómero debajo donde se ven deslizar los filamentos. `mode: grow`: hipertrofia, las fibras engordan mientras entran aminoácidos | `mode`, `at`, `y` (centro, por defecto 760), `period` (fotogramas por repetición, 40), `reps`, `dur` (grow), `label`, `sub`, `sarcomere: false` |
| `flow` | **Sangre → músculo** (02/12/2026): vaso con glóbulos rojos y nutrientes que circulan; desde `absorbAt` los nutrientes salen por la pared y entran en tres células musculares que se llenan y brillan | `item` (`aa`, `glucose`, `creatine`...), `at`, `absorbAt`, `y` (centro del vaso, 600), `label` (encima del vaso), `cell` (texto bajo las células) |
| `form` | **Técnica mal vs bien** (02/12/2026): dos paneles con una sentadilla en bucle vista de lado. El malo (rojo) marca el fallo con un aviso que parpadea; el bueno (verde), guía de espalda neutra y rodilla sobre el pie | `at`, `rightAt`, `y` (arriba de los paneles, 420), `period`, `left {label, fault: back|knees}`, `right {label}` |

**Profundidad (02/12/2026):** en los canales de gym todas las escenas `motion` llevan solas tres capas: bokeh desenfocado al fondo que se mueve despacio (parálaje contra el zoom de cámara), partículas desenfocadas en primer plano y viñeta. En otros canales se activa con `"depth": true`. Además, los títulos flotan un poco, las cifras «respiran» y los sellos se balancean, para que ningún fotograma quede quieto.

Colocación de los elementos nuevos: `muscle` ocupa de `y`−300 a `y`+420 con la tira de sarcómero (con `y` 800 acaba en ~1220); `flow` ocupa de `y`−240 a `y`+600 con el texto `cell`; `form` ocupa de `y` a `y`+820. Con los valores por defecto la franja de subtítulos (1250–1450) queda libre. Ejemplo: `out/gym-es/demo-upgrade/guion-ejemplo.json` (vídeo: `out/gym-es/demo-upgrade/demo-upgrade.mp4`).

Regla de uso: la mascota sale en el gancho, en el cierre y en 1–2 reacciones (o con un `peek`). En medio van al menos 3 escenas `motion`.

## Escenas de explicador (`show.type`)

| Tipo | Para qué | Campos principales |
|---|---|---|
| `hook` | Gancho del primer segundo | `title`, `title2`, `pose`, `face`, `item` |
| `myth` | Mito con sello | `title`, `claim`, `stamp`, `stampAt` |
| `study` | Ficha de un estudio | `year`, `authors`, `journal`, `place`, `placeAt` |
| `groups` | Varios personajes / grupos | `count {n,label,at}`, `items [{label,item,scale,at}]` |
| `bars` | Gráfica de barras | `groups [{label, bars [{label,v,text,hi,at}]}]`, `note`, `badge` |
| `talk` | La mascota explica | `title`, `poses`, `faces`, `item`, `tag`, `floats` |
| `chips` | Lista corta (límites, consejos) | `title`, `items [{icon,text,at}]` |
| `end` | Cierre "sígueme" + bucle con el gancho | `poses`, `faces`, `item` |

- **Fondo de cada escena:** añade `"bg"` dentro de `show` según lo que se cuente: `gym` (entreno), `kitchen` (comida y nutrición), `lab` (estudios y datos) o `muscle` (dentro del músculo). Si no lo pones, se usa el `scenery` del canal. Al cambiar de escena, un fondo se funde con el siguiente. Los fondos nuevos se dibujan en `src/scenery.tsx`.
- **Poses de la mascota:** idle, wave, cheer, flex, point, pointSide, pointLeft, shrug, think, hold, present, drink, lift, confused, stop, facepalm; nuevas (02/12/2026): `squat` (sentadilla: las piernas se doblan y el cuerpo baja sin levantar los pies), `brace` (agachado, a punto de levantar), `curl` (antebrazos arriba), `press` (peso a la altura de los hombros).
- **Caras:** happy, surprised, confused, think, determined, sad, worried, shock, sleep; nuevas: `effort` (ojos apretados, dientes, mejillas rojas y gotas de sudor), `proud` (párpados a media altura y media sonrisa).
- **Mascota v2 (02/12/2026, `src/mascot.tsx`):** sombreado tipo cel en ropa, piel, cabeza y hombros; antebrazos y gemelos con forma; articulaciones redondeadas con pliegue al doblarse. Física con `spring()`: antes de cada cambio de pose se agacha un poco (anticipación), al cambiar se estira y se aplasta ligeramente, la cabeza y los antebrazos llegan con retraso y las puntas de la cinta del pelo ondean. Las cejas pasan de una cara a otra con suavidad y se levantan al hablar; la boca cambia de forma por sílaba. Para levantar peso: `poses` `brace` → `lift` con `itemBoth: "barbell"` y `faces` `effort` (con el peso por encima de los hombros, la barra se dibuja detrás de la cabeza). El tamaño y el punto de apoyo (pies en `x`, `y`) no cambian, así que los guiones antiguos quedan igual de colocados. Copia de la versión anterior: `src/mascot.tsx.bak3-2026-12-02`.
- **Objetos:** shake, glass, milk, clock, hourglass, paper, barbell, chicken, check, cross, man, plate, trash, bigplate, brick, aa (aminoácidos), creatine (bote "Cr"), scoop (cacito con polvo), kidney (riñón), console (consola genérica), storage (barra de almacenamiento; `level` = lo lleno que está), gamecase (caja de juego), beer (jarra de cerveza genérica, sin marca; `level` = lo llena que está), dumbbell (mancuerna hexagonal), glucose (molécula de glucosa), egg (huevo frito entero, con yema; 03/12/2026), eggwhite (solo clara, sin yema; 03/12/2026), banana (plátano; 05/12/2026), sportsdrink (botella de bebida deportiva genérica, sin marca; 05/12/2026).

## Escenarios por capas de gym (02/12/2026)

Tres lugares nuevos en `src/envs.tsx`, con fondo, muebles detrás de los muñecos, primer plano desenfocado en las esquinas de abajo y una sola luz coherente:

| `env` | Qué es | Luz | Detalles animados |
|---|---|---|---|
| `gym-weights` | Zona de peso libre: espejo de pared con reflejos (sala reflejada y brillos que pasan), estantería de mancuernas hexagonales, árbol de discos de colores, suelo de caucho con textura | Lámparas colgantes cálidas con conos de luz | Brillo del espejo, luz que respira |
| `gym-kitchen` | Cocina de meal prep: ventana con sol, estantes con botes, báscula digital con pechuga, tuppers apilados (arroz, pollo, brócoli), sartén al fuego y freidora de aire | Luz natural por la ventana (izquierda), con rayos y motas de polvo | Peso de la báscula, vapor, cuenta atrás de la freidora |
| `gym-lab` | Laboratorio deportivo con pizarra técnica (curva que se dibuja, corte de fibra muscular, sarcómero, VO₂max, fórmula de 1RM), banco con monitor de pulso, analizador y vasos, plataforma de fuerza en el suelo | Tira LED fría en el techo | ECG, pulso, burbujas, curva |

- Muñecos de pie en `y` 1250, como siempre, y **entre `x` 200 y 880** (también en `move`): las esquinas de abajo tienen objetos desenfocados en primer plano. `make.py` para con «ERROR de colocación» si alguno se sale, salvo que lleve `"over": true`.
- **Estándar en gym (usuario, 02/12/2026):** en `gym-es` y `gym-en`, `gym`, `kitchen` y `lab` se dibujan solos con su versión por capas (`gym-weights`, `gym-kitchen`, `gym-lab`). Son el mismo lugar: para la regla de 4 lugares por vídeo cuentan como uno. Para la versión antigua, pon `"classic": true` en la escena (por ejemplo, la cocina con mesa y mantel para personajes sentados). La mascota v2 y la profundidad de las escenas `motion` también son lo normal en los canales de gym, sin poner nada.
- `python tools/make.py ... --stills` ahora guarda también el fotograma de la mitad de cada escena `motion`.

## Elementos 3D (03/12/2026; en la rutina desde el 04/12/2026)

**Aprobados por el usuario el 04/12/2026:** la rutina ponía 1 o 2 escenas con 3D por vídeo; con el estilo `visual` llegó a 4–6 y, **desde el 06/12/2026 (el usuario: el 3D repetido quitaba originalidad), son 2 o 3 escenas 3D clave en gym y GTA**, nunca dos seguidas, con `motion` 2D variadas entre medias (reglas en `RUTINA-DIARIA.md`, paso 2, punto 8).

**`camMove` (06/12/2026, gym y GTA):** cada elemento 3D (`bars3d`, `spin3d`, `map3d`, `muscle3d`, `gta3d`) lleva su movimiento de cámara, que se suma a la cámara propia del elemento durante los primeros 4 s de la escena (`Stage` en `src/three3d.tsx`; etiquetas y mascota siguen fijas al objeto): `zoom-in` (acercamiento de 1,18 a 0,82 de la distancia), `top-down` (plano cenital, la cámara sube a ~62°), `orbit` (órbita lateral de −38° a +38°) o `sweep` (barrido: entra desde un lado y se asienta en el objeto). Con `"style": "visual"`, `make.py` para si falta o si repite el de la escena 3D anterior.

**Anti-clones (06/12/2026, `make.py`):** compara con los `guion.json` de los 3 vídeos numerados anteriores del canal y para con «ERROR de colocación» si la secuencia de elementos 3D es igual a la del vídeo anterior, o si la combinación principal de `muscle3d` (ejercicio + ángulo, en orden; con `anatomy-focus`, el músculo) o de `gta3d` (modos, en orden) es igual a la de alguno de los 3. También pide al menos 2 tipos distintos de `motion` 2D en las escenas del medio. `make.py` comprueba el máximo de 2 escenas, el objeto de cada canal (gym: `dumbbell`/`pill`; GTA: `box`/`coin`), que `map3d` solo esté en GTA y con `note`, y la posición (`y` 850–1050, `h` ≤ 1300). Los textos 3D que la cámara lleva hacia los botones de YouTube, la barra de arriba o los subtítulos se desvanecen solos. Las demos (`videos/*/demo-3d`) tienen 3 escenas 3D y por eso ya no pasan esa comprobación: son solo de muestra.

3D de verdad con three.js (`@remotion/three`), en `src/three3d.tsx`. Son elementos de escenas `motion`: objetos con volumen, una luz que proyecta sombras reales en el suelo, reflejos suaves y una cámara que se mueve (la luz y las sombras cambian con el ángulo). La mascota y los escenarios siguen siendo 2D. Los textos (cifras, etiquetas) van encima como HTML con las fuentes del canal y siguen al objeto aunque la cámara se mueva.

| `k` | Qué hace | Campos |
|---|---|---|
| `bars3d` | Barras 3D que crecen y cifras que cuentan; la más alta en el color del canal; la cámara gira alrededor | `bars [{label, value, color?, at?}]`, `unit`, `dec`, `at`, `punchAt` (palabra del punch-in), `y` (centro, 900), `h` (alto, 1000) |
| `spin3d` | Objeto que cae, rebota y gira: `dumbbell` (mancuerna), `pill` (cápsula), `box` (caja de juego genérica, sin logos, oscila para que se vea la portada), `coin` | `obj`, `label` (portada de `box`), `at`, `y`, `h`, `scale` |
| `muscle3d` | **Solo gym.** Maniquí anatómico 3D (oscuro, semimate) con 12 músculos separados. El principal brilla en rojo-naranja y late con la fase concéntrica; los secundarios, en ámbar. Flecha 3D con la trayectoria de la carga y arco con el ángulo de la articulación (en vivo). Detalles abajo | `exercise`, `primaryMuscle`, `secondaryMuscles`, `cameraAngle`, `framing`, `angle`, `arrow`, `incline`, `at`, `y`, `h` |
| `map3d` | Mapa esquemático PROPIO de una península con cayos (no es el mapa de Rockstar), con chinchetas que aparecen y la cámara que vuela a una | `pins [{label, x, y, at}]` (x, y de 0 a 1), `focus` (nº de chincheta), `focusAt`, `note` (pon siempre «ESQUEMA ORIENTATIVO · NO ES EL MAPA OFICIAL»), `at`, `y`, `h` |
| `gta3d` | **Solo GTA.** Neón 3D con luz `vice-neon`, en tres modos: `timeline` (línea de tiempo con hitos y cámara que vuela de uno a otro), `evidence` (tablón de pruebas con tarjetas e hilos rojos; la cámara se acerca a cada una), `scale-compare` (bloques de neón por altura o por área). Detalles abajo | `mode`, `points [{label, date?, at?}]` (timeline), `items [{label, kind?, value?, at?}]` (evidence/scale-compare), `links`, `outAt` (evidence), `metric` (`height`/`area`), `unit`, `dec` (scale-compare), `at`, `y`, `h`. La transición va en la escena: `show.trans` |

- Demos: `videos/gym-es/demo-3d` y `videos/gta-es/demo-3d` → `out/<canal>/demo-3d/demo-3d.mp4` (no se publican).
- Render: unos 45 s por cada 9 s de vídeo con 3D. `render.mjs` activa WebGL (`gl: 'angle'`).
- `make.py` reinstala las dependencias de `%TEMP%\ss` solo cuando cambia `package-lock.json` (la primera vez tras añadir three.js tarda ~1 min más).
- Colocación: con `y` 900–1000 y `h` ≤ 1300 la franja de subtítulos (1250–1450) queda libre; el 3D se funde arriba y abajo, sin bordes.

**`muscle3d` (04/12/2026)**, en `src/muscle3d.tsx`. Es un maniquí hecho con three.js (sin modelos externos). Cada músculo es una malla aparte que se mueve con su hueso, y el ejercicio se anima en bucle (una repetición cada 2,4 s: concéntrica 0,8 s, pausa, excéntrica 1,1 s) con `interpolate()`, sin `useFrame`.
- `exercise`: `bench-press`, `incline-press` (`incline` 15–45, 30 por defecto; el arco enseña el ángulo del banco), `lateral-raise`, `bicep-curl`, `tricep-pushdown`, `lat-pulldown`, `row` (remo con barra), `squat`, `rdl`, y `anatomy-focus` (pose neutra que gira despacio y enseña `primaryMuscle`; para hablar de un músculo o de hipertrofia sin un ejercicio concreto).
- Músculos: `chest`, `upper-chest`, `lats`, `front-delt`, `side-delt`, `rear-delt`, `biceps`, `triceps`, `quads`, `hamstrings`, `glutes`, `abs`. Cada ejercicio trae su principal y sus secundarios; `primaryMuscle` y `secondaryMuscles` los cambian.
- `cameraAngle`: `front-34` (3/4 de frente, por defecto), `side-profile` (de lado: lo mejor para curl, remo, sentadilla, RDL y press), `top-angle` (picado), `orbit` (gira alrededor). `framing`: `full-body` (por defecto) o `muscle-zoom` (primer plano del músculo; en los pares, el del lado de la cámara).
- `angle: false` quita el arco con el ángulo y `arrow: false` quita la flecha.
- Los discos de la barra que tapan el músculo o el centro de la toma se vuelven casi transparentes, y la etiqueta del ángulo se desvanece si se acerca a los botones o a los subtítulos.
- Colocación: `y` 900, `h` 1000. Cuenta como escena 3D (máximo 2 por vídeo).
- `make.py` para con «ERROR de colocación» si `muscle3d` está en GTA, si `exercise`, `cameraAngle`, `framing` o un músculo no existen, si `anatomy-focus` no lleva `primaryMuscle`, o si la combinación `exercise` + `cameraAngle` + `framing` se repite dentro del vídeo o en los 8 vídeos anteriores del canal.
- Demo: `videos/gym-es/demo-musculo` → `out/gym-es/demo-musculo/demo-musculo.mp4` (press inclinado en `side-profile` + `muscle-zoom`; elevaciones laterales en `front-34` + `full-body`).

**`gta3d` (04/12/2026)**, en `src/gta3d.tsx`. Todo original (sin imágenes, logos ni clips de Rockstar), hecho con three.js y animado con `spring()`/`interpolate()`, sin `useFrame`. Luz `vice-neon` (key cálida `#FFC48A`, relleno cian `#22E5FF`, contorno magenta `#FF3DBB`; ver la skill `3d-cinematography-lighting`).
- `timeline`: 2–5 `points` en zigzag sobre un suelo de rejilla con niebla. Un tubo de neón se dibuja hasta el hito activo (magenta), los pasados quedan en cian y se desvanecen cuando la cámara los deja atrás. `at` de cada punto = palabra del guion en la que la cámara llega.
- `evidence`: 2–6 `items` (`kind`: `photo`, `note`, `doc`, `map`; son dibujos propios) clavados en un corcho, unidos con hilos rojos (`links` opcional; por defecto en cadena). La cámara hace zoom a cada tarjeta en su `at` y al final se abre.
- `scale-compare`: 2–4 `items` con `value` numérico. `metric: "height"` (columnas, para ventas o presupuestos) o `"area"` (cuadrados planos, para tamaños de mapa). Las cifras cuentan y la mayor va en magenta.
- Las etiquetas se desvanecen al acercarse a los botones de YouTube, la barra de arriba o los subtítulos.
- **Transición neón (04/12/2026):** al entrar y salir de una escena con `gta3d` hay un destello de 5 fotogramas. En el `show` de la escena, `"trans": "flash"` (por defecto, degradado cian→magenta) o `"sweep"` (barrido de luz en diagonal); `"none"` lo quita. No se pone al principio ni al final del vídeo, así el corte del bucle queda limpio.
- Colocación: `y` 900, `h` 1000. Cuenta como escena 3D (máximo 2 por vídeo).
- `make.py` para con «ERROR de colocación» si `gta3d` está en gym, si el `mode` no existe, si faltan puntos o `items` (mínimo 2), si un `value` no es un número, si el mismo `mode` sale dos veces en el vídeo o si repite el `mode` del vídeo anterior del canal. Tampoco deja repetir un escenario `gta-*` nuevo que saliera en el vídeo anterior.
- Demo: `videos/gta-es/demo-gta-upgrade` → `out/gta-es/demo-gta-upgrade/demo-gta-upgrade.mp4` (`gta-penthouse`, `timeline` con flash, `evidence` con barrido, `gta-board`).

**Estilo `visual` (04/12/2026; ampliado el 05/12/2026):** con `"style": "visual"` en el guion, make.py exige (corregido el 06/12/2026): 2 o 3 escenas 3D clave, nunca dos seguidas, cada una con su `camMove`, al menos 2 tipos de `motion` 2D en medio y nada de clones de los 3 vídeos anteriores; personajes solo en el gancho y el cierre, sin escenas `shot` con personajes en medio, y como mucho 1 aparición corta en medio (`peek` o `actor` dentro de una escena 3D). Sin `style`, sigue el máximo de 2 escenas 3D. Demos: `videos/gta-es/demo-visual`, `videos/gym-es/demo-visual` (con las reglas del 04/12) y `videos/gym-es/demo-3d-protagonista`.

**ToonStage (05/12/2026)**, en `src/three3d.tsx`, vale para todos los elementos 3D (`bars3d`, `spin3d`, `map3d`, `muscle3d`, `gta3d`):
- `"look": "toon"`: acabado cel-shaded. Cada material con luz se dibuja con `MeshToonMaterial` (3 tonos planos) copiando cada fotograma su color, textura, brillo propio y opacidad; los colores muy oscuros se aclaran un poco para que no queden como manchas negras. Lleva contorno negro de grosor fijo en píxeles (casco de caras traseras empujado en pantalla) y líneas finas en las aristas (`EdgesGeometry`, lo mismo que hace `<Edges>` de `@react-three/drei`; drei no está instalado y no hace falta). Los neones, sombras y etiquetas no cambian. Usa la misma luz de 3 puntos y sombras suaves. Todo en un `useLayoutEffect` por fotograma, sin `useFrame`.
- `"actor": {"pos": [x, y, z], "height": 2.2, "at": "palabra", "pose": "point", "face": "happy", "flip": false}`: mete la mascota 2D del canal (el mismo dibujo, sin cambios) de pie en ese punto de la escena 3D. Se proyecta con la cámara de la escena, se escala con la distancia, aparece con un pequeño salto en `at` y deja una sombra de contacto en el suelo 3D (`y` del punto = altura del suelo, 0 en todos los elementos). Siempre va por delante del 3D, así que colócala a un lado del objeto, no detrás. Comprueba en los fotogramas que los pies quedan por encima de los subtítulos (`y` de pantalla < 1210).
- Ejemplo: `videos/gym-es/demo-3d-protagonista` (22 s, 4 escenas 3D toon, la mascota señala al maniquí con `actor` en `muscle3d` `front-34`, posición `[-0.9, 0, 0.5]`, `height` 2.2). Render: 69 s.

**Skills 3D (04/12/2026)** en `.claude/skills/`: tres propias del proyecto, `3d-cinematography-lighting` (luz de 3 puntos, sombras suaves y de contacto, valores PBR, zonas seguras de YouTube Shorts), `3d-camera-director` (punch-in, órbita lenta, contrapicado, revelado, vuelo, todo con `spring()`/`interpolate()`) y `3d-character-rigger` (personajes .glb con Draco, mezcla de animaciones por fotograma en lugar de `useAnimations`, suelo y colisiones). Además, cinco de referencia de [cloudai-x/threejs-skills](https://github.com/cloudai-x/threejs-skills) (MIT; origen y licencia en `THREEJS-SKILLS-*.txt`). Las de R3F, shaders y posprocesado no se instalaron: usan `useFrame` y fiber 9, que no sirven en Remotion con fiber 8. Las skills oficiales de Remotion ya estaban (plugin `remotion`, regla `3d`). No hay skills oficiales de three.js ni de R3F.

**Aplicadas el 04/12/2026** a `bars3d` y `spin3d` (`map3d` sigue con la luz anterior, `classic`): esquema de 3 puntos (key cálida con sombra, relleno frío, contorno del color del canal), sombra de contacto bajo los objetos, barras con barniz, mancuerna de goma y cromo; cámara con punch-in (en `spin3d` al caer el objeto; en `bars3d` cuando termina de contar la barra ganadora o en `punchAt`), contrapicado suave en `spin3d`, órbita lenta y respiración, quieta los últimos 10 fotogramas. Comparación: `out/gym-es/demo-3d/antes-despues.mp4` (el «antes» es `demo-3d-antes.mp4`). Como el 3D ya se mueve, en esas escenas usa `cam {z0: 1.0, z1: 1.02}`.

## 3D de datos: `flow3d`, `scale3d`, `layers3d`, `gauge3d` (08/12/2026)

Cuatro elementos 3D modulares en `src/scenes3d/` (kit común en `kit3d.tsx`). Siempre cel-shaded (`look: "toon"` forzado: tonos planos y contorno negro), compatibles con `camMove` (`zoom-in`, `top-down`, `orbit`, `sweep`) y validados por `make.py` (`check_data3d`): los valores tienen que ser números reales y estar en rango. Cuentan como escenas 3D en las reglas de estilo visual. Todo se calcula a partir del fotograma (nada de `useFrame`): `@react-three/drei` **no está instalado** y sus ayudas animadas (`Float`, `Sparkles`, `Trail`) van con el reloj de three.js, que no es exacto en Remotion; flotar, destellos y estelas están hechos a mano.

| Elemento | Para | Campos |
|---|---|---|
| `flow3d` | algo que circula: sangre, energía, corriente, dinero | `path` (`pipe`, `rise`, `zigzag`, `loop`) o `points` (3+ puntos `[x,y,z]`) + `closed`; `particle` (`sphere`, `cell`, `coin`, `spark`); `count` 8–40; `speed` (vueltas/s, 0.12); `speeds: [{at, v}]` (cambio de ritmo en una palabra); `color`; `tube: false` sin conducto; `from`, `to` (etiquetas de los extremos); `label` + `labelAt` (texto grande); `labels: [{text, u, at, dy}]` |
| `scale3d` | comparar 2 valores que «pesan» distinto | `left` / `right`: `{label, value, color?}`; `unit`, `dec`; `tiltAt` (palabra en que se inclina); `maxTilt` (16°); `weights: false` sin pesas |
| `layers3d` | enseñar el interior o las capas | `shape` (`slab` bloques, `disc` rodajas, `core` capas concéntricas con un cuarto cortado); `layers: [{label, color?, h?}]` (2–6, de abajo arriba o de fuera adentro); `splitAt`; `gap` (0.55) |
| `gauge3d` | porcentajes, ritmos, umbrales | `value`, `min` (0), `max` (100), `unit`, `dec`, `label`; `needleAt`; `values: [{at, v}]` (la aguja se mueve otra vez); `zones: [{to, color?, label?}]` (2–6, ascendentes; por defecto verde/amarillo/rojo) |

Comunes: `at`, `y` (850–1050), `h` (≤1300), `camMove` (obligatorio en gym/GTA), `cam: {target, dist, yaw, pitch, fov}`. Ejemplo: `{"k": "gauge3d", "at": 0, "y": 900, "h": 1000, "camMove": "top-down", "needleAt": "sube", "value": 170, "min": 60, "max": 200, "label": "PULSACIONES", "zones": [{"to": 120, "label": "SUAVE"}, {"to": 160, "label": "DURO"}, {"to": 200, "label": "MÁXIMO"}]}`.

## Briefing creativo: `tools/preparar_briefing.py` (08/12/2026)

`python tools/preparar_briefing.py` escribe `out/briefing_hoy.json` sin LLM (ahorra tokens y fuerza variedad). Lee los últimos 30 `guion.json` de cada canal y las métricas locales del Centro de control (`SS_ESTADO` para otra ruta) y, para cada uno de los 2 vídeos diarios de cada canal activo, asigna área temática (distinta de los últimos 4 vídeos y del otro vídeo del día), tipo de gancho, tono (mejor % visto; 1 de cada 4 en exploración) y una combinación de elementos 3D + `camMove` y 2D que no repite secuencias recientes. Es determinista para una misma fecha. `--fecha AAAA-MM-DD` y `--canales a,b` para probar.

## Repositorio público y GitHub (08/12/2026)

El proyecto es un repositorio git **público**. `.gitignore` funciona como lista blanca: solo suben `tools/`, `src/`, `channels/`, `README.md`, `RUTINA-DIARIA.md`, `.github/` y `package*.json`. Nunca suben `.env*`, `*secret*`, `*token*`, `*credential*`, `chrome*`, `cookies*`, `historial.md`, `registro/`, `out/`, `videos/`, `public/`, `node_modules/`, copias `.bak*`, `privado/`, scripts de un día (`tools/_*`) ni el modelo `tools/modelos/`.

- **`privado/`** (no se sube): `RUTINA-PRIVADA.md` (rutas reales, IDs de canal, notas de cuentas, instrucciones de campañas), `cuentas.json` (bloque `youtube` de cada canal, que ya no está en `channels/*.json`; lo lee `tools/clipshort.py`) y `patrones.txt` (expresiones con datos personales que el guardián busca sin revelarlas).
- **`tools/check_publico.py`**: guardián. Revisa lo que git subiría (rutas prohibidas, archivos > 5 MB, rutas de usuario, correos, IDs de canal, claves de Google/GitHub/ElevenLabs, tokens OAuth, claves privadas, `api_key = "..."` y los patrones de `privado/patrones.txt`). La rutina lo ejecuta antes de cada commit; la CI también.
- **`tools/ci_validar.py`** + `tools/ci_guiones/`: comprueba que las reglas de `make.py` siguen funcionando (`ok-*` deben pasar, `mal-*` deben fallar con su error).
- **`.github/workflows/ci-validacion.yml`**: en cada cambio de `tools/`, `src/` o `channels/`: guardián, reglas de `make.py`, briefing de prueba y bundle de Remotion. Sin secretos, permisos de solo lectura.
- **`.github/workflows/pre-rutina.yml`**: cada día a las 20:30 UTC (21:30 en Madrid en invierno) valida la rama principal antes de la rutina. No sube artefactos ni escribe en el repo (los logs de un repo público son visibles). Las analíticas se siguen leyendo en local; si algún día se quieren en la nube, se configuran **solo como GitHub Secrets** `YT_CLIENT_ID`, `YT_CLIENT_SECRET` y `YT_REFRESH_TOKEN` (OAuth de solo lectura, scope `yt-analytics.readonly`) y la variable de repositorio `ANALITICAS_NUBE = true`.
- La rutina de las 22:00 hace `git pull --rebase` al empezar y, al terminar, `check_publico.py` → `git add -A` → `git commit` → `git push` (ver RUTINA-DIARIA.md, Paso 8). Nunca `git add -f` ni `push --force`.

## Render y disco (02/12/2026)

Antes cada render dejaba en `%TEMP%` una carpeta `remotion-webpack-bundle-*` con una copia entera de `public/` y de las voces de vídeos anteriores, y el disco se llenaba. Ahora (`tools/render.mjs` + `render_node()` en `tools/make.py`, que usan también `brand.py` y `clipshort.py`):

- **Un solo `bundle()` por ejecución.** Todos los renders de esa ejecución reutilizan el mismo `serveUrl`. Para varios trabajos con un solo bundle: `node tools/render.mjs batch jobs.json` con `[{mode, props, out, frames}, ...]`.
- **`public/` mínimo:** cada bundle lleva solo `sfx/` y los archivos que el guion usa de verdad (su voz y su música, y las capturas de GTA que salgan), enlazados sin copiar. Sin mapas de depuración. Un bundle pesa ~20 MB (antes, cientos), casi todo el código de Remotion.
- **Borrado garantizado:** el bundle va a `%TEMP%\ss\_bundles\<id>` y el `public/` mínimo a `%TEMP%\ss\_pub\<id>`. Los dos se borran al terminar, también si hay un error (`try/finally` en Node y en Python) o con Ctrl+C. El MP4 intermedio también se borra.
- **Barrido de restos:** cada `make.py` borra los `remotion-webpack-bundle-*`, `_bundles` y `_pub` de más de 3 horas (restos de ejecuciones cortadas a la fuerza) y las voces de otros vídeos en `%TEMP%\ss\public\_build` de más de un día. No toca nada reciente, así que no rompe un render que esté en marcha en otra tarea.
- No hace falta limpiar nada a mano. Si alguna vez quedara algo, se puede borrar sin miedo `%TEMP%\remotion-webpack-bundle-*`.

## Canales

| Canal | Idioma | Mascota | Voz gratuita (Edge) |
|---|---|---|---|
| `gym-es` | español | `gym` (musculado, cinta en la cabeza) | es-ES-AlvaroNeural |
| `gym-en` | inglés | `gym` | en-US-AndrewMultilingualNeural |
| `gta-es` | español | `gta` (personaje original de barrio: camiseta ancha sin mangas, vaqueros, zapatillas, cadena, gorra, pelo corto; flag `street`) | es-ES-AlvaroNeural |
| `gta-en` | inglés | `gta` | en-US-AndrewMultilingualNeural (+15 %, la misma que gym-en) |
| `stories-es` | español | ninguna (personajes 3D `person` dentro de cada historia) | es-MX-JorgeNeural (−4 %, narrador documental). **Activo desde el 05/12/2026**: Historias en 3D, 2 vídeos al día; pausa de subida terminada el 06/12/2026 |
| `stories-en` | inglés | ninguna | en-GB-RyanNeural (−2 %). **Activo desde el 05/12/2026**: Stories in 3D, 2 vídeos al día; pausa de subida terminada el 06/12/2026 |

Los nombres de canal de `channels/*.json` son provisionales hasta la Fase 2.

## Canal de micro-historias en 3D: `stories-es` / `stories-en` (stories-es activo desde el 05/12/2026)

**`stories-es` está activo en producción desde el 05/12/2026:** canal de YouTube **Historias en 3D**, conectado al Centro de control (credenciales fuera del repo) y en la rutina de las 22:00 con **2 vídeos al día** (RUTINA-DIARIA.md; la pausa de subida terminó el 06/12/2026). Se sube como los demás canales: con Claude in Chrome en YouTube Studio. Primer vídeo: `videos/stories-es/001-puente-que-crece` (antes `piloto-puente`), programado el 06/12/2026 a las 21:00. **`stories-en` también está activo desde el 05/12/2026:** canal **Stories in 3D**, las mismas historias reescritas para EE. UU., 2 vídeos al día. Historias reales de ingeniería o física contadas al 100 % dentro de escenas 3D cel-shaded (ToonStage), con muñecos 3D minimalistas que interactúan con objetos físicos.

**Marca de Historias en 3D y Stories in 3D (06/12/2026):** foto de perfil y banner hechos con el mismo motor 3D de los vídeos: `python tools/brand.py stories-es` (o `stories-en`). El bloque `brand` de `channels/stories-*.json` lleva `scenes3d` (elementos `story3d` con nombre: ingeniero con casco, puente, torre inclinada y avión) y `art` (cuál es la foto y cuáles los 3 paneles del banner); `brand.py` los renderiza a tamaño completo y `src/Brand.tsx` monta la foto (800×800) y el banner (2560×1440, texto en la zona segura). Salen en `out/stories-*/marca/` con `canal.md` (descripción y palabras clave).

- **Configuración** (`channels/stories-*.json`): fondo azul noche limpio (`#0B1524` / `#18304F`), naranja `#FF8A1F` y amarillo `#FFD23F` para lo importante, música `chill` a 88 BPM, sin mascota 2D (`"mascot": "none"`). `"format"` del canal: 45–55 s, 4–6 escenas, todo 3D, look toon.
- **Estructura de un vídeo:** 4–6 escenas `motion`, cada una con **un** elemento `story3d` (8–11 s cada una), que se pueden encadenar como un plano continuo (el mismo decorado con otra cámara). Gancho con una pregunta o una cifra sorprendente → el porqué físico con números reales → qué pasaría sin la solución → la solución → cierre que vuelve al encuadre del principio para el bucle. Solo se admite además un `title` 2D; los textos van como etiquetas 3D (`labels`).
- **Reglas permanentes del canal (05/12/2026, motor v2):**
  - **Nada se repite entre vídeos consecutivos:** ni la misma atmósfera dominante ni los mismos objetos principales (si el último fue un puente con `deck` y `sunset-warm`, el siguiente no lleva ni puente ni atardecer). Antes de escribir un guion, mira el anterior del mismo canal.
  - **Los primeros 3 s abren siempre con un conflicto o una paradoja visual** que el 3D ya está enseñando (algo que crece, se dobla, falla o desafía lo esperado), nunca con un dato neutro.
  - **Las etiquetas flotantes solo llevan datos numéricos o unidades clave** (`+48 CM`, `-5 °C`, `0,012 MM`; como mucho un concepto corto que no se diga en voz), nunca duplican los subtítulos.
- **Gancho (primeros 3 s):** nunca empieza con un dato neutro y descriptivo («Este puente mide X»). Entra directo a la paradoja, el conflicto o el fallo visual («Este puente de acero crece casi medio metro cada verano… y no se rompe») y el 3D lo enseña desde el primer segundo; las cifras de contexto («mide un kilómetro») van en la escena 2.
- **Etiquetas 3D:** solo cifras, unidades o conceptos clave (`+48 CM`, `-5 °C`, `SIN JUNTA`); nunca repiten palabras que ya salen en los subtítulos. Van en una píldora oscura semitransparente con borde fino (por defecto; `"pill": false` para quitarla) y además se apartan solas de las zonas de la interfaz.
- **Día y noche coherentes:** si la escena tiene sol o habla de calor o verano, cielo de día (`"sky": "day"` o `"warm"`), nunca un sol sobre fondo de estrellas.
- **Sin choques:** un vehículo nunca cruza a un muñeco: va por el otro carril (el más lejano a la cámara) y se para antes de llegar a su altura.
- **Guion:** cada frase describe lo que se ve pasar en 3D; las cifras, con fuente en `sources`. Si algo se exagera para que se vea (una dilatación de milímetros), pon la etiqueta «(EXAGERADO)».
- **make.py** para con «ERROR de colocación» si: hay menos de 4 o más de 6 escenas; una escena no es `motion` con un único elemento 3D; un 3D que no sea `story3d` va sin `"look": "toon"`; hay `peek`, `actor` u otros elementos 2D; un objeto, una cara, una pose, un accesorio, un `sky`, una `atmosphere` o un `sfx` no existen; hay un `sun` con una atmósfera que no sea `day-sky` o `sunset-warm` (p. ej. `night-sky`); **la franja que barre un vehículo (`car`, `train`, `plane`) o un `block` con `move` cruza a un muñeco o pasa a menos de 0,25 de él** (se comprueba en el plano del suelo con la huella de cada pieza y su escala; un avión que vuela por encima no cuenta); un `sfx` pasa de volumen 0,35; una etiqueta sin cifras ni símbolos (°, %, ×, =, +) repite palabras de la locución; una etiqueta no tiene `text` y `pos`; falta `cam`; o se usa `story3d` en gym o GTA. Avisa si el vídeo se sale de 45–55 s.

### story3d v2: escenarios, planos, personajes y modelos (08/12/2026)

Para que los vídeos de stories no parezcan todos iguales (mismo suelo vacío, muñecos quietos, cámara frontal), sin perder el estilo toon ni la velocidad de render en CPU:

| Campo (en el `story3d`) | Valores | Qué hace |
|---|---|---|
| `escenario` | `exterior`, `interior`, `blueprint`, `macro` | Decorado alrededor de la historia (`src/scenes3d/StorySets.tsx`), con su atmósfera y suelo por defecto: `exterior` = colinas en el horizonte, árboles toon y nubes que se mueven (`day-sky`, césped); `interior` = rincón de laboratorio u oficina con pared, ventana, pared lateral parcial, mesa con monitor, estantería y lámpara (`lab-clean`, losas); `blueprint` = mesa de planos azul oscuro con cuadrícula técnica, marco, cajetín, planos enrollados y escuadra (`studio-dark`); `macro` = piedras y briznas de hierba delante y cámara a ras de suelo (`sunset-warm`, arena). El centro (\|x\|, \|z\| < 4) queda libre para la historia. |
| `plano` | `general`, `detalle`, `contrapicado`, `travelling` | Tipo de plano sobre las claves de `cam` (`src/scenes3d/storyV2.ts`): `general` = 1,3 × distancia y más alto; `detalle` = 0,62 × distancia y lente más cerrada; `contrapicado` = ojo a 0,45 del suelo mirando hacia arriba; `travelling` = la cámara se desliza de lado durante la escena (objetivo x −0,8 → +0,8, giro ±14°). `macro` pone además el ojo a 0,18 del suelo. make.py usa las mismas fórmulas para comprobar que ningún muñeco queda cortado. |
| `despiece` | `[{at, v: 0..1}]` | Las piezas se separan hacia arriba como una maqueta desmontable (pensado para `blueprint`); las personas, flechas y soles no se mueven. |

- **`person`**: `rol` = `ingeniero` (casco y chaleco reflectante), `cientifico` (bata y gafas), `piloto` (gorra, galones y corbata) o `civil` (gorra y mochila); pone el `gear` si no se da. Poses nuevas `neutral`, `pensando` (cara concentrada y cabeza ladeada), `sorprendido` (brazos arriba y cara de sorpresa), `senalando` y `caminando` (anda sin moverse del sitio), además de las de antes. Siempre vivos: balanceo, cabeza que se mueve y un saltito en cada cambio de pose.
- **`model`**: `{"type": "model", "src": "models/<nombre>.glb", "height": 1.6, "length": 4, "foot": [4, 1.2, 1.5], "fallback": "block"}`. Carga un `.glb` ligero de `public/models/` con `GLTFLoader` (`src/scenes3d/StoryModel.tsx`). `Story3D` precarga los modelos de la escena antes de montar el 3D, porque al renderizar `@remotion/three` solo dibuja al cambiar de fotograma; sin la precarga, un modelo que llega tarde no salía en ese fotograma. El modelo se centra, se apoya en el suelo y se gira para que su lado largo quede en el eje x (como `car`, `train` y `plane`; con `rot` 180 se le da la vuelta). Se escala a `height` o, si lleva `length`, a ese tamaño en su lado más largo (barcos, aviones, cohetes tumbados). Con `foot` [largo, ancho, alto] o `length`, la cámara se aleja para que quepa entero (`"fit": false` lo desactiva). make.py lo mete en el control de choques con personas con esa huella (sin `foot` ni `length`, la del `fallback`; quieto, con su rectángulo girado). Si el archivo falta o está roto, dibuja la pieza de `fallback` (`block`, `pier`, `car`, `train`, `plane` o `none`). `public/` no se sube a git. Licencias en `public/models/_fuentes.txt` (`archivo | autor | licencia | URL`): make.py avisa si un `.glb` usado no está apuntado o si es CC-BY y el `post.md` no nombra al autor, y para con «ERROR» si la licencia no es CC0 ni CC-BY (NC o ND no valen). Antes de usar un modelo: < 2 MB y sin compresión Draco.
- **Reglas (make.py):** cada `story3d` necesita `escenario` y `plano` válidos, y cada vídeo combina **al menos 2 escenarios y 3 tipos de plano**. El briefing (`tools/preparar_briefing.py`) propone el orden de escenarios y planos, el reparto y las poses de cada vídeo de stories.

### Elemento `story3d` (`src/scenes3d/StoryProps.tsx`)

Siempre en toon (lo fuerza el elemento) y a pantalla completa (`y` 960, `h` 1920). Todo con `spring()`/`interpolate()`, sin `useFrame`.

| Campo | Qué hace |
|---|---|
| `cam` | Fotogramas clave de cámara: `[{at, target, dist, yaw, pitch, fov, dur}]`; cada uno se mezcla suavemente desde el anterior. Encima, una órbita lenta constante (`orbit`, grados/s, 2,5 por defecto; 0 para que la última escena acabe quieta en el encuadre del gancho) y una respiración |
| `ground` | `floor` (suelo azul con rejilla), `water` (agua con oleaje suave) o `none`; `groundY` |
| `objs` | Objetos: `type`, `pos`, `move [{at, v: [x,y,z], dur}]`, `rot`/`rots`, `tilt`/`tilts` (05/12: inclinación lateral en grados sobre la base, positivo = hacia −x; p. ej. la torre de Pisa o un avión que cae de morro), `scale`, `at` (aparece con un salto), `out`, `fit` (06/12, solo `plane`/`train`: `false` para un primer plano a propósito; ver «Encuadre») |
| `labels` | Etiquetas `[{text, pos, at, out, size, color: accent/accent2/text/#hex, font: title/body, pill}]` (píldora oscura por defecto). **Gestor anti-solapamiento (v2):** si una etiqueta entra donde todavía está otra (se comprueba con la cámara de ese momento), la anterior sale con un fundido rápido de 6 fotogramas y la nueva no entra hasta que la anterior ha desaparecido del todo (2 fotogramas de hueco); no hace falta poner `out` a mano para encadenarlas. Las etiquetas en sitios distintos conviven. Se desvanecen solas cerca de los botones, la barra de arriba y los subtítulos. **Flechas (06/12):** si una `arrow` visible cruzaría por delante o por detrás de una píldora activa, la etiqueta se coloca una vez, para toda su vida, en el primer hueco libre: más arriba, más abajo o a un lado, siempre dentro de la zona segura |
| `atmosphere` | **Atmósfera (motor v2, 05/12):** 4 presets oficiales que cambian el fondo, la niebla, el suelo, el agua y las tres luces: `day-sky` (cielo azul de día), `sunset-warm` (tarde de verano, horizonte dorado y luz cálida), `night-sky` (fondo nocturno del canal con estrellas), `lab-clean` (estudio blanco limpio, para experimentos y medidas) y, desde el 05/12, `studio-dark` (estudio oscuro azul pizarra con luz de contorno fría, para objetos CLAROS: avión blanco, piedra o chapa pálidas). **Regla de contraste (usuario, 05/12/2026):** si el objeto principal es claro, el fondo va oscuro; make.py para si un `plane` o un `block` grande y claro está sobre `lab-clean`. Acepta fotogramas clave con fundido: `[{v: "day-sky"}, {at: "calor", v: "sunset-warm"}]`. Si no se pone: `day-sky` con `sun`, si no `night-sky`. También da el calor por defecto del termómetro |
| `sky` | (v1, se mantiene por compatibilidad; en guiones nuevos usa `atmosphere`) Cielo y luz según la hora: `night` (fondo del canal con estrellas), `day` (azul claro), `warm` (verano: azul que acaba en dorado, luz principal cálida), `cold` (invierno: azul pálido, luz fría), `sunset`. También por fotogramas clave con fundido: `[{v: "day"}, {at: "frío", v: "cold"}, {at: "calor", v: "warm"}]`. Cambia el degradado de fondo, la niebla (= color del horizonte), el suelo, el agua y las tres luces. Si no se pone: `day` cuando la escena tiene un `sun`, si no `night` |
| `sfx` | Efectos suaves bajo la voz (05/12): `[{at, kind: whoosh/boom/tick/pop, vol}]` (0,2 por defecto, máximo 0,35). Cada fotograma clave de cámara con `at` lleva además un whoosh a 0,13 (`"camSfx": false` lo quita; `"sfx": false` en una clave de cámara, solo esa). Sonidos de `public/sfx/` (sintetizados aquí, sin derechos de terceros). Uso: `boom` cuando algo se dobla o se rompe, `tick` en cambios de temperatura o encajes, `pop` cuando sale una cifra |
| `shadow`, `fog` | Tamaño de la zona de sombras (14) y niebla `[cerca, lejos]` (por defecto `[30, 85]` desde el 05/12) |
| `surface` | **Suelo con textura (05/12):** `grid` (rejilla, por defecto en `lab-clean` y `night-sky`), `grass` (césped con franjas de corte, por defecto al aire libre de día o al atardecer), `paving` (losas), `sand` (arena) o `concrete` |
| `toonBands`, `toonSat` | Contraste del toon (05/12): tonos de sombra/medio/luz (`[55, 150, 255]` en story3d, más sombra que el `[80, 165, 255]` del resto) y saturación (×1,18) |

**Encuadre (regla del usuario, 06/12/2026):**
- **Personajes enteros:** `make.py` proyecta cada `person` con la cámara de la escena (en cada fotograma clave de cámara y de movimiento, ordenados por la palabra de su `at`) y para con «ERROR de colocación» si queda medio cortado por un borde lateral (más allá de ±0,84 del ancho, donde empiezan el margen y los botones de YouTube) o si nunca entra entero en cuadro. En la práctica: a |x| ≤ 1,2 del `target` de la cámara, o la cámara más abierta.
- **Vehículos largos enteros:** el motor proyecta la caja de cada `plane` y `train` (girada e inclinada como el objeto) y aleja la cámara lo justo para que quepa dentro de ±0,9 del ancho; el ajuste entra suave a medida que el vehículo llega al centro. `"fit": false` en el objeto lo desactiva para un primer plano buscado.
- **Sol:** si la punta de sus rayos queda por encima de y 300 de la pantalla (barra de progreso y barra de arriba), el motor lo baja en 3D lo justo, fotograma a fotograma.
- **Fuselaje liso:** el `plane` usa por defecto la textura `skin` (vetas muy suaves, sin juntas ni remaches) y una malla más fina (48 lados), así el toon no dibuja bandas verticales tipo acordeón.

**Texturas (05/12/2026, `src/scenes3d/storyTextures.ts`):** cada pieza puede llevar `"texture"`: `concrete`, `stone` (sillares con juntas), `metal` (chapa con vetas, juntas y remaches), `skin` (06/12: fuselaje pintado liso), `asphalt`, `soil`, `lead`, `grass`, `paving`, `sand`, `water` o `none`. Se dibujan por código con semilla fija (no se descarga nada y cada render sale igual), casi blancas para que el `color` de la pieza las tiña. Por defecto: `block` y `pier` → `concrete`, `deck` → `asphalt`, `joint` y las alas del `plane` → `metal`, fuselaje del `plane` → `skin` (06/12; vetas de morro a cola); el agua (`ground: water`) lleva ondas que se desplazan. make.py para si una textura o un `surface` no existen.

Piezas del kit (`type`):
- `person`: muñeco cápsula con cara (`face`/`faces`: `happy`, `surprised`, `worried`, `focused`), poses (`pose`/`poses`: `idle`, `point`, `raise`, `cheer`, `think`, `shrug`, `hold`), `gear` (`helmet` ingeniero, `coat` bata, `pilot`, `none`) y `color`. Si se mueve con `move`, camina.
- Estructuras: `block` (caja que se dilata con `expand`/`grow`/`anchor` y se rompe en dos con `crack`), `deck` (tablero de puente por segmentos: `expand`, `buckle` con `amp`, `crack`, líneas de carril), `pier` (pila), `joint` (junta de dilatación de peine con `gap` 0 cerrada → 1 abierta).
- Física y escala: `arrow` (flecha de fuerza o presión: `dir`, `len`, `color`, late sola), `balance` (balanza con pesos `left`/`right` que se inclina), `ruler` (regla con marcas), `thermo`, `sun`.
- `thermo` (v2): tubo de cristal con una **columna interior roja/naranja que siempre sube y baja suavemente** con el valor térmico de la escena. El valor sale de `temperature` (°C en fotogramas clave, `range` [-10, 40] por defecto), de `level`/`fill` (0–1) o, si no hay claves, del calor de la atmósfera. El color va de naranja (frío) a rojo (calor); con `color` se fija uno.
- Vehículos esquemáticos: `car`, `train` (las ruedas giran con `move`), `plane` (`windows`: `round` o `square`).

**Encuadre en vertical:** el plano es estrecho (con `dist` 10 solo caben ~4 unidades de ancho). Compón en profundidad (el puente visto en diagonal, las cosas unas detrás de otras) y deja los muñecos a los lados, no abajo en el centro (ahí van los subtítulos).

**Primer vídeo (antes piloto):** `videos/stories-es/001-puente-que-crece` → `out/stories-es/001-puente-que-crece/001-puente-que-crece.mp4`: por qué los puentes de acero tienen «dientes de metal» (dilatación del acero, 12×10⁻⁶ /°C, Eurocódigo 3). 5 escenas, 46,4 s, render ~100 s. Pulido el 05/12: gancho directo a la paradoja, cielo de verano (y frío → calor en la escena de la junta), etiquetas en píldora solo con cifras, coche por el carril libre sin cruzarse con el ingeniero y SFX suaves (whoosh en la cámara, boom cuando el tablero se dobla, tick en la junta). Motor v2 (05/12): atmósferas `sunset-warm` → `lab-clean` → `day-sky` → `day-sky`→`sunset-warm` → `sunset-warm`, termómetros con columna roja por `temperature` (-5 → 35 °C) y relevo limpio de etiquetas («1 KM» → «0,012 MM» en el 0:11).

## Rutina diaria (22:00)

La tarea programada "Shorts Studio: vídeos del día" sigue [RUTINA-DIARIA.md](RUTINA-DIARIA.md). Cada noche:

1. Busca y verifica los temas.
2. Escribe los guiones: **2 vídeos por canal** (regla del usuario, 05/12/2026) en gym-es, gym-en, gta-es, gta-en, stories-es y stories-en, con tema, ángulo, formato, escenarios y (en stories) atmósfera distintos entre los 2 del mismo canal.
3. Renderiza los vídeos con la voz gratuita.
4. Prepara los textos para publicar.
5. Los sube con Claude in Chrome en YouTube Studio y los **publica al momento** (desde el 08/12/2026; antes se programaban en dos franjas del día siguiente). Si YouTube bloquea por el límite diario, quedan como `PENDIENTE DE SUBIR`.
6. Deja el resumen en `out/pendientes/AAAA-MM-DD.md`.

Cada vídeo hecho se apunta en [historial.md](historial.md) para no repetir temas.

**Pausa de stories terminada el 06/12/2026:** ese día se programaron stories-es 001 y 002 y stories-en 002 y 003. `stories-es/003-torre-que-salvaron-quitando` quedó pendiente por el límite diario de subida de Historias en 3D y se subió el 07/12/2026 (programado 07/12 21:00).

**Subidas y cuota:** se suben desde YouTube Studio (web), no con la API de YouTube, así que no gastan cuota de Google Cloud. El único cliente OAuth (del Centro de control, fuera de este repositorio) es de solo lectura (estadísticas y comentarios); en `tools/` no hay scripts de subida ni credenciales. El límite real es el **límite diario de subida de YouTube por canal**.

## Reglas
- Fuera de la rutina diaria (que sube y programa sola), no se sube nada a YouTube ni se gastan créditos de APIs sin confirmación.
- Contenido de gym: cada dato con su estudio verificado en `sources`.
- GTA 6: solo animación original, nada de imágenes, logos ni clips de Rockstar. Excepción (usuario, 02/12/2026): en los canales de GTA, de vez en cuando, una captura OFICIAL de Rockstar de `public/gta/` (descargadas de rockstargames.com/VI/media/screenshots; fuentes en `public/gta/_fuentes.txt`). Úsala cada vez que el vídeo hable de algo que tenga captura (un personaje, un lugar, una zona de Leonida) y aporte (usuario, 02/12/2026: «cada vez que se hable de algo de lo que se pueda poner imágenes y lo consideres necesario, ponlo»); máximo 3 escenas con captura por vídeo para que la animación siga siendo lo principal, siempre en una escena `motion` con `"photo": "gta/<archivo>.jpg"` (opcional `photoY`, por defecto 860) y animación encima (`title` arriba), que ya pone el crédito «Imagen/Image: Rockstar Games». Nada de tráileres, cinemáticas, logos, música ni spoilers de la historia; la imagen tiene que encajar con lo que se dice. make.py para con «ERROR de colocación» si hay más de 3, si es un canal de gym o si el archivo no existe. Si YouTube Studio muestra alguna reclamación por esa imagen, deja de usarlas y avísalo.
