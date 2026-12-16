// Client-safe game content: categories, the things to name, countries and cursor colours.

export const TOTAL_ROUNDS = 10;
export const MAX_PLAYERS = 8;
export const MIN_PLAYERS = 2;
export const MAX_NAME_LENGTH = 16;
export const MAX_ANSWER_LENGTH = 40;

export type Item = {
  id: string;
  /** Some of the names this thing gets around the Spanish- and Portuguese-speaking world. */
  names: string;
};

export type Category = {
  id: string;
  label: string;
  blurb: string;
  items: Item[];
};

export const CATEGORIES: Category[] = [
  {
    id: "dulces",
    label: "Dulces y antojos",
    blurb: "Lo que pides en el quiosco",
    items: [
      { id: "palomitas", names: "palomitas, pochoclo, cotufas, canchita, crispetas, pipoca" },
      { id: "piruleta", names: "piruleta, chupetín, paleta, chupeta, pirulito, chupa-chupa" },
      { id: "algodon", names: "algodón de azúcar, copo de azúcar, algodão-doce" },
      { id: "tarta", names: "tarta, pastel, torta, queque, bolo" },
      { id: "nubes", names: "nubes, malvaviscos, masmelos, bombones, marshmallow" },
      { id: "magdalena", names: "magdalena, muffin, panqué, ponqué, queque, bolinho" },
      { id: "gominolas", names: "gominolas, chuches, gomitas, gomas, balas de goma" },
      { id: "polo", names: "polo, paleta, helado de palito, chupete, picolé, gelado de gelo" },
      { id: "galleta", names: "galleta, galletita, bolacha, biscoito" },
      { id: "chicle", names: "chicle, goma de mascar, chiclete, pastilha elástica" },
    ],
  },
  {
    id: "frutas",
    label: "Frutas y verduras",
    blurb: "La compra en el mercado",
    items: [
      { id: "aguacate", names: "aguacate, palta, abacate" },
      { id: "fresa", names: "fresa, frutilla, morango" },
      { id: "melocoton", names: "melocotón, durazno, pêssego" },
      { id: "platano", names: "plátano, banana, cambur, guineo, banano" },
      { id: "maiz", names: "mazorca, elote, choclo, jojoto, milho, maçaroca" },
      {
        id: "judias",
        names: "judías verdes, ejotes, chauchas, vainitas, porotos verdes, vagem, feijão-verde",
      },
      { id: "pina", names: "piña, ananá, abacaxi, ananás" },
      { id: "patata", names: "patata, papa, batata" },
      { id: "guisantes", names: "guisantes, arvejas, chícharos, petit pois, ervilhas" },
      { id: "cacahuetes", names: "cacahuetes, maní, cacahuates, amendoim" },
    ],
  },
  {
    id: "ropa",
    label: "Ropa",
    blurb: "Lo que hay en tu armario",
    items: [
      { id: "camiseta", names: "camiseta, remera, playera, polera, franela, polo, t-shirt" },
      {
        id: "jersey",
        names: "jersey, suéter, pulóver, chompa, chaleco, buzo, camisola, blusa de frio",
      },
      {
        id: "vaqueros",
        names: "vaqueros, tejanos, jeans, pantalones de mezclilla, calça jeans, calças de ganga",
      },
      {
        id: "zapatillas",
        names: "zapatillas, tenis, championes, zapatos deportivos, tênis, sapatilhas",
      },
      {
        id: "chaqueta",
        names: "chaqueta, cazadora, chamarra, campera, casaca, chompa, jaqueta, casaco",
      },
      { id: "calcetines", names: "calcetines, medias, meias, peúgas" },
      {
        id: "banador",
        names: "bañador, traje de baño, malla, short de baño, sunga, calções de banho",
      },
      { id: "chanclas", names: "chanclas, ojotas, chancletas, sayonaras, hawaianas, chinelos" },
      { id: "sudadera", names: "sudadera, buzo, polerón, canguro, suéter, moletom, sweat" },
      { id: "gafas", names: "gafas, lentes, anteojos, espejuelos, óculos" },
    ],
  },
  {
    id: "papeleria",
    label: "Papelería",
    blurb: "Lo que llevas en la mochila",
    items: [
      {
        id: "boligrafo",
        names: "bolígrafo, boli, lapicera, birome, pluma, lapicero, esfero, caneta, esferográfica",
      },
      {
        id: "grapadora",
        names: "grapadora, engrapadora, abrochadora, corchetera, cosedora, grampeador, agrafador",
      },
      { id: "celo", names: "celo, cinta adhesiva, cinta scotch, diurex, durex, teipe, fita-cola" },
      { id: "goma", names: "goma, borrador, goma de borrar, borracha" },
      {
        id: "rotulador",
        names: "rotulador, marcador, plumón, fibra, plumones, canetinha, marcador",
      },
      {
        id: "sacapuntas",
        names: "sacapuntas, tajador, tajalápiz, afilalápices, apontador, afia-lápis",
      },
      { id: "chincheta", names: "chincheta, chinche, tachuela, chinches, percevejo, pionés" },
      {
        id: "subrayador",
        names: "subrayador, resaltador, marcatextos, destacador, marca-texto, sublinhador",
      },
      { id: "carpeta", names: "carpeta, fólder, cartapacio, pasta, capa" },
      { id: "estuche", names: "estuche, cartuchera, lapicera, plumier, estojo" },
    ],
  },
  {
    id: "casa",
    label: "Casa y calle",
    blurb: "Lo de todos los días",
    items: [
      {
        id: "fregona",
        names: "fregona, trapeador, mopa, lampazo, coleto, mocho, esfregona, esfregão",
      },
      { id: "grifo", names: "grifo, canilla, llave, caño, pluma, torneira" },
      {
        id: "nevera",
        names: "nevera, frigorífico, heladera, refrigerador, refri, geladeira, frigorífico",
      },
      { id: "bombilla", names: "bombilla, foco, bombillo, ampolleta, lamparita, lâmpada" },
      {
        id: "pajita",
        names: "pajita, sorbete, popote, pitillo, bombilla, cañita, canudo, palhinha",
      },
      { id: "movil", names: "móvil, celular, telemóvel" },
      {
        id: "portatil",
        names: "portátil, ordenador, computadora, laptop, notebook, compu, computador",
      },
      {
        id: "autobus",
        names: "autobús, bus, camión, colectivo, guagua, micro, buseta, ônibus, autocarro",
      },
      { id: "piscina", names: "piscina, alberca, pileta" },
      { id: "mando", names: "mando, control remoto, comando, controle remoto" },
    ],
  },
];

