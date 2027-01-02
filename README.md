# Cumbre

App web gamificada para perder peso en un año. El faro de la cima se apagó y subes a encenderlo: cada kilo te acerca a la cumbre, y tus hábitos crían al dragón que te acompaña.

Sin cuentas y sin servidor. Los datos se guardan solo en tu dispositivo; en este repositorio no hay ninguno.

## Publicarla con GitHub Pages

1. En el repositorio: **Settings > Pages**.
2. En **Source**, elige **Deploy from a branch**, rama `main`, carpeta `/ (root)`, y guarda.
3. En un par de minutos estará en `https://TU-USUARIO.github.io/NOMBRE-DEL-REPO/`.

Con una cuenta gratuita de GitHub, el repositorio tiene que ser público para usar Pages.

## Instalarla en el iPhone

Abre la dirección en Safari, toca **Compartir > Añadir a pantalla de inicio** y ábrela desde el icono. Hazlo antes de empezar: Safari y la app instalada no comparten datos.

## Calcular calorías con una foto o un texto

**Calcular con IA** estima lo que hayas escrito o, si lo pides, la foto; si no lo tocas, se apunta a ojo y no se envía nada. También se puede calcular después, abriendo una comida ya apuntada. Como foto vale el plato o la etiqueta de un envase, y siempre puedes corregir la cifra. Es opcional y usa la API de Claude con tu propia clave, que se paga por uso aparte de la suscripción de Claude. Se activa en **Ajustes**. La clave se guarda solo en el móvil y no entra en las copias. **No la subas nunca al repositorio.** Conviene ponerle un límite de gasto mensual en la consola.

Las webs de `TU-USUARIO.github.io` comparten almacenamiento: otra página tuya en ese dominio podría leer la clave.

## Datos de la app Salud

Una web no puede leer Salud, así que lo hace un atajo del iPhone: copia los datos y Cumbre los importa con **Traer de Salud**. La guía está en **Ajustes > Preparar el atajo**. Cada línea copiada tiene este formato, con fechas ISO 8601:

```text
pasos|2027-01-15T00:00:00+01:00|2027-01-16T00:00:00+01:00|8234
sueno|2027-01-14T23:40:00+01:00|2027-01-15T01:10:00+01:00|Profundo
```

Datos admitidos: `pasos`, `sueno`, `peso`, `ejercicio`, `energia`, `pulso`, `grasa`, `cintura` y `agua`. La importación nunca rebaja una misión ni pisa un peso apuntado a mano.

## Menú de tu nutricionista

En **Ajustes > Cargar menú** se carga un archivo de menú (JSON) o, con la IA activada, un PDF o una foto. El menú se queda en el dispositivo: **no lo subas al repositorio**, que es público.

- **Caldero:** qué toca hoy según la rotación, con las raciones para el número de comidas que elijas. Un toque lo apunta; en cada comida eliges el bloque que quieras y puedes quitar ingredientes. Si comes algo distinto en casa, **Otra cosa** lo apunta escrito en esa misma comida, sin gastar comodín.
- **Planear:** número de comidas y platos de los próximos 7 días. La compra sale de ahí.
- **¿Llego con este menú?** (en Progreso): estimación por fórmula del ritmo con cada número de comidas.
- **La compra:** suma lo que piden los próximos 3 o 7 días.
- **Recetario:** cada plato gana estrellas al repetirlo.
- **Informe:** indica cuántas comidas salieron del menú y qué se queda fuera.

Con menú, la orientación de calorías y proteína es la media estimada de sus platos, sin el aceite.

## Tu deporte

En **Ajustes > Tu deporte** marcas tus días fijos. Esos días, Hoy propone qué comer antes y después, suma un extra a la orientación del menú (300 kcal por defecto) y te deja anotar el partido, que cumple la misión de moverte. Ganar o perder puntúa igual.

En **Calendario de liga** añades los enfrentamientos. Cada uno es un combate contra una bestia mayor: dormir, comer y merendar le quitan vida antes de empezar, y jugarlo da 50 XP, 50 monedas y un trofeo, ganes o pierdas. Los rivales no aparecen en el informe.

## Fotos sin IA e ingredientes mágicos

**Foto** guarda la imagen reducida y la apuntas a ojo. La IA solo entra si tocas **Con el texto** o **Con la foto**. El diario está en **Progreso**. Las fotos se quedan en el dispositivo: no entran en la copia ni en el informe.

Fruta, verdura y legumbre dan 5 XP por tipo y día; el pescado, 10. Los cuatro en la misma semana dan un cofre extra. Se reconocen por el nombre y se corrigen con un toque.

## La pista del dragón

Un duelo de pádel de unos 2 minutos y medio como mucho; si acaba en empate, punto de oro. El dragón corre solo; quien juega decide cuándo pegar y hacia dónde con un gesto corto en cualquier parte de la pantalla. Un aro se cierra sobre la bola en el momento justo: esa es la única regla. Cada punto empuja al rival hacia su cristal; con 6 de ventaja, sale por él.

La bola tiene un solo modelo de vuelo: gravedad, aire que la frena, giro que cambia el arco y el bote, y choques que le quitan energía. Siempre pasa por encima de la red.

| Gesto | Golpe | Para qué |
| --- | --- | --- |
| Deslizar | Tiro | Rápido, a donde apuntes |
| Deslizar en curva | Efecto | La bola gira y engaña a la bestia |
| Deslizar hacia abajo | Dejada | Cae junto a la red: la saca del fondo |
| Tocar | Globo | Pasa por encima si está adelantada |

