// Contenido del mundo. Solo datos: cambiar un texto aquí no toca las reglas.

export const REGIONS = [
  ['Bosque de las Brasas', 'El faro de la cima se apagó hace cien inviernos. Encuentras entre los helechos lo único que aún conserva su calor: un huevo de dragón.'],
  ['Puente de los Susurros', 'El puente repite tus dudas en voz alta. Al tercer paso descubres que, si no contestas, se calla.'],
  ['Aldea Colgante', 'Los vecinos llevan años sin ver subir a nadie. Te regalan una manta y una pregunta: «¿Y si esta vez sí?».'],
  ['Minas de Sal', 'En la oscuridad cuentas pasos en vez de metros. Sales por el otro lado sin haberte dado cuenta.'],
  ['Mirador del Gigante', 'La mitad de la montaña queda a tus pies. El gigante dormido abre un ojo, te reconoce y te deja pasar.'],
  ['Biblioteca Helada', 'Un libro lleva tu nombre. Las primeras páginas son difíciles; las últimas siguen en blanco.'],
  ['Desfiladero del Viento', 'El viento empuja en contra unos días y a favor otros. Aprendes a caminar con los dos.'],
  ['Jardín de Escarcha', 'Aquí florece lo que se riega a diario. Tu dragón entierra una escama y brota una luz.'],
  ['Puerta de las Estrellas', 'La puerta no tiene cerradura. Solo se abre a quien ha vuelto después de caerse.'],
  ['El Faro', 'Tu dragón toma aire y sopla. La llama prende, y todo el valle levanta la vista.'],
];

export const BEASTS = [
  { id: 'golem', name: 'Gólem del Sofá', weak: 'steps', hint: 'Los pasos lo agrietan', look: { body: '#7C8A83', dark: '#56635D', horns: 0, eyes: 2, teeth: 2, shape: 'rock' } },
  { id: 'fog', name: 'Niebla del Olvido', weak: 'meals', hint: 'Se disipa cuando apuntas comidas', look: { body: '#8FA9C4', dark: '#647F9C', horns: 0, eyes: 3, teeth: 0, shape: 'cloud' } },
  { id: 'goblin', name: 'Duende del Picoteo', weak: 'kitchen', hint: 'Teme las cocinas cerradas tras la cena', look: { body: '#7FA650', dark: '#557433', horns: 0, ears: 1, eyes: 2, teeth: 3, shape: 'blob' } },
  { id: 'troll', name: 'Trol Perezoso', weak: 'move', hint: 'No aguanta un entreno', look: { body: '#B0805A', dark: '#7D5638', horns: 2, eyes: 1, teeth: 2, shape: 'blob' } },
  { id: 'slime', name: 'Limo de Azúcar', weak: 'veg', hint: 'La fruta y la verdura lo deshacen', look: { body: '#E58BA8', dark: '#B85D7C', horns: 0, eyes: 2, teeth: 0, shape: 'slime' } },
  { id: 'owl', name: 'Búho Insomne', weak: 'sleep', hint: 'Se va si duermes 7 horas', look: { body: '#6D6AA8', dark: '#494682', horns: 2, eyes: 2, big: 1, teeth: 0, shape: 'blob' } },
  { id: 'wolf', name: 'Lobo Hambriento', weak: 'protein', hint: 'La proteína lo amansa', look: { body: '#64727D', dark: '#414C55', horns: 0, ears: 1, eyes: 2, teeth: 4, shape: 'rock' } },
  { id: 'doubt', name: 'Espectro de la Duda', weak: 'weigh', hint: 'Mirar la báscula sin miedo lo desvanece', look: { body: '#4E8F8A', dark: '#2F6662', horns: 0, eyes: 2, big: 1, teeth: 0, shape: 'slime' } },
];

