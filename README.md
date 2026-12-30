# Cumbre

App web gamificada para perder peso en un año. Tu progreso es la subida a una montaña: sales del campo base con tu peso actual y la cumbre es tu objetivo.

Sin cuentas, sin servidor y sin dependencias. Los datos se guardan solo en tu dispositivo; en este repositorio no hay ninguno.

## Publicarla con GitHub Pages

1. En el repositorio: **Settings > Pages**.
2. En **Source**, elige **Deploy from a branch**, rama `main`, carpeta `/ (root)`, y guarda.
3. En un par de minutos estará en `https://TU-USUARIO.github.io/NOMBRE-DEL-REPO/`.

Con una cuenta gratuita de GitHub, el repositorio tiene que ser público para usar Pages.

## Instalarla en el iPhone

Abre la dirección en Safari, toca **Compartir > Añadir a pantalla de inicio** y ábrela desde el icono. Hazlo antes de empezar: Safari y la app instalada no comparten datos.

## Cómo se juega

| Acción | XP |
|---|---|
| Pesarte | 10 |
| Cada misión cumplida | 10 |
| Día perfecto (todas las misiones) | 20 |
| Superar un antojo (máximo 3 al día) | 15 |
| Reto semanal | 100 |
| Conquistar un campo (10 % del camino) | 150 |

- **Racha:** un día cuenta con 3 acciones. Cada 7 días activos ganas un refugio (máximo 2), que cubre un día en blanco.
- **Peso:** los campos usan la tendencia (media móvil exponencial), no el dato de un día, y no se pierden si rebotas.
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
- `js/scene.js`, `js/chart.js`: montaña y gráfica
- `sw.js`: uso sin conexión. Si añades archivos, inclúyelos en `FILES` y cambia el número de `CACHE`

Esta app ofrece orientación general y no sustituye el consejo médico.
