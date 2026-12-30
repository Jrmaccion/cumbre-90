// Ideas, retos y voz del dragón. Contenido general: lo personal se queda en el dispositivo.

// Formas de preparar un ingrediente. Nada de verdura hervida.
const IDEAS = [
  [/verdura/i, ['Verdura al horno con especias', 'Salteado crujiente con soja', 'Pisto', 'Pimientos y calabacín a la plancha', 'Ensalada con algo crujiente']],
  [/pescado azul|salm[oó]n|caballa|sardina/i, ['Salmón con soja y miel', 'Tacos de salmón', 'Caballa en lata con tomate', 'Hamburguesa de salmón']],
  [/marisco|gamba/i, ['Gambas al ajillo', 'Arroz meloso de gambas', 'Pasta con gambas y tomate']],
  [/gulas/i, ['Al ajillo con guindilla', 'Revueltas con patata']],
  [/pollo|carne blanca|pavo/i, ['Pollo al curry', 'Pollo crujiente al horno', 'Pollo con limón y ajo', 'Fajitas']],
  [/^carne|ternera/i, ['Ternera salteada con pimientos', 'Carne picada con tomate', 'Ternera a la plancha con chimichurri']],
  [/legumbre|garbanzo|lenteja|alubia/i, ['Garbanzos crujientes con especias', 'Ensalada de lentejas', 'Chili de alubias', 'Hummus con crudités']],
  [/patata/i, ['Patata al horno con pimentón', 'Patata rellena']],
];
export function ideasFor(items, max = 6) {
  const lists = IDEAS.filter(([re]) => items.some((x) => re.test(x.n))).map(([, l]) => l), out = [];
  for (let i = 0; out.length < max && lists.some((l) => l[i]); i++) for (const l of lists) if (l[i] && out.length < max) out.push(l[i]);
  return out;
}

// Para llegar a la cena sin arrasar: [nombre, kcal, proteína, raciones]
export const STARTERS = [['Vaso de gazpacho', 90, 2, 1], ['Tomate aliñado', 80, 1, 1], ['Zanahoria con hummus', 120, 4, 1], ['Taza de caldo', 30, 2, 0], ['Yogur natural', 90, 6, 0]];

export const PLANS = [
  ['llego a la cena con mucha hambre', 'empiezo por un entrante y espero 10 minutos antes de servir el plato'],
  ['hoy juego por la tarde', 'meriendo una o dos horas antes, aunque no tenga hambre'],
  ['me aburro en casa el fin de semana', 'tiro el dado del dragón antes de abrir la nevera'],
  ['quedo a comer o cenar fuera', 'elijo plato antes de llegar y la comida siguiente vuelvo a mi menú'],
  ['tomo una cerveza con amigos', 'alterno cada una con agua'],
  ['me salto un día', 'apunto la siguiente comida y sigo, sin compensar'],
];

// Aventuras cortas para cuando el hambre es aburrimiento.
export const QUESTS = [
  ['paseo', 'Patrulla del valle', 'Sal 15 minutos sin rumbo. Vuelve con una foto de algo raro.'],
  ['cocina', 'Alquimia de domingo', 'Cocina hoy una base para dos comidas de la semana.'],
  ['especia', 'Especia misteriosa', 'Dale a una verdura una especia que casi nunca uses. Al horno, nunca hervida.'],
  ['llama', 'Mensajero', 'Llama a alguien con quien hace tiempo que no hablas.'],
  ['musica', 'Baile del dragón', 'Tres canciones a todo volumen. Bailar mal puntúa igual.'],
  ['cajon', 'El cajón maldito', 'Ordena un solo cajón. Uno. Ya sabes cuál.'],
  ['golpe', 'Escuela de la pista', 'Mira 10 minutos de vídeo sobre un golpe que quieras mejorar.'],
  ['estira', 'Dragón de goma', 'Estira 10 minutos caderas, hombros y gemelos, sin dolor.'],
  ['ducha', 'Cascada', 'Date una ducha larga, sin móvil.'],
  ['lee', 'Pergamino antiguo', 'Lee 10 páginas de ese libro que te mira desde la mesilla.'],
  ['mochila', 'Mochila lista', 'Deja preparada la bolsa de deporte y la merienda de mañana.'],
  ['siesta', 'Hibernación táctica', 'Túmbate 20 minutos. El dragón vigila.'],
];

// ---------- voz ----------
const SAY = {
  egg: ['Toc, toc. ¿Quién es? Un huevo. Vuelve mañana.', 'Aquí dentro hay poco sitio y ninguna wifi.'],
  perfect: ['Todo hecho. Voy a presumir con las gárgolas.', 'Día redondo. Como yo después de cenar.', 'Ni un hueco. He llorado un poco de lava.'],
  low: ['A la bestia le quedan dos telediarios.', 'Un empujón más y la bestia pide las vacaciones.'],
  active: ['Buen trabajo. Hoy he crecido un poco, sobre todo de ego.', 'Vamos tan bien que he ensayado mi pose de estatua.', 'Hoy he quemado cero cosas sin querer. Récord.'],
  some: ['Me he despertado. ¿Seguimos o finjo que duermo?', 'Ya tengo un ojo abierto. El otro negocia.', 'Calentando motores. Bueno, lava.'],
  back: ['Te guardaba el sitio. Y calentito.', 'Has vuelto. No he tocado nada. Casi nada.'],
  sleep: ['Zzz… cinco minutos más… o cinco siglos…', 'Zzz… no soy vago, ahorro fuego…', 'Zzz… despiértame y te cuento un secreto…'],
  duel: ['Hoy hay combate. He afilado las garras y la pala.', 'Día de liga. Yo pongo el fuego y tú la derecha.', 'He estudiado a la bestia. Conclusión: es fea.', 'Tranqui, estoy tranquilo. ¿Estás tranquilo? Yo sí. ¿Y tú?'],
  eve: ['Mañana, combate. Cena sin prisas y a la cueva pronto.', 'Mañana toca liga. Deja la bolsa lista y yo vigilo la puerta.', 'Víspera de combate: hidratos en la cena y ocho horas de ronquidos.'],
  duelg: ['¡Ha caído! Ya he encargado la estatua.', '¡Combate ganado! He rugido tan fuerte que ha nevado.'],
  duelp: ['Se ha ido cojeando. La próxima vez no corre tanto.', 'Hoy ganó por poco. Yo la vi sudar.'],
  duelj: ['Combate librado. El marcador, entre nosotros.', 'Has estado en la arena. Eso es lo que cuenta la leyenda.'],
  tickle: ['¡Jajaja! ¡En las escamas no!', 'Una vez estornudé en una barbacoa. Quedó muy hecha.', '¿Sabes por qué no juego al escondite? Por el humo.', 'Mi golpe secreto es la bandeja. La de horno.', 'De pequeño quería ser lagartija. Menos presión.', 'Hago cardio: persigo mi propia cola.', 'Mi signo del zodiaco es Chimenea.', 'Brócoli hervido: ni los trolls. Al horno, hablamos.'],
};
const hash = (t) => [...t].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
export const say = (k, seed) => SAY[k][hash(k + seed) % SAY[k].length];