// Bestias mayores: una por enfrentamiento de liga.
export const BOSSES = [
  { name: 'Minotauro de la Volea', trophy: 'Cuerno', line: 'Embiste cada bola. Frenar, no sabe.', look: { body: '#9A5B3C', dark: '#6B3A24', horns: 2, ears: 1, eyes: 2, teeth: 2, shape: 'rock' } },
  { name: 'Hidra del Globo', trophy: 'Escama', line: 'Tres cabezas y todas miran al cielo.', look: { body: '#3F8F6B', dark: '#256048', horns: 0, eyes: 3, teeth: 4, shape: 'slime' } },
  { name: 'Cíclope del Remate', trophy: 'Monóculo', line: 'Pega fortísimo. Calcula distancias regular.', look: { body: '#6E7FB8', dark: '#475489', horns: 2, eyes: 1, teeth: 3, shape: 'blob' } },
  { name: 'Coloso de Cristal', trophy: 'Esquirla', line: 'Todo le rebota. Las críticas, también.', look: { body: '#7FB4C4', dark: '#4C8293', horns: 0, eyes: 2, big: 1, teeth: 2, shape: 'rock' } },
  { name: 'Quimera de la Bandeja', trophy: 'Garra', line: 'Mitad león, mitad cabra, mitad camarera.', look: { body: '#C98A3A', dark: '#8E5B1D', horns: 2, ears: 1, eyes: 2, teeth: 4, shape: 'blob' } },
  { name: 'Basilisco de la Red', trophy: 'Colmillo', line: 'Si le miras a los ojos, fallas la fácil.', look: { body: '#7D9A3C', dark: '#546B22', horns: 0, eyes: 2, big: 1, teeth: 4, shape: 'slime' } },
  { name: 'Tormenta del Contrapared', trophy: 'Rayo', line: 'Nadie sabe por dónde sale. Ella tampoco.', look: { body: '#7A6BA8', dark: '#4F4379', horns: 2, eyes: 3, teeth: 0, shape: 'cloud' } },
  { name: 'Señor del Punto de Oro', trophy: 'Corona', line: 'Llega tarde, pero siempre al momento importante.', look: { body: '#A83A4B', dark: '#74202F', horns: 2, eyes: 2, teeth: 4, shape: 'rock' } },
];

export const RELICS = [
  ['boots', 'Botas del Primer Paso', 'Gastadas por delante, como debe ser.', 'boot'],
  ['lamp', 'Farol de Medianoche', 'Alumbra solo el siguiente paso. Basta.', 'flame'],
  ['shield', 'Escudo Abollado', 'Cada golpe es un día que no te rendiste.', 'shield'],
  ['potion', 'Poción de Agua Clara', 'La receta es muy corta.', 'drop'],
  ['key', 'Llave de la Despensa', 'Abre. También cierra.', 'lock'],
  ['feather', 'Pluma de Grifo', 'Pesa menos de lo que esperabas.', 'leaf'],
  ['moonstone', 'Piedra de Luna', 'Brilla más cuanto antes te acuestas.', 'moon'],
  ['storm', 'Rayo Embotellado', 'No agitar antes de entrenar.', 'bolt'],
  ['chalice', 'Cáliz del Banquete', 'Celebra sin vaciarse.', 'glass'],
  ['tent', 'Tienda Infinita', 'Descansar también es avanzar.', 'tent'],
  ['compass', 'Brújula Terca', 'No señala el norte: señala tu porqué.', 'star'],
  ['scale', 'Balanza Sincera', 'Dice un número. No dice quién eres.', 'scale'],
  ['banner', 'Estandarte Remendado', 'Se rompió. Lo cosiste.', 'route'],
  ['egg', 'Cáscara de Dragón', 'Un recuerdo de cuando cabía en tu mano.', 'egg'],
  ['wave', 'Caracola de la Calma', 'Si escuchas, el antojo ya se va.', 'wave'],
  ['crown', 'Corona Olvidada', 'Te esperaba en el último cofre.', 'crown'],
].map(([id, name, text, icon]) => ({ id, name, text, icon }));

export const STAGES = [
  { days: 0, name: 'Huevo' }, { days: 3, name: 'Cría' }, { days: 21, name: 'Dragón joven' },
  { days: 75, name: 'Dragón' }, { days: 200, name: 'Dragón ancestral' },
];

export const SHOP = [
  { id: 'ember', kind: 'color', name: 'Escamas de brasa', cost: 0, c: ['#E8703A', '#B94A1C', '#FFD9A0'] },
  { id: 'moss', kind: 'color', name: 'Escamas de musgo', cost: 120, c: ['#5E9E57', '#3B7138', '#E6EFB4'] },
  { id: 'ice', kind: 'color', name: 'Escamas de hielo', cost: 400, c: ['#5AA5D1', '#35749E', '#E2F4FB'] },
  { id: 'night', kind: 'color', name: 'Escamas de noche', cost: 1000, c: ['#55549B', '#37356F', '#C9C6F0'] },
  { id: 'gold', kind: 'color', name: 'Escamas de oro', cost: 2500, c: ['#E3A72F', '#A87310', '#FFF1C2'] },
  { id: 'scarf', kind: 'hat', name: 'Bufanda', cost: 80 },
  { id: 'glasses', kind: 'hat', name: 'Gafas de sabio', cost: 300 },
  { id: 'wizard', kind: 'hat', name: 'Sombrero de mago', cost: 700 },
  { id: 'crown', kind: 'hat', name: 'Corona', cost: 1800 },
];
