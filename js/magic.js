// Ingredientes mágicos: reconoce fruta, verdura, legumbre y pescado por el nombre. Sin DOM.
export const MAGIC = [
  { id: 'f', name: 'Fruta', color: '#E0574F', art: '<path d="M12 8c-6-3-9 1-8 6 1 5 4 8 8 6 4 2 7-1 8-6 1-5-2-9-8-6Z"/><path d="M12 8c0-3 1-5 4-6"/>' },
  { id: 'v', name: 'Verdura', color: '#3E9A5B', art: '<path d="M14 9c2 4-5 11-10 12 1-5 8-12 10-12ZM14 9c0-3 1-5 3-7M15 10c3 0 5-1 7-3M14.5 9.5c2-2 3.5-3 5.5-5.5M9 14l2 2"/>' },
  { id: 'l', name: 'Legumbre', color: '#A9713B', art: '<path d="M3 8c3 9 12 13 18 8-1 5-7 6-11 4C5 18 2 13 3 8ZM3 8c5 0 14 3 18 8"/><circle cx="8" cy="13" r="1.2"/><circle cx="12" cy="16" r="1.2"/><circle cx="16.5" cy="17.5" r="1"/>' },
  { id: 'p', name: 'Pescado', color: '#3B82B0', art: '<path d="M2 12c4-7 11-7 16 0-5 7-12 7-16 0ZM18 12l4-5v10Z"/><circle cx="7" cy="11" r=".8"/>' },
];
const NOT = /\b(zumos?|mermeladas?|tartas?|helados?|refrescos?|yogur(es)?|siropes?|caramelos?|aromas?|bizcochos?) (de |con sabor a )[a-z]+/g;
const RE = {
  f: /\b(frutas?|manzanas?|peras?|platanos?|naranjas?|mandarinas?|kiwis?|fresas?|fresones|melon|sandia|uvas?|pina|mangos?|melocoton(es)?|arandanos?|frambuesas?|moras|cerezas?|ciruelas?|albaricoques?|nectarinas?|granada|papaya|pomelos?|macedonia)\b/,
  v: /\b(verduras?|hortalizas?|ensaladas?|tomates?(?! frito)|brocoli|calabac(in|ines)|berenjenas?|pimientos?|espinacas?|zanahorias?|lechuga|judias verdes|coliflor|champinon(es)?|setas?|esparragos?|pepinos?|pisto|gazpacho|salmorejo|alcachofas?|puerros?|calabaza|acelgas?|repollo|cebolla|crudites|guisantes|remolacha|escalivada|menestra|rucula|canonigos)\b/,
  l: /\b(legumbres?|lentejas?|garbanzos?|alubias?|judias?(?! verde)|fabes|habas?|humm?us|fabada|falafel|edamames?|cocido (madrileno|montanes|de garbanzos)|chili)\b/,
  p: /\b(pescados?|salmon|atun|merluza|bacalao|sardinas?|caballa|boquerones|boqueron|anchoas?|lubina|lenguado|trucha|bonito|emperador|gambas?|langostinos?|mariscos?|mejillon(es)?|almejas?|pulpo|calamar(es)?|sepia|chipiron(es)?|gulas?|sushi|ceviche)\b/,
};
export function tagsOf(text) {
  const t = String(text).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(NOT, ' ');
  return MAGIC.map((m) => m.id).filter((k) => RE[k].test(t));
}
