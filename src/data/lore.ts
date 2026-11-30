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
];

export function getLoreText(text: LocalizedText, lang: Lang): string {
  return text[lang] ?? text.pt;
}
