# Rutina diaria de Shorts (22:00)

Instrucciones completas para la tarea programada `shorts-studio-rutina-diaria` (pasos 0–5, 7 y 8). El paso 6, campañas y clips, lo hace la tarea `clips-campanas-diario` a las 13:00. Cada ejecución empieza de cero: lee este archivo entero, `README.md` y `historial.md` antes de hacer nada.

Proyecto: la carpeta de este archivo. Las rutas reales, los IDs de canal y las notas de cuentas están en `privado/RUTINA-PRIVADA.md` (en `.gitignore`, nunca se sube): **léelo también al empezar**.
Idioma para hablar con el usuario: español.

## Reglas que no se rompen

- **Sube a YouTube cada vídeo terminado y revisado de esta ejecución y publícalo al momento (regla del usuario, 08/12/2026; sustituye a la de programar en dos franjas del 05/12/2026).** En cuanto un vídeo pasa los pasos 3 y 4, se sube y se publica con visibilidad **Pública**, sin programarlo para más tarde. No lo dejes en privado ni oculto, y no pidas confirmación. Si YouTube Studio bloquea la subida por el límite diario, déjalo como `PENDIENTE DE SUBIR` con el motivo y anótalo en el resumen. Solo se sube a su canal de YouTube: ninguna otra web. Sigue el paso 5.
- **Nunca uses ElevenLabs** (`--voz elevenlabs --gastar`). Solo la voz gratuita de Edge.
- **GTA 6:** solo animación original del proyecto. Nada de imágenes, logos, capturas, clips ni música de Rockstar. Única excepción: los clips de campañas del paso 6 (gameplay de GTA VI con el streamer en pantalla).
  - Excepción (usuario, 02/12/2026): en los canales de GTA, de vez en cuando, una captura OFICIAL de Rockstar de `public/gta/` (descargadas de rockstargames.com/VI/media/screenshots; fuentes en `public/gta/_fuentes.txt`). Úsala cada vez que el vídeo hable de algo que tenga captura (un personaje, un lugar, una zona de Leonida) y aporte (usuario, 02/12/2026: «cada vez que se hable de algo de lo que se pueda poner imágenes y lo consideres necesario, ponlo»); máximo 3 escenas con captura por vídeo para que la animación siga siendo lo principal, siempre en una escena `motion` con `"photo": "gta/<archivo>.jpg"` (opcional `photoY`, por defecto 860) y animación encima (`title` arriba), que ya pone el crédito «Imagen/Image: Rockstar Games». Nada de tráileres, cinemáticas, logos, música ni spoilers de la historia; la imagen tiene que encajar con lo que se dice. make.py para con «ERROR de colocación» si hay más de 3, si es un canal de gym o si el archivo no existe. Si YouTube Studio muestra alguna reclamación por esa imagen, deja de usarlas y avísalo.
- **Streamers y creadores (en los 4 canales de YouTube):** no uses sus clips ni dibujes caricaturas de ellos. Se cuenta lo que pasó con nuestros personajes; su nombre puede salir en un cartel. Si citas una frase suya, que sea corta, literal y de una fuente comprobable.
- **Solo datos verificados.**
  - GTA: confirmado por Rockstar o por al menos 2 medios fiables (IGN, Eurogamer, GamesRadar, VGC, Kotaku, PC Gamer, The Verge, Dexerto, Push Square, 3DJuegos, Vandal, MeriStation...).
  - Rumores, filtraciones sin confirmar y "trucos" que solo aparecen en un vídeo o un post: **no**.
  - Si un truco circula mucho pero no está confirmado, puede ser tema solo si el vídeo dice claramente que es un rumor y lo comprueba con fuentes. Ante la duda, descártalo.
  - Gym: cada dato con su estudio. Lee el resumen o el texto completo (PubMed / PMC) y comprueba muestra, dosis, duración y resultado. Nada de "estudios dicen" sin cita.
- **No borres nada** del proyecto ni de `out/`. Los archivos intermedios van a `%TEMP%` (make.py ya lo hace).
- Si un día no encuentras suficiente material verificable, **haz menos vídeos** y explícalo en el resumen. Mejor uno menos que uno falso.

## Cuántos vídeos

**2 vídeos por canal y ejecución en todos los canales (regla del usuario, 05/12/2026).** Sustituye a la tabla anterior (GTA bajaba a 1 desde el 11/12 y stories-es iba a 1 cada 2 días).

| Canal | Vídeos por ejecución | Estado |
|---|---|---|
| gym-es | 2 | activo |
| gym-en | 2 (mismos temas que gym-es, adaptados) | activo |
| gta-es | 2 | activo |
| gta-en | 2 (mismos temas que gta-es, adaptados) | activo |
| stories-es | 2 | activo (ver nota de stories abajo) |
| stories-en | 2 (mismas historias que stories-es, adaptadas) | activo (canal creado el 05/12/2026, ver abajo) |

**Los 2 vídeos de un mismo canal y día son distintos en todo:** tema, ángulo, formato, escenarios (`env`) y, en stories, atmósfera (`atmosphere`) y objetos principales. En gym, de áreas distintas (por ejemplo, uno de entrenamiento y otro de nutrición o descanso), cada uno con su estudio verificado. En GTA, dos noticias o ángulos distintos. Tampoco repiten nada del último vídeo del canal. Si no hay material verificable para los dos, haz uno y explícalo en el resumen: mejor uno menos que uno falso.