Todos valen siempre. Cada bestia tiene un punto débil (la estrella en la bandeja de gestos) y, si se repite golpe, acaba leyéndolo.

- **Al hueco:** el círculo del suelo es la zona que cubre la bestia, mayor en las difíciles. El resto de su campo se ilumina: la bola que cae ahí carga el especial y, si no la devuelve, el punto vale doble.
- **A su círculo:** la bestia llega cómoda y puede devolverla **roja**: más rápida y sin segunda oportunidad. Las rojas solo salen de ahí o de un golpe flojo; las bestias difíciles castigan más.
- **Golpe especial:** sale solo tras dos bolas al hueco.
- **Bola normal:** si se escapa, el cristal da otra oportunidad.
- **Globo:** lo tira la bestia cuando llega apurada. El aro se cierra tras el cristal; sale «por tres» y vale doble.
- **Enfado:** a punto de perder, la bestia se pone roja, corre más y su círculo crece. Y si vas muy por detrás, el dragón se crece una vez y la pala se carga sola.

Entre puntos, un toque adelanta el saque. Al seguir tras una pausa hay cuenta atrás. Si se pierde, la pantalla final dice qué ha costado más.

**Reto de hoy:** una bestia ya vencida con una regla cambiada (viento, sin repetir gesto, a tres puntos, con la manía de otra bestia o todo rojo). Cambia con la fecha, usa las mismas partidas y no tiene racha: si no se juega, no se pierde nada.

Hay 8 rivales, cada uno con su manía, y 5 golpes. La Llamarada está siempre; los otros cuatro los preparan la fruta, la verdura, la legumbre y el pescado de hoy o de ayer.

Cada momento de comida apuntado abre una partida, sea lo que sea lo que hayas comido, y se guardan hasta 5 de un día para otro. No da XP, monedas ni racha. Está pensado para antes o después de comer, no para durante. `demo.html` permite probarlo sin límite y sin guardar nada.

## Informe para el nutricionista

En **Progreso > Preparar informe** se crea un enlace con las comidas de una semana, medias, reparto por momento del día y puntos para revisar en consulta. Se puede imprimir o guardar en PDF.

- Los datos van comprimidos detrás de la `#` del enlace. No se guardan en este repositorio ni en ningún servidor.
- Quien tenga el enlace puede verlo. No caduca, no se puede anular y no se actualiza: cada semana es un enlace nuevo.
- Peso y hábitos se pueden dejar fuera.

## Cómo se juega

| Acción | XP |
|---|---|
| Pesarte, apuntar una comida (hasta 4) o cumplir una misión | 10 |
| Día perfecto (todas las misiones) | 20 |
| Completar el caldero del día, con cualquier número de comidas | 20 |
| Superar un antojo (máximo 3 al día) | 15 |
| Derrotar a la bestia semanal | 100 |
| Llegar a un lugar nuevo (10 % del camino) | 150 |

- **Contar mi día:** una pregunta por pantalla y solo lo que falte. Las comidas rellenan solas proteína y fruta y verdura.
- **Retos de la semana:** cenas, fin de semana y fruta o verdura. Cada uno da 30 monedas.
- **Dado del dragón:** aventuras cortas para el aburrimiento, 15 XP cada una (hasta 2 al día).
- **Comodines:** hasta 3 comidas fuera por semana no rompen el caldero.
- **Dragón:** crece con los días activos (3 acciones). Si paras, duerme; no enferma ni retrocede.
- **Cofres:** uno por día activo, con monedas y a veces una reliquia. No hay compras con dinero.
- **Bestia semanal:** la XP de la semana es daño, doble en su punto débil. Su vida se ajusta a tu semana anterior.
- **Racha:** cada 7 días activos ganas un refugio (máximo 2), que cubre un día en blanco.
- **Peso:** los lugares usan la tendencia (media móvil exponencial), no el dato de un día, y no se pierden si rebotas.
- **Seguridad:** no acepta planes de más de 1 kg o del 1 % del peso por semana, ni objetivos con IMC inferior a 18,5.

## Desarrollo

```bash
npm start
```

```bash
npm test
```

- `js/logic.js`: reglas y cálculos, sin DOM
- `js/app.js`: pantallas y acciones
- `js/world.js`: lugares, bestias, reliquias y tienda
- `js/ai.js`: estimación de comidas
- `js/health.js`: importación desde Salud
- `js/coach.js`: ideas, planes, aventuras y frases del dragón
- `js/fx.js`: confeti, fuego y puntos flotantes
- `js/magic.js`: ingredientes mágicos
- `js/photos.js`: diario de fotos
- `js/duel.js`: reglas del duelo de pádel
- `js/sound.js`: sonidos del duelo, sin archivos
- `js/game.js`: dibujo y controles del juego
- `js/menu.js`: menú pautado, rotación y compra
- `js/report.js`, `informe.html`, `js/informe.js`: informe semanal
- `js/scene.js`, `js/art.js`, `js/chart.js`: montaña, criaturas y gráfica
- `js/vendor/anthropic.js`: SDK oficial `@anthropic-ai/sdk` 1.25.0 empaquetado con esbuild para navegador
- `sw.js`: uso sin conexión. Si añades archivos, inclúyelos en `FILES` y cambia el número de `CACHE`

Esta app ofrece orientación general y no sustituye el consejo médico.