export function getCategory(id: string | null | undefined): Category | undefined {
  return CATEGORIES.find((c) => c.id === id);
}

export function getItem(id: string | null | undefined): Item | undefined {
  for (const c of CATEGORIES) {
    const found = c.items.find((i) => i.id === id);
    if (found) return found;
  }
  return undefined;
}

export type Country = { code: string; name: string; flag: string };

export const COUNTRIES: Country[] = [
  { code: "ES", name: "España", flag: "🇪🇸" },
  { code: "BR", name: "Brasil", flag: "🇧🇷" },
  { code: "PT", name: "Portugal", flag: "🇵🇹" },
  { code: "AR", name: "Argentina", flag: "🇦🇷" },
  { code: "BO", name: "Bolivia", flag: "🇧🇴" },
  { code: "CL", name: "Chile", flag: "🇨🇱" },
  { code: "CO", name: "Colombia", flag: "🇨🇴" },
  { code: "CR", name: "Costa Rica", flag: "🇨🇷" },
  { code: "CU", name: "Cuba", flag: "🇨🇺" },
  { code: "EC", name: "Ecuador", flag: "🇪🇨" },
  { code: "SV", name: "El Salvador", flag: "🇸🇻" },
  { code: "GT", name: "Guatemala", flag: "🇬🇹" },
  { code: "GQ", name: "Guinea Ecuatorial", flag: "🇬🇶" },
  { code: "HN", name: "Honduras", flag: "🇭🇳" },
  { code: "MX", name: "México", flag: "🇲🇽" },
  { code: "NI", name: "Nicaragua", flag: "🇳🇮" },
  { code: "PA", name: "Panamá", flag: "🇵🇦" },
  { code: "PY", name: "Paraguay", flag: "🇵🇾" },
  { code: "PE", name: "Perú", flag: "🇵🇪" },
  { code: "PR", name: "Puerto Rico", flag: "🇵🇷" },
  { code: "DO", name: "República Dominicana", flag: "🇩🇴" },
  { code: "UY", name: "Uruguay", flag: "🇺🇾" },
  { code: "VE", name: "Venezuela", flag: "🇻🇪" },
  { code: "XX", name: "Otro país", flag: "🌍" },
];

export function getCountry(code: string): Country {
  return COUNTRIES.find((c) => c.code === code) ?? { code: "XX", name: "Otro país", flag: "🌍" };
}

export type CursorColor = { id: string; bg: string; fg: string };

/** One per seat: a room holds at most MAX_PLAYERS players. */
export const CURSOR_COLORS: CursorColor[] = [
  { id: "hi-vis", bg: "var(--hi-vis)", fg: "var(--ink)" },
  { id: "pink", bg: "var(--pink)", fg: "var(--ink)" },
  { id: "sage", bg: "var(--sage)", fg: "var(--ink)" },
  { id: "bone", bg: "var(--bone)", fg: "var(--ink)" },
  { id: "magenta", bg: "var(--magenta)", fg: "var(--bone)" },
  { id: "butter", bg: "var(--butter)", fg: "var(--ink)" },
  { id: "red", bg: "var(--red)", fg: "var(--bone)" },
  { id: "ink", bg: "var(--ink)", fg: "var(--bone)" },
];

export function getCursorColor(id: string): CursorColor {
  return (
    CURSOR_COLORS.find((c) => c.id === id) ?? { id: "bone", bg: "var(--bone)", fg: "var(--ink)" }
  );
}