**Pausa de stories terminada el 2026-12-06.** Ese día se subieron y programaron los pendientes: stories-en `002-corner-that-broke-jets` (06/12 12:00 Nueva York) y `003-pisa-saved-by-digging` (06/12 19:00 Nueva York); stories-es `001-puente-que-crece` (06/12 21:00 Madrid) y `002-esquina-que-tumbo-aviones` (07/12 14:00 Madrid). Al intentar el tercero, Historias en 3D dio «Límite diario de subida alcanzado» (verificación por teléfono o esperar 24 h).
- **Desde la ejecución del 07/12/2026:** 2 vídeos nuevos al día en cada canal de stories. `003-torre-que-salvaron-quitando` se subió el 07/12/2026 (programado 07/12 21:00 Madrid, https://youtube.com/shorts/yHa-f00KjUY), así que ya no hay pendientes de stories-es.
- Si YouTube vuelve a decir «Límite diario de subida alcanzado» o pide verificación, no la hagas: deja los vídeos de stories como `PENDIENTE DE SUBIR`, no hagas más vídeos nuevos de ese canal hasta que se suban y avisa en el resumen.
- **stories-en ya tiene canal (creado el 05/12/2026): Stories in 3D.** 2 vídeos al día, que son las mismas historias de stories-es reescritas para EE. UU. (voz en-GB-RyanNeural del canal, unidades imperiales entre paréntesis si ayudan). Al ser un canal nuevo, puede pedir la misma verificación por teléfono que Historias en 3D: no la hagas, deja los vídeos `PENDIENTE DE SUBIR` y avisa. La rutina nunca crea canales.

**Cada ejecución hace la cantidad completa (regla del usuario, 26/11/2026)**, aunque ese día ya se haya ejecutado la tarea y haya vídeos de hoy en `historial.md`. No des el día por hecho: haz vídeos nuevos con temas distintos a los ya publicados. Si ya existe `out/pendientes/AAAA-MM-DD.md`, añade una sección nueva sin borrar nada. Lo mismo vale para el paso 6: cada ejecución de la tarea de las 13:00 hace hasta 5 clips nuevos.

El inglés **no es una traducción literal**: reescribe el guion para que suene natural a un nativo de EE. UU., con sus propias expresiones y unidades si hace falta.

## Paso 0a · Sincronizar con GitHub y leer el briefing (08/12/2026)

El proyecto es un **repositorio git PÚBLICO**. Al empezar, antes que nada:

1. `git pull --rebase` en la carpeta del proyecto. Si hay conflictos o falla, **no fuerces nada** (`git rebase --abort`), sigue con la copia local y dilo en el resumen. Si el repo no tiene remoto todavía, sáltalo.
2. `python tools/preparar_briefing.py` (con `PYTHONIOENCODING=utf-8`) y **lee `out/briefing_hoy.json`**. Lo calcula sin LLM a partir de los últimos 30 guiones de cada canal y de las métricas locales:
   - `area`: área temática de cada uno de los 2 vídeos del canal (distinta de los últimos 4 vídeos y entre los 2 de hoy). Elige el tema del Paso 1 dentro de esa área.
   - `gancho.tipo` / `gancho.como`: tipo de gancho de la primera frase (distinto de los 2 últimos y entre los 2 de hoy).
   - `tono` (`humor` / `mixto` / `estudio`): el de mejor % visto medio; si `exploracion` es `true` (1 de cada 4 vídeos), el tono con menos datos, para seguir aprendiendo.
   - `elementos3d` (con su `camMove`) y `elementos2d`: combinación visual propuesta, sin repetir la secuencia 3D de los vídeos recientes ni la del otro vídeo del día. Incluye los 3D de datos nuevos (`flow3d`, `scale3d`, `layers3d`, `gauge3d`). En stories, `base` recuerda que cada escena sigue llevando `story3d`.
   Síguelo salvo que el tema verificado no encaje (por ejemplo, no hay ningún dato real para un `gauge3d`): entonces cambia solo lo necesario y anótalo en el resumen. Las reglas de este archivo y las comprobaciones de `make.py` siguen mandando.

## Paso 0 · Mirar lo que ya se ha subido (regla del usuario, 24/11/2026)

Antes de elegir ningún tema, haz un repaso rápido de lo publicado y de lo que mejor funciona:

1. Ejecuta `python tools/rendimiento.py --actualizar` (con `PYTHONIOENCODING=utf-8`). Pide a YouTube las estadísticas con la API gratuita de solo lectura del Centro de control y reescribe la nota `Rendimiento de vídeos.md` de la bóveda. Si falla, usa las estadísticas guardadas y dilo en el resumen.
2. Lee esa nota y, si hace falta, `Historial de vídeos.md` en la bóveda de Obsidian (ruta en `privado/RUTINA-PRIVADA.md`).

**No repetir:**
- Nada de temas, estudios o ángulos que ya estén en los últimos 30 vídeos del canal. Si un tema se parece mucho a uno anterior (p. ej. otra vez proteína por comida), cámbialo.
- Varía el área: si los últimos 3 vídeos de gym fueron de proteína o nutrición, toca entrenamiento, descanso o curiosidades.
- No uses el mismo formato más de 3 veces seguidas en un canal, ni el mismo gancho o la misma estructura de chiste dos días seguidos.

**Elegir el tono según lo que le gusta al público.** Cada vídeo lleva en `guion.json` el campo `"tone"`:
- `"humor"`: solo humor. Una situación o sketch con un dato de fondo, sin mostrar el estudio en pantalla (en gym, el estudio sigue citado en la descripción);
- `"mixto"`: humor y estudio o datos (lo que se ha hecho hasta ahora);
- `"estudio"`: sobre todo el estudio, explicado con `trial`, `chart`, etc.

Cómo repartirlo en cada canal:
- Mira en la nota la tabla «Agrupado por tono». Fíjate sobre todo en el **% visto**, que depende más del vídeo que las vistas (las vistas de Shorts nuevos varían mucho por azar).
- Mientras un tono tenga menos de 5 vídeos con 48 h publicados, pruébalo: al menos 1 de cada 4 vídeos del canal va con ese tono. Ahora mismo no hay ningún vídeo de solo humor, así que empieza a probarlo.
- Cuando todos los tonos tengan 5 o más, haz unos 3 de cada 4 vídeos con el tono que gane (mejor % visto y vistas) y deja 1 de cada 4 para seguir probando los demás.
- Haz lo mismo con los formatos (`historia`, `mito`, `comparativa`): el reparto de abajo es el punto de partida, pero muévelo hacia lo que mejor funcione en cada canal.
- Los clips de streamers (`clip`) ya no se hacen en estos canales, aunque salgan arriba en la tabla.

**Estilo visual (regla del usuario, 04/12/2026): menos personajes y todo contado con animación.** Ampliado el 05/12/2026 (acabado opcional `toon`, la mascota puede entrar en una escena 3D) y **corregido el 06/12/2026: en gym y GTA, 2 o 3 escenas 3D clave por vídeo, no 4–6**, alternadas con `motion` 2D variadas y capturas oficiales (paso 2, punto 8). El 3D repetido en todos los vídeos les quitaba originalidad. el usuario: «quiero que no aparezcan tanto los personajes y que sea más visual todo lo que se cuenta con animaciones 3d que mantengan la atención de los usuarios». Desde el 04/12/2026, **todos los vídeos llevan `"style": "visual"`** en guion.json (reglas en el paso 2, punto 8; ejemplos: `videos/gta-es/demo-visual` y `videos/gym-es/demo-visual`).
- El experimento de personajes del 27/11/2026 (`todo` / `limitado`) **se cierra**: no hagas más vídeos `todo`. `rendimiento.py` sigue midiendo la columna «Personajes» (los vídeos visuales salen como `limitado`, con un % bajo).
- En el resumen de cada noche, compara el % visto medio de los vídeos visuales (desde el 05/12/2026) con el de los anteriores de cada canal.

Apunta en `out/pendientes/AAAA-MM-DD.md` qué tono y formato elegiste para cada vídeo, qué escenas 3D lleva y por qué, en una línea.

## Paso 1 · Elegir temas

### GTA 6 (temas de actualidad)
GTA VI sale el 19/11/2026 en PS5 y Xbox Series X|S. Si la ejecución es antes de esa fecha, los temas son de prelanzamiento: hora de salida por país, precarga, expectación y récords previos. Comprueba siempre la fecha real con una búsqueda, por si hay cambios. Busca con WebSearch (modo "extended" cuando haga falta) lo ocurrido en las **últimas 24–48 h**. Busca en español y en inglés, por ejemplo:
- récords (jugadores, ventas, visualizaciones, Twitch) y cifras oficiales;
- trucos útiles confirmados, secretos, easter eggs, guiños a juegos anteriores;
- fallos o momentos virales;
- reacciones destacadas de streamers y creadores grandes;
- detalles del mapa, personajes (Jason y Lucia), vehículos, armas, misiones, comparativas con GTA V;
- novedades oficiales de Rockstar (actualizaciones, parches, GTA Online).

Elige los **2 temas con más gancho**:
- una cifra brutal o una sorpresa;
- un "no sabías que…";
- un antes y después;
- algo que haga comentar.

Evita temas que ya estén en `historial.md`.

**Spoilers de la historia:** no los cuentes en el gancho ni en el título. Si el tema los necesita, avisa al principio ("sin spoilers de la historia" o "aviso de spoiler").

**Frases que caducan:** no escribas "hoy", "mañana" ni "esta semana". Usa fechas concretas o frases atemporales, porque el vídeo se puede publicar días después.

### Gym (contenido que no caduca)
Elige un mito o una curiosidad de entrenamiento, nutrición o fisiología con un estudio sólido detrás:
- preferiblemente metaanálisis, ensayos controlados o revisiones recientes;
- busca en PubMed / PMC y verifica los datos en el artículo.

Alterna los temas entre ejercicio, nutrición, curiosidades y mitos.

### Stories (stories-es, micro-historias de ingeniería y física en 3D)
Una historia real de ingeniería, física o tecnología que se pueda **enseñar pasando en 3D** con el kit `story3d` (README, «Canal de micro-historias en 3D»): algo que se dilata, se dobla, se rompe, flota, se equilibra o se mueve, con un porqué físico y cifras reales.
- Fuentes: normas técnicas (Eurocódigos, ASTM…), libros de texto, organismos oficiales, artículos o webs de ingeniería fiables. Cada cifra, con su fuente en `sources`; si algo se exagera para que se vea, etiqueta «(EXAGERADO)».
- **No repitas entre vídeos consecutivos de stories** ni la misma atmósfera dominante ni los mismos objetos principales (si el último fue un puente con `sunset-warm`, el siguiente no lleva puente ni atardecer). Mira el `guion.json` del último antes de elegir, y que los 2 vídeos del día tampoco compartan atmósfera ni objetos principales.
- **Variedad visual (story3d v2, 08/12/2026), obligatoria:** cada escena `story3d` lleva `"escenario"` (`exterior`: relieve, horizonte y nubes; `interior`: sala o laboratorio con pared, ventana, mesa y estantería; `blueprint`: mesa de planos oscura con cuadrícula técnica donde las piezas se ven como maqueta y se pueden desmontar con `despiece`; `macro`: a ras de suelo, con piedras y hierba delante y cámara baja para que todo parezca gigante) y `"plano"` (`general`, `detalle`, `contrapicado`, `travelling`). Cada vídeo combina **al menos 2 escenarios y 3 tipos de plano** distintos y nunca repite escenario en dos escenas seguidas; make.py lo exige. Sigue el orden que propone `out/briefing_hoy.json` (`escenarios`, `planos`, `reparto`, `poses`).
- **Personajes que actúan:** cada `person` lleva `"rol"` (`ingeniero`: casco y chaleco reflectante; `cientifico`: bata y gafas; `piloto`: gorra, galones y corbata; `civil`: gorra y mochila) y `"poses"` que cambian con la historia (`neutral`, `pensando`, `sorprendido`, `senalando`, `caminando`, además de las de antes). Nada de muñecos quietos e idénticos: al menos un cambio de pose por escena con personajes.
- **Modelos .glb (opcional):** `{"type": "model", "src": "models/<nombre>.glb", "height": 1.6, "fallback": "block"}` con archivos ligeros (< 2 MB, licencia que permita uso comercial) en `public/models/`. Si el archivo no existe, se dibuja la pieza de `fallback` y el render sigue.
- Ideas que encajan con el kit: por qué los aviones tienen ventanas redondas, por qué las vías del tren se dejan con huecos, cómo flota un barco de acero, por qué los rascacielos se balancean, cómo funciona un contrapeso de ascensor.

### Reparto de formatos
Mira los últimos 10 vídeos de cada canal en `historial.md` y mantén aproximadamente:
- **60 % `historia`**: "Imagina que…", con personajes en lugares que cambian;
- **20 % `mito`**: mito o verdad, explicador;
- **20 % `comparativa`**: ranking o "A vs B".

Ponlo en el campo `"format"` del guion, y el tono elegido en el paso 0 en `"tone"` (`humor`, `mixto` o `estudio`). Este reparto es orientativo: ajústalo con lo que diga `Rendimiento de vídeos.md`.

## Paso 2 · Escribir los guiones

**stories-es tiene sus propias reglas** (README, «Canal de micro-historias en 3D»), y make.py las comprueba todas con «ERROR de colocación»: 4–6 escenas `motion`, cada una con **un** `story3d`, de 45 a 55 s en total, sin mascota 2D, sin `"style": "visual"` (no hace falta: todo es 3D toon). Reglas globales del motor v2 (05/12/2026):
- **Gancho:** los 3 primeros segundos abren con un conflicto o una paradoja visual que el 3D ya enseña («Este puente crece medio metro cada verano… y no se rompe»), nunca con un dato neutro («Este puente mide X»).
- **Atmósfera** (`atmosphere`): `day-sky`, `sunset-warm`, `night-sky`, `lab-clean` o `studio-dark`, con fundidos si cambia la temperatura. Con un `sun`, solo `day-sky` o `sunset-warm`. Varía entre escenas y entre vídeos.
- **Contraste (regla del usuario, 05/12/2026):** si el objeto principal es claro (avión blanco, piedra o chapa pálidas), el fondo va oscuro: `studio-dark` en vez de `lab-clean`. Usa también `texture` en las piezas (`stone`, `metal`, `concrete`, `soil`, `lead`…; README, «Texturas») para que se vean más reales.
- **Etiquetas** (`labels`, en píldora): solo cifras, unidades o un concepto corto que no se diga en voz; nunca palabras de los subtítulos. El gestor ya evita que dos etiquetas se crucen y, desde el 06/12/2026, aparta la etiqueta (más arriba, más abajo o a un lado) si una flecha de fuerza la cruzaría: aun así, pon las flechas y las etiquetas en sitios distintos desde el principio.
- **Encuadre (regla del usuario, 06/12/2026):**
  - **Ningún personaje cortado:** cada `person` tiene que verse entero dentro del encuadre vertical, lejos de los bordes (en la práctica, a |x| ≤ 1,2 del `target` de la cámara, o con la cámara más abierta). make.py proyecta el muñeco con la cámara de cada escena y para con «ERROR de colocación» si queda medio cortado por un lado o si nunca entra en cuadro.
  - **Vehículos largos enteros:** el motor aleja la cámara lo justo para que un `plane` o un `train` quepa entero de lado a lado. Para un primer plano a propósito (las ventanillas llenando la pantalla), pon `"fit": false` en ese objeto. El fuselaje del avión usa la textura lisa `skin` (sin costuras ni bandas).
  - **Sol:** el motor lo baja si sus rayos llegan a la barra superior o a la barra de progreso; ponlo de todas formas bajo (`pos` y 4–5 con la cámara normal).
- **Sin choques:** un vehículo (`car`, `train`, `plane`) o un bloque que se mueve nunca cruza a un muñeco ni pasa a menos de 0,25 de él; llévalo por otro carril (el más lejano a la cámara) y páralo antes.
- **Termómetro** (`thermo`): con `temperature` en °C para que la columna roja suba y baje con la historia.
- **SFX** (`sfx`): suaves, bajo la voz: `boom` cuando algo se dobla o se rompe, `tick` en cambios de temperatura o encajes, `pop` al salir una cifra.
- Ejemplo completo: `videos/stories-es/001-puente-que-crece/guion.json`. Voz: la del canal (es-MX-JorgeNeural), `tone` normalmente `estudio`, `format` `historia`.

1. Carpeta nueva: `videos/<canal>/<NNN>-<slug>/guion.json`.
   - `NNN` es el siguiente número del canal, con 3 cifras.
   - `slug` es corto, en el idioma del canal, sin tildes.
2. Copia la estructura de los ejemplos que ya funcionan:
   - `videos/gta-es/001-trailer-filtrado/guion.json`
   - `videos/gym-es/001-proteina-30g/guion.json`
   - `videos/gym-en/001-protein-30g/guion.json`

   Todos los campos están explicados en `README.md`.
3. **Duración: 30–40 s** (unas 85–100 palabras en total, en 8–10 escenas cortas).
4. **Estructura:**
   - **Gancho en la primera frase:** una pregunta, una cifra o un "imagina", con un cartel grande en pantalla desde el primer segundo.
   - **Desarrollo:** un dato por escena, cada uno con su imagen.
   - **Giro o dato final.**
   - **Cierre:**
     - Español: "Sígueme…". Inglés: "Follow…".
     - Mismo lugar y mismo encuadre que la escena 1, para que el bucle no se note.
5. **Números:** escríbelos en letra en `say` ("noventa millones", "ninety million") y añade su forma corta en `subs`:
   - "noventa millones" → "90 M";
   - "GTA seis" → "GTA 6";
   - "GTA six" → "GTA 6".
6. **Cues (`"at"`):** deben ser palabras que aparecen tal cual en `say`. Usa `"palabra#2"` para la segunda aparición.
7. **Lugares disponibles:**
   - Gym: `gym-weights`, `gym-kitchen`, `gym-lab` (por capas y con más detalle, desde el 02/12/2026), `kitchen`, `gym`, `gymdoor`, `lab`, `blood`, `site`, `bedroom`, `park`.
   - **Mejora visual de gym (02/12/2026, estándar desde que el usuario aprobó la demo):** en los canales de gym, `gym`, `kitchen` y `lab` se dibujan solos como `gym-weights`, `gym-kitchen` y `gym-lab`. Son el mismo lugar: para la regla de 4 lugares cuentan como uno (no pongas `gym` y `gym-weights` en el mismo vídeo como si fueran distintos). Solo con `"classic": true` en la escena sale la versión antigua (p. ej. la cocina con mesa para personajes sentados). Usa al menos uno de los tres por vídeo. En esos tres, los muñecos van entre `x` 200 y 880 (make.py lo comprueba). Para explicar fisiología usa los elementos `motion` nuevos: `muscle` (contracción o hipertrofia), `flow` (nutrientes de la sangre al músculo) y `form` (técnica mal vs bien), y las caras `effort`/`proud` y poses `brace`, `squat`, `curl`, `press` cuando encajen. Detalles en el README; ejemplo en `out/gym-es/demo-upgrade/guion-ejemplo.json` (vídeo: `out/gym-es/demo-upgrade/demo-upgrade.mp4`).
   - En `bedroom` los muñecos de pie salen delante de la cama (desde el 02/12/2026; antes la atravesaban). Para meter a alguien en la cama: `rotate: -90`, `x: 716`, `y: 930`, `scale: 0.85`.
   - GTA: `city` (ciudad de noche con neones), `studio` (estudio de desarrollo), `beach` (playa al atardecer), `dock` (muelle de día en los cayos, con puente largo, islotes y caseta de cebo; creado el 2026-11-27), `gas` (gasolinera al atardecer con marquesina, surtidores, tienda 24 h y cartel de precio; creado el 2026-12-02). `showroom` (concesionario de día con escaparate de cristal y deportivo azul genérico; creado el 2026-12-03). Por capas, creados el 2026-12-04 (personajes entre x 200 y 880): `gta-penthouse` (ático de noche con skyline), `gta-board` (tablón de investigación con hilos rojos: rumores, filtraciones, teorías), `gta-marina` (puerto deportivo al atardecer), `gta-garage` (garaje de coleccionista con LED: coches, tuning), `gta-studio` (estudio de radio de madrugada: emisoras, música, debates). Un escenario `gta-*` no puede repetirse del vídeo anterior del canal (make.py lo comprueba).
   - Todos se pueden usar en cualquier canal si encajan.
   - Si un tema necesita un lugar u objeto nuevo, puedes dibujarlo en `src/envs.tsx` o `src/items.tsx`. Que sea original y del mismo estilo plano con contorno. Después vuelve a revisar los fotogramas.

   **Más cambios de escenario y más variedad (regla del usuario, 27/11/2026):**
   - Con el estilo visual (04/12/2026) casi todo va en escenas `motion` 3D, así que **la regla de 4 lugares ya no se aplica**: usa al menos 2 lugares distintos (el del gancho y cierre, y 1–2 escenas `shot` **sin personajes** como respiro: el lugar con carteles, `props` y cámara). Antes: cada vídeo usaba **al menos 4 lugares distintos** (sin contar las escenas `motion`). Ninguna escena `shot` repite el lugar de la escena `shot` anterior, salvo el cierre, que repite el del gancho para el bucle.
   - Cambia también el fondo de las escenas `motion` en cada una (`beams`, `grid`, `dots`, `rays`), y que no salgan dos `motion` seguidas con el mismo elemento.
   - Entre vídeos: no repitas la misma combinación de lugares del vídeo anterior del canal, y no abras dos vídeos seguidos del canal con el mismo lugar.
   - **Si no hay lugares suficientes que encajen, crea uno nuevo** en `src/envs.tsx` (original, sin nada de Rockstar, mismo estilo). GTA tiene 11 propios (`city`, `studio`, `beach`, `dock`, `gas`, `showroom` y los 5 `gta-*` del 04/12/2026). Si hace falta otro, que sea distinto (autopista, tienda 24 h, pantano, aeropuerto, sala de juegos). Apunta cada lugar nuevo en el README y en la nota de la bóveda.
   - La columna «Escenarios» de `Rendimiento de vídeos.md` dice cuántos lugares usó cada vídeo: comprueba que los de esta noche tienen 4 o más.
8. **Estilo visual (regla del usuario, 04/12/2026; ampliado el 05/12/2026; corregido el 06/12/2026: 2–3 escenas 3D clave y 2D variado).** Pon `"style": "visual"` en cada guion.json. make.py lo comprueba y para con «ERROR de colocación» si no se cumple.
   - **Personajes, presencia breve:** la mascota abre (gancho, escena 1) y cierra (última, bucle). En medio, **como mucho 1 aparición corta**: un `peek`, o la mascota **dentro de una escena 3D** con `"actor"` (señalando o reaccionando al objeto 3D; ver README, «ToonStage»). Ninguna escena `shot` con personajes en medio.
   - **Equilibrio 2D + 3D (regla del usuario, 06/12/2026; antes 4–6 escenas 3D): 2 o 3 escenas 3D clave por vídeo**, solo en los datos o mecanismos que de verdad se entienden mejor en 3D (un ejercicio, un músculo, una cronología, un tamaño de mapa). Nunca dos escenas 3D seguidas: entre ellas va una `motion` 2D o una captura oficial. Escenas 3D cortas (3–5 s).
   - **2D variado en medio:** las escenas `motion` del medio usan al menos 2 tipos distintos de animación (`trial`, `rain`, `chart`, `ring`, `versus`, `count`, `stamp`, comparativas, esquemas…), y en GTA capturas oficiales de Rockstar cuando encajen (máximo 3). No repitas el mismo `motion` dos escenas seguidas.
   - **Anti-clones (make.py, 06/12/2026):** antes de escribir, mira los `guion.json` de los 3 últimos vídeos del canal. make.py para con «ERROR de colocación» si la secuencia de elementos 3D (p. ej. `muscle3d → bars3d → muscle3d`) es igual a la del vídeo anterior, o si la combinación principal de `muscle3d` (ejercicio + ángulo, en orden) o de `gta3d` (modos, en orden) es igual a la de alguno de los 3 anteriores.
   - **Cámara distinta en cada escena 3D (06/12/2026):** cada elemento 3D lleva `"camMove"`: `zoom-in` (acercamiento), `top-down` (plano cenital), `orbit` (órbita lateral) o `sweep` (barrido), y nunca el mismo que la escena 3D anterior del vídeo. Alterna también entre vídeos. make.py lo comprueba.
   - **`muscle3d` y `gta3d` solo cuando el guion habla directamente de eso** en esa frase (anatomía o biomecánica; mecánicas, cifras o mapa de GTA). Nunca de relleno: si la frase no va de eso, usa 2D.
   - **Acabado `toon` (cel-shading, 05/12/2026):** cualquier elemento 3D admite `"look": "toon"`: tonos planos de ilustración con contorno negro, muy legible en el móvil. Úsalo en los vídeos de mecanismo o historia, en todas las escenas 3D del vídeo a la vez (no mezcles toon y realista en el mismo vídeo), y alterna con vídeos realistas para comparar el % visto. Ejemplo: `videos/gym-es/demo-3d-protagonista`.
   - **Guion pensado en 3D (05/12/2026):** antes de escribir cada frase, decide **qué se ve en 3D mientras se dice**. Cada frase del medio describe algo que pasa en pantalla: una causa y su efecto (el músculo se acorta → la tensión sube), una comparación física (una barra más alta, un mapa más grande), una línea de tiempo que avanza, un movimiento anatómico en acción o un objeto que cae. Nada de frases que solo se puedan ilustrar con texto flotante. Escribe el guion como una historia o un mecanismo («primero pasa esto, entonces esto, y por eso…») y pon los `at` de cámara y de cada elemento en la palabra que lo nombra.
   - Para mantener la atención: escenas 3D cortas (3–5 s), cámara siempre en movimiento (las de los elementos ya se mueven con `spring()`/`interpolate()`; nunca `useFrame`), una idea por escena, la cámara llegando a cada dato en su palabra (`at`), y alterna los elementos y los fondos. Duración total 30–40 s igual que siempre.
   - Revisa los fotogramas de cada escena 3D a mitad de la escena: que el objeto se vea entero, que nada tape lo importante y que las etiquetas no caigan sobre los subtítulos (si caen, sube el elemento con `y` 860).
   - La mascota del canal va sin `kind`. `person`, `worker` y `scientist` son secundarios. En GTA se dibujan solos con un aspecto propio (chándal turquesa, obrero de amarillo, experto con americana), distinto del de gym (02/12/2026). Nunca pongas la mascota de un canal en el otro (`"kind": "gym"` en GTA o `"kind": "gta"` en gym): make.py para con «ERROR de colocación».
   - **Escenas `motion` 2D** (entre las 3D): animaciones sin personajes, como números que cuentan, lluvia de iconos, impactos, anillos, «A vs B», gráficas, líneas de tiempo, sellos, teletipo o tarjetas. Ponlas sobre todo donde va el dato fuerte (cifra, estudio, comparación, aviso).
   - **No repitas el mismo elemento `motion` dos veces seguidas** y alterna los fondos (`beams`, `grid`, `dots`, `rays`).
   - Campos y ejemplos en `README.md` («Escenas animadas: `motion`»). Ejemplos que funcionan: `videos/gym-es/demo-animaciones` y `videos/gta-es/demo-animaciones`.
   - **Elementos 3D (aprobados por el usuario el 04/12/2026; desde el 06/12/2026, 2 o 3 escenas 3D clave por vídeo en gym y GTA):** campos en el README («Elementos 3D»).
     - `bars3d`: para la comparación de cifras clave (2–4 barras, datos reales de la fuente). Pon `punchAt` en la palabra de la cifra ganadora si no es la última que se dice.
     - `spin3d`: un objeto que cae y gira para remarcar el tema. En gym, `dumbbell` o `pill`; en GTA, `box` (caja de juego genérica, con `label`) o `coin` (precio, dinero). No uses otro objeto.
     - **3D de datos (08/12/2026), siempre toon y con `camMove`:** `flow3d` (partículas por un conducto: sangre, energía, dinero, jugadores), `scale3d` (balanza que se inclina con 2 valores reales), `layers3d` (capas que se separan: piel/grasa/músculo, capas de una presa o de la Tierra), `gauge3d` (medidor semicircular con zonas y aguja: % , pulso, umbrales). Solo con datos reales de la fuente: `make.py` comprueba que los valores son números y están en rango. Campos en el README («3D de datos»). Cuentan como escenas 3D (2–3 por vídeo, nunca dos seguidas, `camMove` distinto al de la escena 3D anterior). En stories se pueden usar como escena de datos además de `story3d`.
     - **`muscle3d` (solo gym, 04/12/2026): úsalo SIEMPRE que un vídeo de gym explique un ejercicio, una técnica o un grupo muscular.** Es el maniquí anatómico 3D con el músculo trabajado brillando en rojo y el secundario en ámbar. Elige el `exercise` que se está explicando (`bench-press`, `incline-press`, `lateral-raise`, `bicep-curl`, `tricep-pushdown`, `lat-pulldown`, `row`, `squat`, `rdl`). Si el vídeo habla de un músculo o de hipertrofia sin un ejercicio concreto, usa `anatomy-focus` con `primaryMuscle`. Si el ejercicio del vídeo no está en la lista, usa el más parecido solo si el movimiento es el mismo (p. ej. press con mancuernas → `bench-press`); si no, `anatomy-focus` del músculo. Ponlo en la escena donde se explica el movimiento, con el `title` del músculo arriba.
       - **Regla anti-repetición (obligatoria):** no repitas la misma combinación `exercise` + `cameraAngle` + `framing` que en los últimos 8 vídeos del canal (ni dos veces en el mismo vídeo). Antes de escribir el guion, mira qué combinaciones salieron (`grep -l muscle3d videos/<canal>/*/guion.json`) y cambia el ángulo (`front-34`, `side-profile`, `top-angle`, `orbit`) o el encuadre (`full-body`, `muscle-zoom`). make.py lo comprueba y para con «ERROR de colocación». En gym-es y gym-en, el mismo vídeo puede llevar la misma combinación en los dos idiomas.
       - Ángulos que mejor se leen: movimientos de delante a atrás (curl, remo, sentadilla, RDL, press) → `side-profile`; movimientos hacia los lados (elevaciones laterales, jalón) → `front-34` o `top-angle`; músculos de la espalda (`lats`, `rear-delt`, `glutes`, `hamstrings`) con `anatomy-focus` → `orbit`.
       - Cuenta como escena 3D. En un vídeo de gym que explique un ejercicio, una de sus 2–3 escenas 3D es `muscle3d`. Solo si el guion habla de ese músculo o ese movimiento en esa frase, nunca de relleno.
     - `map3d`: solo en GTA, cuando se hable de lugares de Leonida. Siempre con `note` «ESQUEMA ORIENTATIVO · NO ES EL MAPA OFICIAL» (en inglés, «SCHEMATIC · NOT THE OFFICIAL MAP»). Si el vídeo ya usa una captura oficial del mismo sitio, no pongas además el mapa.
     - **`gta3d` (solo GTA, 04/12/2026):** neón 3D original con luz `vice-neon`. Úsalo en GTA en lugar de `bars3d`/`spin3d` cuando encaje:
       - `timeline`: cuando el vídeo cuente una cronología (anuncio → tráiler → retraso → lanzamiento). 2–5 `points` con `date` y `label` reales, y `at` en la palabra de cada fecha.
       - `evidence`: rumores, filtraciones o teorías con varias pistas. 2–6 `items` (`kind` `photo`/`note`/`doc`/`map`, son dibujos propios; nunca capturas). Deja claro en el guion qué es rumor.
       - `scale-compare`: comparar cifras (`metric: "height"`, ventas, presupuestos, horas) o tamaños de mapa (`metric: "area"`, km²). 2–4 `items` con `value` numérico real de la fuente.
       - **Anti-repetición:** no repitas el mismo `mode` dentro del vídeo ni el del vídeo anterior del canal, ni la misma combinación de modos que alguno de los 3 vídeos anteriores (`grep -l gta3d videos/<canal>/*/guion.json` para ver cuál salió). make.py lo comprueba. Si no encaja ningún modo nuevo, cuéntalo en 2D.
       - **Solo cuando el guion hable de mecánicas, cifras o el mapa de GTA** en esa frase; nunca de relleno.
       - **Transición neón:** la escena con `gta3d` lleva un destello de 5 fotogramas al entrar y salir. Pon en su `show` `"trans": "flash"` (por defecto) o `"sweep"` (barrido) y alterna entre vídeos; `"none"` lo quita. No sale al principio ni al final del vídeo, así el bucle queda limpio.
       - Cuenta como escena 3D, con `y` 900 y `h` 1000. En GTA, una buena mezcla de 2–3: un modo de `gta3d` + `map3d` o `bars3d`, con capturas oficiales de Rockstar y `motion` 2D entre medias.
     - Colocación: `y` 850–1050 (normalmente 900–1000), `h` ≤ 1300, un solo elemento 3D por escena, y en esa escena `cam {"z0": 1.0, "z1": 1.02}`. El `title` va arriba como en cualquier `motion`.
     - make.py para con «ERROR de colocación» si, con `"style": "visual"`, hay personajes en escenas `shot` del medio, más de 1 aparición corta (`peek` o `actor`), las escenas 3D no son 2 o 3 (sin `style`, más de 2), dos escenas 3D seguidas, menos de 2 tipos de `motion` 2D en medio, un elemento 3D sin `camMove` o con el mismo que la escena 3D anterior, un clon de los 3 vídeos anteriores (secuencia 3D o combinación de `muscle3d`/`gta3d`), un `look` que no es `toon`, un `actor` sin `pos` [x, y, z]; un objeto de otro canal, un `map3d` en gym o sin `note`, un `muscle3d` en GTA o con una combinación repetida, un `gta3d` en gym, con un `mode` repetido (en el vídeo o respecto al anterior) o con datos que faltan, un escenario `gta-*` repetido del vídeo anterior, o una posición que tapa los subtítulos.
     - Cada escena 3D añade ~15 s al render. Revisa en `--stills` que el objeto se vea entero y que las cifras se lean.
     - Las reglas de luz y cámara están en las skills `3d-cinematography-lighting` y `3d-camera-director`. Si tocas `src/three3d.tsx`, síguelas.
   - **Estudios visuales (regla del usuario):** cuando el vídeo hable de un estudio, **no lo cuentes solo con texto**. El resultado principal va en un elemento `trial`: se ven los participantes, cómo se reparten en grupos, las barras que se llenan y el grupo que gana. El nombre del estudio puede ir en un sello pequeño, pero nunca como única imagen.
     - Tiene que ser fiel al diseño real. Muestra pequeña: `figures` = participantes reales. Muestra grande: añade `each` («1 = 100 personas»).
     - Si las mismas personas pasan por las dos condiciones, usa `crossover: true` y dilo en `label`.
     - En un metaanálisis no inventes dos grupos: usa iconos de estudios (`rain` de `paper`) con `count`, y `ring`, `chart` o `bars` para el efecto.
     - Ejemplo: `videos/gym-es/demo-estudio` (escena 6).
9. **Reglas de composición**, aprendidas en los pilotos:
   - Carteles fijos de pantalla (`"screen": true`) arriba, en `y` 190–300.
   - Deja libre la franja de subtítulos (`y` 1250–1450 de pantalla): ni carteles ni objetos importantes ahí.
   - Nada pegado a los bordes: los carteles en el mundo, con `x` entre 300 y 780.
   - Cámara: 1–2 movimientos por escena (zoom o paneo) para que siempre haya movimiento.

## Paso 3 · Renderizar y revisar

Para cada vídeo, desde la carpeta del proyecto:

```
python tools/make.py videos/<canal>/<NNN>-<slug> --stills
```

1. Lee la duración que imprime. Si queda fuera de 30–40 s (45–55 s en stories-es), ajusta el texto.
2. **Mira la imagen** `out/<canal>/<NNN>-<slug>/fotogramas.png` con la herramienta Read y comprueba:
   - textos cortados;
   - carteles que tapan caras o subtítulos;
   - objetos fuera de pantalla;
   - personajes que no se ven.
3. Corrige el guion y repite hasta que esté limpio, con un máximo de 4 vueltas.
4. Después, el render completo:

```
python tools/make.py videos/<canal>/<NNN>-<slug>
```

Al terminar debe decir `OK ... -14.x LUFS`. Cada render dice cuánto pesa su bundle y lo borra al terminar, también si falla: no hay que limpiar `%TEMP%` a mano (README, «Render y disco»).

**Si algo falla:**
- Si la voz de Edge falla, `voice.py` ya reintenta 5 veces. Si aun así falla, espera un minuto y repite el comando.
- Si sigue fallando, apúntalo en el resumen y pasa al siguiente vídeo.

## Paso 4 · Textos para publicar

Junto a cada mp4, crea `out/<canal>/<NNN>-<slug>/post.md`, en el idioma del canal, con estas secciones:
- **Título:** de 40 a 70 caracteres, con gancho y sin clickbait falso. En GTA, incluye "GTA 6".
- **Descripción:** 2–3 frases y las **fuentes**:
  - Gym: la cita completa del estudio y su DOI.
  - GTA: los enlaces a las noticias.
  - Stories: las fuentes técnicas (norma y apartado, libro u organismo) y el cálculo con las cifras del vídeo; si algo está exagerado, dilo. Ejemplo: `out/stories-es/001-puente-que-crece/post.md`.
- **Hashtags:** 3–5 (#Shorts y temáticos).
- **Comentario fijado:** una pregunta que invite a responder.
- **Portada:** el segundo exacto del vídeo que mejor funciona como miniatura.
- **Caduca:** solo si el contenido deja de ser válido en una fecha. Indica la fecha y por qué.

## Paso 5 · Publicar en YouTube

Sube y programa con Claude in Chrome, en la sesión ya abierta del usuario, **solo los vídeos creados en esta ejecución** que hayan pasado los pasos 3 y 4. Nunca subas demos, borradores ni clips descartados.

Los IDs de YouTube de cada canal están en `privado/RUTINA-PRIVADA.md` (tabla «IDs de canal»; no se sube a git).

1. Crea una copia de menos de 10 MB junto al mp4, llamada `<slug>-subida.mp4`:
   `ffmpeg -i X.mp4 -c:v libx264 -b:v 1850k -pass 1 -passlogfile pl -an -f null NUL`
   `ffmpeg -i X.mp4 -c:v libx264 -b:v 1850k -pass 2 -passlogfile pl -c:a aac -b:a 128k -movflags +faststart X-subida.mp4`
   Ejecútalo desde una carpeta temporal para que los archivos `pl` no queden en el proyecto.
2. Abre `https://studio.youtube.com/channel/<ID>/videos/upload?d=ud`, localiza el `file-input` oculto y sube la copia.
3. Escribe el título y la descripción exactos de `post.md`, con fuentes y hashtags.
4. Marca **«No, no está creado para niños»** y pulsa Siguiente hasta llegar a Visibilidad.
5. **Publica directamente** (regla del usuario, 08/12/2026; sustituye a las franjas del 05/12/2026): en Visibilidad elige **Pública** y pulsa **Publicar**. No programes fecha ni hora. Si YouTube solo avisa de que aún está comprobando el contenido, sigue igualmente («Publicar de todas formas»). Si aparece «Límite diario de subida alcanzado», para con ese canal: deja el vídeo como `PENDIENTE DE SUBIR (límite diario <canal> AAAA-MM-DD HH:MM)` y sigue con los demás canales.
6. Copia el enlace del Short y comprueba en Contenido que aparece como **Público**.
7. Registra cada vídeo subido (la fecha es la de hoy: se publica al subir):
   - en `historial.md`, al final de su línea: ` | PUBLICADO AAAA-MM-DD <url>` (la fecha de hoy);
   - en `post.md`, una sección `## Estado` con `PUBLICADO AAAA-MM-DD HH:MM <url>`;
   - en `registro/subidas_AAAA-MM-DD.txt`, una línea `<canal>/<slug> <url> publicado AAAA-MM-DD HH:MM`.

**Subidas: a 2 por canal y día son hasta 12 al día.** Se suben todas desde YouTube Studio con Claude in Chrome (no se usa la API, así que no gastan cuota de Google Cloud), pero YouTube pone un **límite diario de subida por canal** (Gym Science lo alcanzó el 05/12/2026 a las 11:27). Si salta, deja los vídeos de ese canal como `PENDIENTE DE SUBIR` y sigue con los demás canales.

**stories-es es un canal nuevo (creado el 05/12/2026):** si YouTube Studio dice «Límite diario de subida alcanzado» y pide una verificación, es una verificación de la cuenta: no la hagas (la hace el usuario). Deja el vídeo como `PENDIENTE DE SUBIR` y súbelo en la siguiente ejecución, antes que el vídeo nuevo, si ya se puede (ver «Cuántos vídeos»). Pasó con `001-puente-que-crece` el 05/12/2026 y con `003-torre-que-salvaron-quitando` el 06/12/2026 (al tercer vídeo del día).

**Cuándo no publicar:** si falta una verificación de datos, YouTube muestra un aviso real de derechos de autor o restricción, se alcanza el límite diario, Chrome no está conectado o la sesión está cerrada. En esos casos no insistas ni busques atajos: deja el vídeo sin publicar, anota `PENDIENTE DE SUBIR: <motivo>` en `historial.md` y avisa en el resumen. No introduzcas contraseñas ni números de teléfono.

## Paso 6 · Campañas y clips

Lo hace la tarea de campañas de las 13:00, no esta rutina. Sus instrucciones completas están en `privado/RUTINA-PRIVADA.md` (sección «Paso 6»), que no se sube a git porque lleva datos de cuentas y campañas.

## Paso 7 · Resumen del día

1. Añade una línea por vídeo a `historial.md`, con el mismo formato que las demás.
2. Crea `out/pendientes/AAAA-MM-DD.md` con:
   - una tabla con canal, título, ruta del mp4, duración, formato, fuente principal y enlace publicado (o motivo por el que quedó pendiente);
   - los temas que descartaste y por qué (no verificados, repetidos...);
   - cualquier duda o aviso paral usuario: datos que merece la pena revisar, spoilers, contenido que caduca pronto.
3. Actualiza la bóveda de Obsidian del usuario (regla del 24/11/2026), aunque no se haya publicado nada:
   ```
   python tools/boveda.py
   ```
   Rehace «Historial de vídeos.md» y el bloque automático de «Pendientes.md» en la bóveda de Obsidian (ruta en `privado/RUTINA-PRIVADA.md`). Si hoy ha cambiado algo descrito en otra nota (regla nueva, escenario o elemento de animación nuevo, canal), añádelo a esa nota. No borres notas ni texto del usuario. Si falla, avísalo en el resumen.
   La nota `Campañas/Análisis de campañas.md` la actualiza la tarea de campañas de las 13:00 (reescribe «Último análisis» y añade una línea al registro, sin borrar las anteriores), no la rutina de la noche.
4. Termina con un mensaje corto en español: cuántos vídeos se han publicado, sus enlaces, cuáles quedaron pendientes y si algo falló. Los clips de campañas los resume la tarea de las 13:00.

## Paso 8 · Guardar en GitHub (08/12/2026)

Al final, **solo lo que permite `.gitignore`** (lista blanca: `tools/`, `src/`, `channels/`, `README.md`, `RUTINA-DIARIA.md`, `.github/`, `package*.json`). Nunca se suben vídeos, `out/`, `registro/`, `historial.md`, `privado/`, `.env`, copias `.bak` ni nada con datos personales o de cuentas.

1. `python tools/check_publico.py`. Si dice **NO SUBIR**, no hagas commit: arregla el archivo (mueve el dato a `privado/` o a `.env`) o deja el cambio sin subir y avísalo en el resumen.
2. Si está OK: `git add -A` (el `.gitignore` filtra) → `git commit -m "Rutina AAAA-MM-DD: <qué cambió>"` (si no hay cambios, nada) → `git push`.
3. Prohibido: `git add -f`, tocar `.gitignore` para colar un archivo, `git push --force`, guardar claves o tokens en el repo o en los workflows. Si el push falla (sin remoto, sin conexión, rechazo), no insistas: dilo en el resumen.
