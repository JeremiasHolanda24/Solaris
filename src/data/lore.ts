import type { Lang } from '../i18n';

export interface LocalizedText {
  pt: string;
  en: string;
}

export interface LoreEntry {
  id: string;
  category: 'mission' | 'sentinels';
  title: LocalizedText;
  classification: LocalizedText;
  summary: LocalizedText;
  imageSrc: string;
}

export const LORE_ENTRIES: LoreEntry[] = [
  {
    id: 'solaris-mission',
    category: 'mission',
    title: {
      pt: 'Sonda Solaris',
      en: 'Solaris Probe',
    },
    classification: {
      pt: 'Nave de Reconhecimento · Observatório Meridiano',
      en: 'Reconnaissance Craft · Meridian Observatory',
    },
    summary: {
      pt: 'Construída com casco de marfim cerâmico e aros de latão calibrado, a Solaris foi enviada ao cinturão externo para reativar os meridianos do Grande Astrolábio. Ao coletar centelhas de energia solar, seu núcleo entra em Sobrecarga e abre passagem pelas defesas orbitais.',
      en: 'Built with a ceramic ivory hull and calibrated brass rings, Solaris was dispatched to the outer belt to reignite the Great Astrolabe meridians. Gathering solar Sparks drives its core into Overdrive, cutting straight through orbital defenses.',
    },
    imageSrc: '/src/assets/images/solaris_player_ship_1795180787643.jpg',
  },
  {
    id: 'astrolabe-belt',
    category: 'mission',
    title: {
      pt: 'O Grande Astrolábio',
      en: 'The Great Astrolabe',
    },
    classification: {
      pt: 'Relíquia Orbital · Setor 04',
      en: 'Orbital Relic · Sector 04',
    },
    summary: {
      pt: 'Os anéis dourados que giram sob a arena são restos de um antigo instrumento astronômico erguido para mapear eclipses e correntes solares. Sem manutenção há séculos, seus autômatos sentinelas passaram a tratar qualquer nave tripulada como anomalia.',
      en: 'The golden rings turning beneath the arena are remnants of an ancient astronomical instrument forged to chart eclipses and solar currents. Unmaintained for centuries, its Sentinel automatons now flag every piloted ship as an anomaly.',
    },
    imageSrc: '/src/assets/images/solaris_title_backdrop_1795179612479.jpg',
  },
  {
    id: 'sentinel-scout',
    category: 'sentinels',
    title: {
      pt: 'Vigia',
      en: 'Scout',
    },
    classification: {
      pt: 'Interceptador Leve · Casco de Bronze',
      en: 'Light Interceptor · Bronze Hull',
    },
    summary: {
      pt: 'Unidade de patrulha rápida desenhada para cercar invasores em curvas fechadas. Frágil isoladamente, torna-se perigosa quando coordena ataques em enxame pelos flancos.',
      en: 'Fast patrol unit built to box intruders in with tight turns. Fragile on its own, it becomes lethal when swarming across your flanks.',
    },
    imageSrc: '/src/assets/images/solaris_enemy_scout_1795181299986.jpg',
  },
  {
    id: 'sentinel-striker',
    category: 'sentinels',
    title: {
      pt: 'Investida',
      en: 'Striker',
    },
    classification: {
      pt: 'Caça de Investida · Liga Coral',
      en: 'Charge Fighter · Coral Alloy',
    },
    summary: {
      pt: 'Interceptador de lâminas duplas que suspende o voo para calibrar um feixe de mira antes de disparar em linha reta. O melhor contra-ataque é usar o Impulso no instante em que o feixe trava.',
      en: 'Twin-blade interceptor that brakes mid-flight to lock an aiming laser before lunging straight ahead. Trigger your Dash the moment the beam locks on.',
    },
    imageSrc: '/src/assets/images/solaris_enemy_striker_1795181300757.jpg',
  },
  {
    id: 'sentinel-bastion',
    category: 'sentinels',
    title: {
      pt: 'Bastião',
      en: 'Bastion',
    },
    classification: {
      pt: 'Canhoneira Pesada · Placas de Latão',
      en: 'Heavy Gunship · Brass Plating',
    },
    summary: {
      pt: 'Guardião blindado de longo alcance que orbita o alvo enquanto carrega seu reator central. Dispara esferas energizadas de alto calibre que forçam a Solaris a mudar constantemente de trajetória.',
      en: 'Armored long-range guardian that orbits its target while charging its central reactor. Fires heavy energized spheres that force Solaris to keep shifting course.',
    },
    imageSrc: '/src/assets/images/solaris_enemy_bastion_1795181300327.jpg',
  },
  {
    id: 'sentinel-splitter',
    category: 'sentinels',
    title: {
      pt: 'Núcleo',
      en: 'Core',
    },
    classification: {
      pt: 'Drone Articulado · Conduto Turquesa',
      en: 'Articulated Drone · Turquoise Conduit',
    },
    summary: {
      pt: 'Formado por dois cascos crescentes acoplados a um núcleo de engrenagens celestes. Quando sua estrutura colapsa, as metades se separam em dois batedores velozes.',
      en: 'Formed from two crescent shells bound to a celestial gear core. When its frame shatters, both halves split into fast-moving mini scouts.',
    },
    imageSrc: '/src/assets/images/solaris_enemy_splitter.png',
  },
  {
    id: 'sentinel-wraith',
    category: 'sentinels',
    title: {
      pt: 'Espectro',
      en: 'Wraith',
    },
    classification: {
      pt: 'Interceptador Fantasma · Onda 11+',
      en: 'Phantom Interceptor · Wave 11+',
    },
    summary: {
      pt: 'Evolução de segunda geração com asas em crescente e propulsores violeta. Executa aproximações sinuosas em alta velocidade para desviar de rajadas frontais.',
      en: 'Second-generation crescent-wing hunter with violet thrusters. Weaves along tight sinusoidal arcs at high speed to evade head-on volleys.',
    },
    imageSrc: '/src/assets/images/solaris_enemy_wraith_1797594193326.jpg',
  },
  {
    id: 'sentinel-lancer',
    category: 'sentinels',
    title: {
      pt: 'Lanceiro',
      en: 'Lancer',
    },
    classification: {
      pt: 'Caça de Precisão · Onda 11+',
      en: 'Rail Sniper · Wave 11+',
    },
    summary: {
      pt: 'Sucessor do Investida equipado com canhões duplos de trilho coral. Suspende os propulsores ao travar a mira para disparar duas lanças de plasma em alta velocidade.',
      en: 'Striker successor armed with twin coral rail prongs. Locks its aiming line mid-flight before firing a rapid twin-lance plasma burst.',
    },
    imageSrc: '/src/assets/images/solaris_enemy_lancer_1797594193613.jpg',
  },
  {
    id: 'sentinel-aegis',
    category: 'sentinels',
    title: {
      pt: 'Égide',
      en: 'Aegis',
    },
    classification: {
      pt: 'Dreadnought Orbital · Onda 11+',
      en: 'Orbital Dreadnought · Wave 11+',
    },
    summary: {
      pt: 'Plataforma octogonal de latão reforçado que substitui os antigos Bastiões após a 10ª onda. Orbita o combate disparando leques triplos de esferas de plasma.',
      en: 'Heavy octagonal brass dreadnought that replaces older Bastions past Wave 10. Orbits at mid-range and unleashes three-orb plasma spreads.',
    },
    imageSrc: '/src/assets/images/solaris_enemy_aegis_1797594193680.jpg',
  },
  {
    id: 'sentinel-prism',
    category: 'sentinels',
    title: {
      pt: 'Prisma',
      en: 'Prism',
    },
    classification: {
      pt: 'Sentinela Cristalina · Onda 11+',
      en: 'Crystalline Sentinel · Wave 11+',
    },
    summary: {
      pt: 'Construído com lâminas de turquesa e um reator astrolábico central. Alterna rajadas em cruz de quatro pontas e colapsa liberando estilhaços de energia pura.',
      en: 'Forged with turquoise diamond blades around a celestial prism core. Alternates four-way cross volleys and shatters into a radial plasma burst on collapse.',
    },
    imageSrc: '/src/assets/images/solaris_enemy_prism_1797594193391.jpg',
  },
];

export function getLoreText(text: LocalizedText, lang: Lang): string {
  return text[lang] ?? text.pt;
}
