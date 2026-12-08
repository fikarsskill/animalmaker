import type { AnimalNode, FurParams, Vec3 } from '../types/animal';

export type YakHybridTierId =
  | 'tier1'
  | 't2-longhorn'
  | 't2-belted'
  | 't2-highland'
  | 't2-brahman'
  | 't3-panglima'
  | 't3-frost'
  | 't4-shogun'
  | 't4-glacier'
  | 't5-maharaja'
  | 't5-maharaja-glacier';

export type HolsteinHybridTierId =
  | 'tier1'
  | 't2-panda'
  | 't2-honey'
  | 't2-sabit'
  | 't2-brahman'
  | 't3-marmer'
  | 't3-berry'
  | 't4-shogun-panda'
  | 't4-golden'
  | 't5-maharaja-obsidian'
  | 't5-maharaja-crystal';

export type LonghornHybridTierId =
  | 'tier1'
  | 't2-copper'
  | 't2-panda-belt'
  | 't2-gold-cowboy'
  | 't2-brahman'
  | 't3-brindle'
  | 't3-prairie'
  | 't4-iron-bull'
  | 't4-sunset'
  | 't5-iron-stag'
  | 't5-crystal-stag';

export interface AnimalHybridMeta {
  id: string;
  tier: 1 | 2 | 3 | 4 | 5;
  label: string;
  recipeLabel: string;
  shortSlug: string;
  treeName: string;
}

export const YAK_HYBRID_TIERS: AnimalHybridMeta[] = [
  {
    id: 'tier1',
    tier: 1,
    label: 'Tier 1 · Yak Himalaya (Dasar)',
    recipeLabel: 'Sapi Yak Dasar',
    shortSlug: 't1_yak_himalaya',
    treeName: 'Sapi Yak Himalaya',
  },
  {
    id: 't2-longhorn',
    tier: 2,
    label: 'Tier 2 · Yak Tanduk Panjang',
    recipeLabel: 'Yak × Texas Longhorn',
    shortSlug: 't2_yak_tanduk_panjang',
    treeName: 'Yak Tanduk Panjang',
  },
  {
    id: 't2-belted',
    tier: 2,
    label: 'Tier 2 · Yak Sabuk Salju',
    recipeLabel: 'Yak × Belted Galloway',
    shortSlug: 't2_yak_sabuk_salju',
    treeName: 'Yak Sabuk Salju',
  },
  {
    id: 't2-highland',
    tier: 2,
    label: 'Tier 2 · Yak Tembaga',
    recipeLabel: 'Yak × Highland',
    shortSlug: 't2_yak_tembaga',
    treeName: 'Yak Tembaga',
  },
  {
    id: 't2-brahman',
    tier: 2,
    label: 'Tier 2 · Yak Punuk Putih',
    recipeLabel: 'Yak × Brahman',
    shortSlug: 't2_yak_punuk_putih',
    treeName: 'Yak Punuk Putih',
  },
  {
    id: 't3-panglima',
    tier: 3,
    label: 'Tier 3 · Yak Panglima',
    recipeLabel: 'Quest T2 · Tanduk Panjang × Limousin',
    shortSlug: 't3_yak_panglima',
    treeName: 'Yak Panglima',
  },
  {
    id: 't3-frost',
    tier: 3,
    label: 'Tier 3 · Yak Musim Dingin',
    recipeLabel: 'Quest T2 · Sabuk Salju × Holstein',
    shortSlug: 't3_yak_musim_dingin',
    treeName: 'Yak Musim Dingin',
  },
  {
    id: 't4-shogun',
    tier: 4,
    label: 'Tier 4 · Yak Shogun Obsidian',
    recipeLabel: 'Quest T3 · Yak Panglima × Wagyu',
    shortSlug: 't4_yak_shogun',
    treeName: 'Yak Shogun Obsidian',
  },
  {
    id: 't4-glacier',
    tier: 4,
    label: 'Tier 4 · Yak Gletser',
    recipeLabel: 'Quest T3 · Yak Musim Dingin × Brahman',
    shortSlug: 't4_yak_gletser',
    treeName: 'Yak Gletser',
  },
  {
    id: 't5-maharaja',
    tier: 5,
    label: 'Tier 5 · Yak Maharaja Obsidian',
    recipeLabel: 'Quest T4 Apex · Yak Shogun Obsidian',
    shortSlug: 't5_yak_maharaja_obsidian',
    treeName: 'Yak Maharaja Obsidian',
  },
  {
    id: 't5-maharaja-glacier',
    tier: 5,
    label: 'Tier 5 · Yak Maharaja Gletser',
    recipeLabel: 'Quest T4 Apex · Yak Gletser',
    shortSlug: 't5_yak_maharaja_gletser',
    treeName: 'Yak Maharaja Gletser',
  },
];

export const HOLSTEIN_HYBRID_TIERS: AnimalHybridMeta[] = [
  {
    id: 'tier1',
    tier: 1,
    label: 'Tier 1 · Holstein Coklat (Dasar)',
    recipeLabel: 'Sapi Coklat Holstein Dasar',
    shortSlug: 't1_holstein_dasar',
    treeName: 'Sapi Coklat Holstein',
  },
  {
    id: 't2-panda',
    tier: 2,
    label: 'Tier 2 · Holstein Klasik Panda',
    recipeLabel: 'Holstein × Belted Galloway',
    shortSlug: 't2_holstein_panda',
    treeName: 'Holstein Klasik Panda',
  },
  {
    id: 't2-honey',
    tier: 2,
    label: 'Tier 2 · Holstein Karamel Madu',
    recipeLabel: 'Holstein × Jersey',
    shortSlug: 't2_holstein_karamel',
    treeName: 'Holstein Karamel Madu',
  },
  {
    id: 't2-sabit',
    tier: 2,
    label: 'Tier 2 · Holstein Tanduk Sabit',
    recipeLabel: 'Holstein × Texas Longhorn',
    shortSlug: 't2_holstein_sabit',
    treeName: 'Holstein Tanduk Sabit',
  },
  {
    id: 't2-brahman',
    tier: 2,
    label: 'Tier 2 · Holstein Punuk Mutiara',
    recipeLabel: 'Holstein × Brahman',
    shortSlug: 't2_holstein_punuk',
    treeName: 'Holstein Punuk Mutiara',
  },
  {
    id: 't3-marmer',
    tier: 3,
    label: 'Tier 3 · Holstein Oreo Marmer',
    recipeLabel: 'Quest T2 · Klasik Panda × Wagyu',
    shortSlug: 't3_holstein_marmer',
    treeName: 'Holstein Oreo Marmer',
  },
  {
    id: 't3-berry',
    tier: 3,
    label: 'Tier 3 · Holstein Krim Stroberi',
    recipeLabel: 'Quest T2 · Karamel Madu × Hereford',
    shortSlug: 't3_holstein_stroberi',
    treeName: 'Holstein Krim Stroberi',
  },
  {
    id: 't4-shogun-panda',
    tier: 4,
    label: 'Tier 4 · Holstein Shogun Panda',
    recipeLabel: 'Quest T3 · Oreo Marmer × Limousin',
    shortSlug: 't4_holstein_shogun',
    treeName: 'Holstein Shogun Panda',
  },
  {
    id: 't4-golden',
    tier: 4,
    label: 'Tier 4 · Holstein Putri Susu Emas',
    recipeLabel: 'Quest T3 · Krim Stroberi × Brahman',
    shortSlug: 't4_holstein_emas',
    treeName: 'Holstein Putri Susu Emas',
  },
  {
    id: 't5-maharaja-obsidian',
    tier: 5,
    label: 'Tier 5 · Holstein Maharaja Tinta & Emas',
    recipeLabel: 'Quest T4 Apex · Shogun Panda',
    shortSlug: 't5_holstein_maharaja_obsidian',
    treeName: 'Holstein Maharaja Tinta & Emas',
  },
  {
    id: 't5-maharaja-crystal',
    tier: 5,
    label: 'Tier 5 · Holstein Maharaja Susu Kristal',
    recipeLabel: 'Quest T4 Apex · Putri Susu Emas',
    shortSlug: 't5_holstein_maharaja_kristal',
    treeName: 'Holstein Maharaja Susu Kristal',
  },
];

export const LONGHORN_HYBRID_TIERS: AnimalHybridMeta[] = [
  {
    id: 'tier1',
    tier: 1,
    label: 'Tier 1 · Texas Longhorn (Dasar)',
    recipeLabel: 'Sapi Texas Longhorn Dasar',
    shortSlug: 't1_longhorn_dasar',
    treeName: 'Sapi Texas Longhorn',
  },
  {
    id: 't2-copper',
    tier: 2,
    label: 'Tier 2 · Longhorn Api Tembaga',
    recipeLabel: 'Longhorn × Limousin',
    shortSlug: 't2_longhorn_tembaga',
    treeName: 'Longhorn Api Tembaga',
  },
  {
    id: 't2-panda-belt',
    tier: 2,
    label: 'Tier 2 · Longhorn Sabuk Panda',
    recipeLabel: 'Longhorn × Belted Galloway',
    shortSlug: 't2_longhorn_sabuk_panda',
    treeName: 'Longhorn Sabuk Panda',
  },
  {
    id: 't2-gold-cowboy',
    tier: 2,
    label: 'Tier 2 · Longhorn Coklat Emas',
    recipeLabel: 'Longhorn × Jersey',
    shortSlug: 't2_longhorn_coklat_emas',
    treeName: 'Longhorn Coklat Emas',
  },
  {
    id: 't2-brahman',
    tier: 2,
    label: 'Tier 2 · Longhorn Punuk Baja',
    recipeLabel: 'Longhorn × Brahman',
    shortSlug: 't2_longhorn_punuk_baja',
    treeName: 'Longhorn Punuk Baja',
  },
  {
    id: 't3-brindle',
    tier: 3,
    label: 'Tier 3 · Longhorn Belang Harimau',
    recipeLabel: 'Quest T2 · Api Tembaga × Wagyu',
    shortSlug: 't3_longhorn_belang_harimau',
    treeName: 'Longhorn Belang Harimau',
  },
  {
    id: 't3-prairie',
    tier: 3,
    label: 'Tier 3 · Longhorn Salju Hereford',
    recipeLabel: 'Quest T2 · Coklat Emas × Hereford',
    shortSlug: 't3_longhorn_salju_hereford',
    treeName: 'Longhorn Salju Hereford',
  },
  {
    id: 't4-iron-bull',
    tier: 4,
    label: 'Tier 4 · Longhorn Titan Obsidian',
    recipeLabel: 'Quest T3 · Belang Harimau × Shogun',
    shortSlug: 't4_longhorn_titan_obsidian',
    treeName: 'Longhorn Titan Obsidian',
  },
  {
    id: 't4-sunset',
    tier: 4,
    label: 'Tier 4 · Longhorn Putri Senja',
    recipeLabel: 'Quest T3 · Salju Hereford × Brahman',
    shortSlug: 't4_longhorn_putri_senja',
    treeName: 'Longhorn Putri Senja',
  },
  {
    id: 't5-iron-stag',
    tier: 5,
    label: 'Tier 5 · Longhorn Maharaja Hutan Besi',
    recipeLabel: 'Quest T4 Apex · Titan Obsidian',
    shortSlug: 't5_longhorn_maharaja_hutan_besi',
    treeName: 'Longhorn Maharaja Hutan Besi',
  },
  {
    id: 't5-crystal-stag',
    tier: 5,
    label: 'Tier 5 · Longhorn Maharaja Rusa Salju',
    recipeLabel: 'Quest T4 Apex · Putri Senja',
    shortSlug: 't5_longhorn_maharaja_rusa_salju',
    treeName: 'Longhorn Maharaja Rusa Salju',
  },
];

export function getHybridTiersForPreset(presetId: string): AnimalHybridMeta[] {
  if (presetId === 'sapi-yak') return YAK_HYBRID_TIERS;
  if (presetId === 'sapi-coklat-holstein') return HOLSTEIN_HYBRID_TIERS;
  if (presetId === 'sapi-texas-longhorn') return LONGHORN_HYBRID_TIERS;
  return [];
}

export function getDefaultHybridForPreset(presetId: string): string {
  if (
    presetId === 'sapi-yak' ||
    presetId === 'sapi-coklat-holstein' ||
    presetId === 'sapi-texas-longhorn'
  ) {
    return 'tier1';
  }
  return '';
}

interface SpotSpec {
  id: string;
  name: string;
  position: Vec3;
  rotation?: Vec3;
  scale: Vec3;
  color: string;
  softness: number;
  mirrorX?: boolean;
}

interface YakHybridSpec {
  treeName: string;
  coatColor: string;
  furRoughness?: number;
  bangsColor: string;
  bibColor: string;
  headFurColor?: string;
  skirtColor?: string;
  legColor?: string;
  snoutColor: string;
  tailColor: string;
  hoofColor?: string;
  bellColor?: string;
  bellRoughness?: number;
  bellScale?: Vec3;
  bodyScale?: Vec3;
  humpPosition?: Vec3;
  humpRotation?: Vec3;
  humpScale?: Vec3;
  humpTaper?: number;
  neckScale?: Vec3;
  furOverrides?: Partial<FurParams>;
  horns: {
    position: Vec3;
    rotation: Vec3;
    scale: Vec3;
    taper: number;
    bend: number;
    color: string;
    roughness?: number;
    alignToNormal?: boolean;
    anchorNormal?: Vec3;
  };
  crownHorns?: {
    position: Vec3;
    rotation: Vec3;
    scale: Vec3;
    taper: number;
    bend: number;
    color: string;
    roughness?: number;
  };
  ears?: {
    position?: Vec3;
    rotation?: Vec3;
    scale?: Vec3;
    bend?: number;
    color?: string;
    alignToNormal?: boolean;
    anchorNormal?: Vec3;
  };
  spots?: SpotSpec[];
}

const HYBRID_SPECS: Record<Exclude<YakHybridTierId, 'tier1'>, YakHybridSpec> = {
  't2-longhorn': {
    treeName: 'Yak Tanduk Panjang',
    coatColor: '#36231C',
    bangsColor: '#7A462B',
    bibColor: '#EFE6D8',
    snoutColor: '#6E554B',
    tailColor: '#2B1C16',
    bodyScale: [0.47, 0.41, 0.66],
    humpScale: [0.40, 0.25, 0.23],
    furOverrides: {
      length: 0.25,
      bangsLength: 1.42,
      skirtLength: 2.08,
      tipLightness: 0.35,
    },
    horns: {
      position: [0.27, 0.29, -0.02],
      rotation: [8, 0, -82],
      scale: [0.056, 0.35, 0.056],
      taper: 0.65,
      bend: 0.5,
      color: '#E8DAC2',
      roughness: 0.36,
      alignToNormal: false,
    },
    ears: {
      color: '#36231C',
    },
  },
  't2-belted': {
    treeName: 'Yak Sabuk Salju',
    coatColor: '#1E2026',
    furRoughness: 0.86,
    bangsColor: '#30323B',
    bibColor: '#F5F3EE',
    snoutColor: '#44434A',
    tailColor: '#18191F',
    hoofColor: '#17171B',
    furOverrides: {
      length: 0.24,
      bangsLength: 1.32,
      skirtLength: 2.02,
      tipLightness: 0.28,
    },
    horns: {
      position: [0.24, 0.31, -0.01],
      rotation: [12, 0, -56],
      scale: [0.036, 0.088, 0.036],
      taper: 0.36,
      bend: 0.28,
      color: '#D7D1C8',
      roughness: 0.44,
      alignToNormal: false,
    },
    ears: {
      color: '#1E2026',
    },
    spots: [
      {
        id: 'spot-belt',
        name: 'Sabuk Salju Oreo (360°)',
        position: [0, 0, 0.02],
        scale: [2.4, 2.4, 0.26],
        color: '#F6F4EE',
        softness: 0.045,
      },
    ],
  },
  't2-highland': {
    treeName: 'Yak Tembaga',
    coatColor: '#A85124',
    furRoughness: 0.88,
    bangsColor: '#D1763A',
    bibColor: '#F4ECDC',
    snoutColor: '#C59E89',
    tailColor: '#8B411B',
    hoofColor: '#3E2E26',
    furOverrides: {
      length: 0.265,
      bangsLength: 1.72,
      skirtLength: 2.18,
      tipLightness: 0.38,
    },
    horns: {
      position: [0.25, 0.3, -0.01],
      rotation: [10, 0, -70],
      scale: [0.054, 0.26, 0.054],
      taper: 0.46,
      bend: 0.48,
      color: '#EDE0CA',
      roughness: 0.38,
      alignToNormal: false,
    },
    ears: {
      color: '#A85124',
    },
  },
  't2-brahman': {
    treeName: 'Yak Punuk Putih',
    coatColor: '#EAE3D7',
    furRoughness: 0.82,
    bangsColor: '#F5F0E6',
    bibColor: '#FAF8F2',
    snoutColor: '#91786E',
    tailColor: '#D9D0C3',
    hoofColor: '#4A413D',
    humpPosition: [0, 0.44, 0.14],
    humpRotation: [-14, 0, 0],
    humpScale: [0.42, 0.3, 0.26],
    humpTaper: 0.48,
    furOverrides: {
      length: 0.24,
      bangsLength: 1.28,
      skirtLength: 1.98,
      tipLightness: 0.26,
    },
    horns: {
      position: [0.24, 0.31, -0.01],
      rotation: [10, 0, -58],
      scale: [0.048, 0.19, 0.048],
      taper: 0.4,
      bend: 0.4,
      color: '#DFD2BD',
      roughness: 0.4,
      alignToNormal: false,
    },
    ears: {
      position: [0.405, 0.1, 0.01],
      rotation: [10, 0, -84],
      scale: [0.115, 0.25, 0.115],
      bend: 0.28,
      color: '#E4DCD0',
      alignToNormal: true,
      anchorNormal: [0.95, 0.24, 0.04],
    },
  },
  't3-panglima': {
    treeName: 'Yak Panglima',
    coatColor: '#5C261B',
    furRoughness: 0.84,
    bangsColor: '#9D4F2D',
    bibColor: '#F2E0C8',
    snoutColor: '#7A5144',
    tailColor: '#441B12',
    hoofColor: '#251916',
    bellColor: '#EDA938',
    bellRoughness: 0.2,
    bodyScale: [0.48, 0.42, 0.67],
    humpPosition: [0, 0.43, 0.16],
    humpRotation: [-15, 0, 0],
    humpScale: [0.43, 0.29, 0.25],
    humpTaper: 0.48,
    neckScale: [0.28, 0.19, 0.28],
    furOverrides: {
      length: 0.26,
      bangsLength: 1.48,
      skirtLength: 2.15,
      tipLightness: 0.36,
    },
    horns: {
      position: [0.26, 0.29, 0],
      rotation: [24, 0, -56],
      scale: [0.068, 0.36, 0.068],
      taper: 0.6,
      bend: 0.62,
      color: '#DFCFAF',
      roughness: 0.34,
      alignToNormal: false,
    },
    ears: {
      color: '#5C261B',
    },
  },
  't3-frost': {
    treeName: 'Yak Musim Dingin',
    coatColor: '#2E303B',
    furRoughness: 0.85,
    bangsColor: '#F7F5EF',
    bibColor: '#F7F5EF',
    headFurColor: '#F3F1EB',
    snoutColor: '#8B7976',
    tailColor: '#EAE7DF',
    hoofColor: '#25262E',
    bellColor: '#D6ECFF',
    bellRoughness: 0.2,
    furOverrides: {
      length: 0.26,
      bangsLength: 1.42,
      skirtLength: 2.2,
      tipLightness: 0.36,
    },
    horns: {
      position: [0.24, 0.31, -0.01],
      rotation: [10, 0, -60],
      scale: [0.044, 0.16, 0.044],
      taper: 0.42,
      bend: 0.4,
      color: '#ECE8DF',
      roughness: 0.38,
      alignToNormal: false,
    },
    ears: {
      color: '#2E303B',
    },
    spots: [
      {
        id: 'spot-frost-1',
        name: 'Bercak Salju Panggul',
        position: [0.36, 0.06, -0.34],
        scale: [0.34, 0.28, 0.36],
        color: '#F5F4EE',
        softness: 0.1,
      },
      {
        id: 'spot-frost-2',
        name: 'Bercak Salju Bahu',
        position: [-0.36, 0.1, 0.18],
        scale: [0.32, 0.26, 0.34],
        color: '#F5F4EE',
        softness: 0.1,
      },
      {
        id: 'spot-frost-3',
        name: 'Bercak Salju Punggung',
        position: [0.2, 0.32, -0.1],
        scale: [0.3, 0.24, 0.34],
        color: '#F5F4EE',
        softness: 0.1,
      },
    ],
  },
  't4-shogun': {
    treeName: 'Yak Shogun Obsidian',
    coatColor: '#191A20',
    furRoughness: 0.68,
    bangsColor: '#8892A2',
    bibColor: '#919BA9',
    snoutColor: '#363842',
    tailColor: '#16171C',
    hoofColor: '#16171B',
    bellColor: '#D2DCE8',
    bellRoughness: 0.18,
    bodyScale: [0.49, 0.43, 0.67],
    humpPosition: [0, 0.44, 0.15],
    humpRotation: [-15, 0, 0],
    humpScale: [0.44, 0.3, 0.26],
    humpTaper: 0.5,
    neckScale: [0.29, 0.19, 0.29],
    furOverrides: {
      length: 0.265,
      bangsLength: 1.5,
      skirtLength: 2.2,
      tipLightness: 0.38,
    },
    horns: {
      position: [0.26, 0.29, 0.02],
      rotation: [32, 0, -44],
      scale: [0.066, 0.34, 0.066],
      taper: 0.62,
      bend: 0.68,
      color: '#DCD4C8',
      roughness: 0.3,
      alignToNormal: false,
    },
    ears: {
      color: '#191A20',
    },
  },
  't4-glacier': {
    treeName: 'Yak Gletser',
    coatColor: '#EBF1F6',
    furRoughness: 0.76,
    bangsColor: '#7DA0C4',
    bibColor: '#F6FAFF',
    skirtColor: '#8CA8C4',
    legColor: '#8CA8C4',
    snoutColor: '#6F7E8F',
    tailColor: '#7DA0C4',
    hoofColor: '#2B384A',
    bellColor: '#BEE3FF',
    bellRoughness: 0.18,
    humpPosition: [0, 0.44, 0.14],
    humpRotation: [-14, 0, 0],
    humpScale: [0.43, 0.31, 0.26],
    humpTaper: 0.48,
    furOverrides: {
      length: 0.26,
      bangsLength: 1.46,
      skirtLength: 2.18,
      tipLightness: 0.26,
    },
    horns: {
      position: [0.25, 0.3, 0],
      rotation: [12, 0, -64],
      scale: [0.056, 0.27, 0.056],
      taper: 0.52,
      bend: 0.52,
      color: '#D5E8F7',
      roughness: 0.22,
      alignToNormal: false,
    },
    ears: {
      position: [0.405, 0.1, 0.01],
      rotation: [10, 0, -84],
      scale: [0.115, 0.25, 0.115],
      bend: 0.26,
      color: '#DCE6F0',
      alignToNormal: true,
      anchorNormal: [0.95, 0.24, 0.04],
    },
  },
  't5-maharaja': {
    treeName: 'Yak Maharaja Himalaya',
    coatColor: '#1A2136',
    furRoughness: 0.66,
    bangsColor: '#F4D378',
    bibColor: '#FAF7EF',
    skirtColor: '#E5BD60',
    legColor: '#25314F',
    snoutColor: '#5B6780',
    tailColor: '#F2DC96',
    hoofColor: '#252B3B',
    bellColor: '#FFE058',
    bellRoughness: 0.14,
    bellScale: [0.34, 0.34, 0.34],
    bodyScale: [0.5, 0.43, 0.69],
    humpPosition: [0, 0.45, 0.14],
    humpRotation: [-15, 0, 0],
    humpScale: [0.45, 0.33, 0.27],
    humpTaper: 0.5,
    neckScale: [0.29, 0.19, 0.29],
    furOverrides: {
      length: 0.27,
      bangsLength: 1.56,
      skirtLength: 2.25,
      bibLength: 1.88,
      tipLightness: 0.4,
    },
    horns: {
      position: [0.26, 0.29, 0.01],
      rotation: [18, 0, -68],
      scale: [0.072, 0.42, 0.072],
      taper: 0.64,
      bend: 0.66,
      color: '#F5E4AE',
      roughness: 0.22,
      alignToNormal: false,
    },
    crownHorns: {
      position: [0.14, 0.35, -0.04],
      rotation: [-16, 0, -24],
      scale: [0.04, 0.21, 0.04],
      taper: 0.68,
      bend: -0.28,
      color: '#EBC65E',
      roughness: 0.2,
    },
    ears: {
      position: [0.405, 0.1, 0.01],
      rotation: [10, 0, -80],
      scale: [0.11, 0.22, 0.11],
      bend: 0.24,
      color: '#25304B',
      alignToNormal: true,
      anchorNormal: [0.95, 0.24, 0.04],
    },
    spots: [
      {
        id: 'spot-royal-mantle',
        name: 'Jubah Salju Bahu & Punuk',
        position: [0, 0.34, 0.02],
        scale: [0.44, 0.28, 0.54],
        color: '#E6EFF8',
        softness: 0.12,
      },
    ],
  },
  't5-maharaja-glacier': {
    treeName: 'Yak Maharaja Gletser',
    coatColor: '#EFF5FB',
    furRoughness: 0.7,
    bangsColor: '#7DA0C4',
    bibColor: '#FFFFFF',
    skirtColor: '#8CA8C4',
    legColor: '#7FA2C7',
    snoutColor: '#8FA4BC',
    tailColor: '#7DA0C4',
    hoofColor: '#3C5574',
    bellColor: '#BEE6FF',
    bellRoughness: 0.14,
    bellScale: [0.34, 0.34, 0.34],
    bodyScale: [0.5, 0.43, 0.69],
    humpPosition: [0, 0.45, 0.14],
    humpRotation: [-15, 0, 0],
    humpScale: [0.45, 0.33, 0.27],
    humpTaper: 0.5,
    neckScale: [0.29, 0.19, 0.29],
    furOverrides: {
      length: 0.27,
      bangsLength: 1.56,
      skirtLength: 2.25,
      bibLength: 1.88,
      tipLightness: 0.28,
    },
    horns: {
      position: [0.26, 0.29, 0.01],
      rotation: [18, 0, -68],
      scale: [0.072, 0.42, 0.072],
      taper: 0.64,
      bend: 0.66,
      color: '#EAF4FC',
      roughness: 0.2,
      alignToNormal: false,
    },
    crownHorns: {
      position: [0.14, 0.35, -0.04],
      rotation: [-16, 0, -24],
      scale: [0.04, 0.21, 0.04],
      taper: 0.68,
      bend: -0.28,
      color: '#6F99C7',
      roughness: 0.18,
    },
    ears: {
      position: [0.405, 0.1, 0.01],
      rotation: [10, 0, -80],
      scale: [0.11, 0.22, 0.11],
      bend: 0.24,
      color: '#7DA0C4',
      alignToNormal: true,
      anchorNormal: [0.95, 0.24, 0.04],
    },
    spots: [
      {
        id: 'spot-royal-mantle',
        name: 'Jubah Biru Gletser Bahu & Punuk',
        position: [0, 0.34, 0.02],
        scale: [0.44, 0.28, 0.54],
        color: '#7FA4CC',
        softness: 0.12,
      },
    ],
  },
};

function cloneTree(node: AnimalNode): AnimalNode {
  return JSON.parse(JSON.stringify(node)) as AnimalNode;
}

function makePatternFolderNode(spots: SpotSpec[]): AnimalNode {
  return {
    id: 'patterns-folder',
    name: 'Coat Patterns',
    role: 'folder',
    shape: 'group',
    op: 'union',
    enabled: true,
    mirrorX: false,
    blend: 0,
    color: '#F6F4EE',
    roughness: 0.84,
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    taper: 0,
    bend: 0,
    placer: {
      enabled: false,
      alignToNormal: false,
      normalOffset: 0,
      anchorNormal: [0, 1, 0],
    },
    children: spots.map((s) => ({
      id: s.id,
      name: s.name,
      role: 'pattern',
      shape: 'spot',
      op: 'union',
      enabled: true,
      mirrorX: s.mirrorX ?? false,
      blend: 0,
      color: s.color,
      roughness: 0.84,
      position: [...s.position],
      rotation: s.rotation ? [...s.rotation] : [0, 0, 0],
      scale: [...s.scale],
      taper: 0,
      bend: 0,
      patternParams: {
        softness: s.softness,
        frequency: 6,
        contrast: 0.8,
        angle: 12,
      },
      placer: {
        enabled: false,
        alignToNormal: false,
        normalOffset: 0,
        anchorNormal: [0, 1, 0],
      },
      children: [],
    })),
  };
}

interface HolsteinHybridSpec {
  treeName: string;
  baseColor: string;
  roughness?: number;
  spotColor: string;
  spotColorSecondary?: string;
  spotSoftness?: number;
  snoutColor: string;
  smileColor?: string;
  hoofColor: string;
  tailColor: string;
  bellColor?: string;
  bellRoughness?: number;
  bellScale?: Vec3;
  crestColor: string;
  crestScale?: Vec3;
  eyeScale?: Vec3;
  bodyScale?: Vec3;
  facePatch?: {
    enabled: boolean;
    color?: string;
    position?: Vec3;
    scale?: Vec3;
    softness?: number;
  };
  stripes?: {
    color: string;
    frequency: number;
    contrast: number;
    angle: number;
  };
  hump?: {
    position: Vec3;
    rotation: Vec3;
    scale: Vec3;
    color?: string;
  };
  dewlap?: {
    position: Vec3;
    rotation: Vec3;
    scale: Vec3;
    color: string;
  };
  ears?: {
    position?: Vec3;
    rotation?: Vec3;
    scale?: Vec3;
    bend?: number;
    color?: string;
    alignToNormal?: boolean;
    anchorNormal?: Vec3;
  };
  horns: {
    position: Vec3;
    rotation: Vec3;
    scale: Vec3;
    taper: number;
    bend: number;
    color: string;
    roughness?: number;
    alignToNormal?: boolean;
    anchorNormal?: Vec3;
  };
  crownHorns?: {
    position: Vec3;
    rotation: Vec3;
    scale: Vec3;
    taper: number;
    bend: number;
    color: string;
    roughness?: number;
  };
}

const HOLSTEIN_SPECS: Record<Exclude<HolsteinHybridTierId, 'tier1'>, HolsteinHybridSpec> = {
  't2-panda': {
    treeName: 'Holstein Klasik Panda',
    baseColor: '#FAFBFC',
    roughness: 0.76,
    spotColor: '#1B1C22',
    spotColorSecondary: '#22242C',
    snoutColor: '#F3C7BC',
    hoofColor: '#1B1C22',
    tailColor: '#1B1C22',
    bellColor: '#DDE5EF',
    bellRoughness: 0.22,
    crestColor: '#23252C',
    facePatch: {
      enabled: true,
      color: '#1B1C22',
      position: [0.35, 0.04, 0.21],
      scale: [0.16, 0.19, 0.18],
      softness: 0.045,
    },
    ears: { color: '#1B1C22' },
    horns: {
      position: [0.22, 0.38, -0.02],
      rotation: [0, 0, 4],
      scale: [0.044, 0.085, 0.044],
      taper: 0.1,
      bend: 0.25,
      color: '#DFDCD5',
      roughness: 0.4,
      alignToNormal: true,
      anchorNormal: [0.52, 0.85, -0.04],
    },
  },
  't2-honey': {
    treeName: 'Holstein Karamel Madu',
    baseColor: '#F5D6A3',
    roughness: 0.78,
    spotColor: '#874720',
    spotColorSecondary: '#733918',
    spotSoftness: 0.06,
    snoutColor: '#F5BEB0',
    hoofColor: '#69432B',
    tailColor: '#6D3616',
    bellColor: '#E59A54',
    bellRoughness: 0.24,
    crestColor: '#733918',
    crestScale: [0.24, 0.19, 0.24],
    eyeScale: [0.078, 0.07, 0.078],
    facePatch: {
      enabled: true,
      color: '#A1582A',
      softness: 0.07,
    },
    ears: { color: '#E8BC80' },
    horns: {
      position: [0.22, 0.38, -0.02],
      rotation: [0, 0, 6],
      scale: [0.032, 0.045, 0.032],
      taper: 0.2,
      bend: 0.15,
      color: '#8E6B4B',
      roughness: 0.45,
      alignToNormal: true,
      anchorNormal: [0.52, 0.85, -0.04],
    },
  },
  't2-sabit': {
    treeName: 'Holstein Tanduk Sabit',
    baseColor: '#F7EFE2',
    roughness: 0.78,
    spotColor: '#9E3B24',
    spotColorSecondary: '#862E1A',
    snoutColor: '#E8B8A2',
    hoofColor: '#5B3928',
    tailColor: '#7E2C1A',
    bellColor: '#E8B84B',
    crestColor: '#8E331D',
    bodyScale: [0.46, 0.4, 0.73],
    facePatch: {
      enabled: true,
      color: '#9E3B24',
    },
    ears: { color: '#F7EFE2' },
    horns: {
      position: [0.26, 0.31, -0.02],
      rotation: [8, 0, -82],
      scale: [0.054, 0.34, 0.054],
      taper: 0.64,
      bend: 0.5,
      color: '#E8DAC2',
      roughness: 0.34,
      alignToNormal: false,
    },
  },
  't2-brahman': {
    treeName: 'Holstein Punuk Mutiara',
    baseColor: '#F0F3F7',
    roughness: 0.78,
    spotColor: '#7D8A9B',
    spotColorSecondary: '#687587',
    spotSoftness: 0.055,
    snoutColor: '#B5BAC4',
    hoofColor: '#485261',
    tailColor: '#697687',
    bellColor: '#DCE5F0',
    crestColor: '#8492A3',
    facePatch: {
      enabled: true,
      color: '#8694A6',
    },
    hump: {
      position: [0, 0.41, 0.12],
      rotation: [-18, 0, 0],
      scale: [0.39, 0.25, 0.23],
      color: '#F0F3F7',
    },
    dewlap: {
      position: [0, 0.02, 0.6],
      rotation: [-20, 0, 0],
      scale: [0.11, 0.05, 0.33],
      color: '#F4F7FA',
    },
    ears: {
      position: [0.405, 0.11, -0.01],
      rotation: [10, 0, -82],
      scale: [0.115, 0.25, 0.115],
      bend: 0.28,
      color: '#E4EAF1',
      alignToNormal: true,
      anchorNormal: [0.95, 0.24, 0.04],
    },
    horns: {
      position: [0.24, 0.33, -0.01],
      rotation: [10, 0, -56],
      scale: [0.048, 0.17, 0.048],
      taper: 0.38,
      bend: 0.36,
      color: '#DAD6CE',
      roughness: 0.4,
      alignToNormal: false,
    },
  },
  't3-marmer': {
    treeName: 'Holstein Oreo Marmer',
    baseColor: '#F5F6F8',
    roughness: 0.68,
    spotColor: '#18191E',
    spotColorSecondary: '#18191E',
    snoutColor: '#C9C4C8',
    hoofColor: '#18191E',
    tailColor: '#18191E',
    bellColor: '#CBD5E1',
    bellRoughness: 0.2,
    crestColor: '#252730',
    crestScale: [0.25, 0.21, 0.25],
    bodyScale: [0.47, 0.41, 0.72],
    facePatch: {
      enabled: true,
      color: '#18191E',
      position: [0.35, 0.04, 0.21],
      scale: [0.16, 0.19, 0.18],
    },
    stripes: {
      color: '#5A6170',
      frequency: 7.5,
      contrast: 0.56,
      angle: 18,
    },
    ears: { color: '#1B1D24' },
    horns: {
      position: [0.23, 0.34, 0.01],
      rotation: [22, 0, -28],
      scale: [0.052, 0.18, 0.052],
      taper: 0.52,
      bend: 0.48,
      color: '#D6D0C6',
      roughness: 0.28,
      alignToNormal: false,
    },
  },
  't3-berry': {
    treeName: 'Holstein Krim Stroberi',
    baseColor: '#FFF6F8',
    roughness: 0.74,
    spotColor: '#C94A5E',
    spotColorSecondary: '#B53B4E',
    spotSoftness: 0.055,
    snoutColor: '#F5AABA',
    smileColor: '#B53B4E',
    hoofColor: '#7A3D4B',
    tailColor: '#C94A5E',
    bellColor: '#F7C478',
    bellRoughness: 0.22,
    crestColor: '#E87588',
    crestScale: [0.26, 0.22, 0.26],
    eyeScale: [0.078, 0.07, 0.078],
    facePatch: {
      enabled: false,
    },
    ears: { color: '#F7CFD8' },
    horns: {
      position: [0.22, 0.38, -0.02],
      rotation: [4, 0, -14],
      scale: [0.044, 0.11, 0.044],
      taper: 0.3,
      bend: 0.32,
      color: '#F7EAE8',
      roughness: 0.36,
      alignToNormal: true,
      anchorNormal: [0.52, 0.85, -0.04],
    },
  },
  't4-shogun-panda': {
    treeName: 'Holstein Shogun Panda',
    baseColor: '#F7F7F9',
    roughness: 0.66,
    spotColor: '#15161B',
    spotColorSecondary: '#15161B',
    spotSoftness: 0.065,
    snoutColor: '#BEC2CC',
    hoofColor: '#C49A42',
    tailColor: '#15161B',
    bellColor: '#F5C742',
    bellRoughness: 0.18,
    crestColor: '#1B1C22',
    crestScale: [0.26, 0.22, 0.26],
    bodyScale: [0.47, 0.41, 0.73],
    facePatch: {
      enabled: true,
      color: '#15161B',
      position: [0.35, 0.04, 0.21],
      scale: [0.16, 0.2, 0.18],
      softness: 0.06,
    },
    stripes: {
      color: '#323540',
      frequency: 8.5,
      contrast: 0.62,
      angle: 16,
    },
    hump: {
      position: [0, 0.41, 0.12],
      rotation: [-16, 0, 0],
      scale: [0.4, 0.26, 0.24],
      color: '#F7F7F9',
    },
    dewlap: {
      position: [0, 0.02, 0.6],
      rotation: [-20, 0, 0],
      scale: [0.11, 0.05, 0.33],
      color: '#1D1E25',
    },
    ears: { color: '#181920' },
    horns: {
      position: [0.25, 0.31, 0.01],
      rotation: [28, 0, -48],
      scale: [0.062, 0.3, 0.062],
      taper: 0.6,
      bend: 0.62,
      color: '#D8D1C4',
      roughness: 0.26,
      alignToNormal: false,
    },
  },
  't4-golden': {
    treeName: 'Holstein Putri Susu Emas',
    baseColor: '#FCF9F2',
    roughness: 0.68,
    spotColor: '#DDA94B',
    spotColorSecondary: '#C89236',
    spotSoftness: 0.065,
    snoutColor: '#F4C6BA',
    hoofColor: '#9C732C',
    tailColor: '#DDA94B',
    bellColor: '#FFD95E',
    bellRoughness: 0.16,
    crestColor: '#F2C96B',
    crestScale: [0.28, 0.24, 0.28],
    facePatch: {
      enabled: true,
      color: '#E3B45C',
      softness: 0.08,
    },
    hump: {
      position: [0, 0.41, 0.12],
      rotation: [-16, 0, 0],
      scale: [0.39, 0.27, 0.24],
      color: '#FCF9F2',
    },
    dewlap: {
      position: [0, 0.02, 0.6],
      rotation: [-20, 0, 0],
      scale: [0.11, 0.05, 0.33],
      color: '#FAF4E6',
    },
    ears: {
      position: [0.405, 0.11, -0.01],
      rotation: [10, 0, -82],
      scale: [0.115, 0.25, 0.115],
      bend: 0.26,
      color: '#E6C37C',
      alignToNormal: true,
      anchorNormal: [0.95, 0.24, 0.04],
    },
    horns: {
      position: [0.25, 0.32, -0.01],
      rotation: [12, 0, -64],
      scale: [0.052, 0.25, 0.052],
      taper: 0.52,
      bend: 0.5,
      color: '#F5E5B8',
      roughness: 0.24,
      alignToNormal: false,
    },
  },
  't5-maharaja-obsidian': {
    treeName: 'Holstein Maharaja Tinta & Emas',
    baseColor: '#F8F8FA',
    roughness: 0.62,
    spotColor: '#14151B',
    spotColorSecondary: '#14151B',
    spotSoftness: 0.07,
    snoutColor: '#C5C8D4',
    hoofColor: '#9A752A',
    tailColor: '#EBC65E',
    bellColor: '#FFE058',
    bellRoughness: 0.14,
    bellScale: [0.34, 0.34, 0.34],
    crestColor: '#ECC45E',
    crestScale: [0.3, 0.26, 0.3],
    bodyScale: [0.48, 0.42, 0.74],
    facePatch: {
      enabled: true,
      color: '#14151B',
      position: [0.35, 0.04, 0.21],
      scale: [0.17, 0.2, 0.18],
      softness: 0.06,
    },
    stripes: {
      color: '#C99D3E',
      frequency: 6.5,
      contrast: 0.62,
      angle: 20,
    },
    hump: {
      position: [0, 0.43, 0.12],
      rotation: [-15, 0, 0],
      scale: [0.43, 0.31, 0.26],
      color: '#F8F8FA',
    },
    dewlap: {
      position: [0, 0.01, 0.61],
      rotation: [-20, 0, 0],
      scale: [0.12, 0.055, 0.35],
      color: '#1D1F28',
    },
    ears: {
      position: [0.405, 0.11, -0.01],
      rotation: [10, 0, -80],
      scale: [0.11, 0.22, 0.11],
      bend: 0.24,
      color: '#1E2029',
      alignToNormal: true,
      anchorNormal: [0.95, 0.24, 0.04],
    },
    horns: {
      position: [0.26, 0.3, 0.01],
      rotation: [18, 0, -68],
      scale: [0.068, 0.38, 0.068],
      taper: 0.64,
      bend: 0.64,
      color: '#EFE1B8',
      roughness: 0.22,
      alignToNormal: false,
    },
    crownHorns: {
      position: [0.14, 0.36, -0.04],
      rotation: [-16, 0, -24],
      scale: [0.038, 0.2, 0.038],
      taper: 0.68,
      bend: -0.28,
      color: '#EBC65E',
      roughness: 0.2,
    },
  },
  't5-maharaja-crystal': {
    treeName: 'Holstein Maharaja Susu Kristal',
    baseColor: '#F7FBFF',
    roughness: 0.62,
    spotColor: '#78A3D1',
    spotColorSecondary: '#6692C2',
    spotSoftness: 0.07,
    snoutColor: '#EBC6CF',
    smileColor: '#C4687E',
    hoofColor: '#4E6A8A',
    tailColor: '#78A3D1',
    bellColor: '#B8EAFF',
    bellRoughness: 0.14,
    bellScale: [0.34, 0.34, 0.34],
    crestColor: '#7DA7D4',
    crestScale: [0.3, 0.26, 0.3],
    bodyScale: [0.48, 0.42, 0.74],
    facePatch: {
      enabled: true,
      color: '#8AB2DB',
      softness: 0.075,
    },
    stripes: {
      color: '#E8C66B',
      frequency: 6.5,
      contrast: 0.56,
      angle: 18,
    },
    hump: {
      position: [0, 0.43, 0.12],
      rotation: [-15, 0, 0],
      scale: [0.43, 0.31, 0.26],
      color: '#F7FBFF',
    },
    dewlap: {
      position: [0, 0.01, 0.61],
      rotation: [-20, 0, 0],
      scale: [0.12, 0.055, 0.35],
      color: '#8CB2DB',
    },
    ears: {
      position: [0.405, 0.11, -0.01],
      rotation: [10, 0, -82],
      scale: [0.11, 0.24, 0.11],
      bend: 0.26,
      color: '#82A9D4',
      alignToNormal: true,
      anchorNormal: [0.95, 0.24, 0.04],
    },
    horns: {
      position: [0.26, 0.3, 0.01],
      rotation: [18, 0, -68],
      scale: [0.068, 0.38, 0.068],
      taper: 0.64,
      bend: 0.64,
      color: '#E6F3FF',
      roughness: 0.18,
      alignToNormal: false,
    },
    crownHorns: {
      position: [0.14, 0.36, -0.04],
      rotation: [-16, 0, -24],
      scale: [0.038, 0.2, 0.038],
      taper: 0.68,
      bend: -0.28,
      color: '#EBC65E',
      roughness: 0.2,
    },
  },
};

function makeHumpNode(h: NonNullable<HolsteinHybridSpec['hump']>, fallbackColor: string): AnimalNode {
  return {
    id: 'zebu-hump',
    name: 'Punuk Bahu',
    role: 'sdf',
    shape: 'taperedCapsule',
    op: 'smoothUnion',
    enabled: true,
    mirrorX: false,
    blend: 0.13,
    color: h.color ?? fallbackColor,
    roughness: 0.78,
    position: [...h.position],
    rotation: [...h.rotation],
    scale: [...h.scale],
    taper: 0.45,
    bend: 0,
    placer: {
      enabled: false,
      alignToNormal: false,
      normalOffset: 0,
      anchorNormal: [0, 1, 0],
    },
    children: [],
  };
}

function makeDewlapNode(d: NonNullable<HolsteinHybridSpec['dewlap']>): AnimalNode {
  return {
    id: 'dewlap',
    name: 'Gelambir Leher',
    role: 'sdf',
    shape: 'taperedCapsule',
    op: 'smoothUnion',
    enabled: true,
    mirrorX: false,
    blend: 0.065,
    color: d.color,
    roughness: 0.76,
    position: [...d.position],
    rotation: [...d.rotation],
    scale: [...d.scale],
    taper: 0.28,
    bend: 0,
    placer: {
      enabled: false,
      alignToNormal: false,
      normalOffset: 0,
      anchorNormal: [0, -0.3, 1],
    },
    children: [],
  };
}

function makeCrownHornsNode(ch: NonNullable<HolsteinHybridSpec['crownHorns']>): AnimalNode {
  return {
    id: 'crown-horns',
    name: 'Tanduk Mahkota Dalam',
    role: 'accessory',
    shape: 'horn',
    op: 'union',
    enabled: true,
    mirrorX: true,
    blend: 0,
    color: ch.color,
    roughness: ch.roughness ?? 0.2,
    position: [...ch.position],
    rotation: [...ch.rotation],
    scale: [...ch.scale],
    taper: ch.taper,
    bend: ch.bend,
    placer: {
      enabled: true,
      alignToNormal: false,
      normalOffset: 0,
      anchorNormal: [0.4, 0.9, -0.05],
      targetMode: 'parentAndSiblings',
      flushToSurface: true,
    },
    children: [],
  };
}

function applyHolsteinHybrid(baseTree: AnimalNode, hybridId: string): AnimalNode {
  const spec = HOLSTEIN_SPECS[hybridId as Exclude<HolsteinHybridTierId, 'tier1'>];
  if (!spec) return baseTree;

  const transformNode = (node: AnimalNode): AnimalNode => {
    let next: AnimalNode = { ...node };

    if (node.id === 'root') {
      next.name = spec.treeName;
      next.color = spec.baseColor;
      if (spec.roughness !== undefined) next.roughness = spec.roughness;
    } else if (node.id === 'body') {
      next.color = spec.baseColor;
      if (spec.roughness !== undefined) next.roughness = spec.roughness;
      if (spec.bodyScale) next.scale = [...spec.bodyScale];
    } else if (node.id === 'patterns-folder') {
      next.color = spec.spotColor;
    } else if (node.role === 'pattern' && node.shape === 'spot') {
      if (node.id === 'face-patch') {
        if (spec.facePatch) {
          next.enabled = spec.facePatch.enabled;
          if (spec.facePatch.color) next.color = spec.facePatch.color;
          if (spec.facePatch.position) next.position = [...spec.facePatch.position];
          if (spec.facePatch.scale) next.scale = [...spec.facePatch.scale];
          if (spec.facePatch.softness !== undefined && next.patternParams) {
            next.patternParams = { ...next.patternParams, softness: spec.facePatch.softness };
          }
        } else {
          next.color = spec.spotColor;
        }
      } else {
        next.color =
          node.id === 'spot-3' && spec.spotColorSecondary
            ? spec.spotColorSecondary
            : spec.spotColor;
        if (spec.spotSoftness !== undefined && next.patternParams) {
          next.patternParams = { ...next.patternParams, softness: spec.spotSoftness };
        }
      }
    } else if (node.id === 'stripes-main' && node.shape === 'stripes') {
      if (spec.stripes) {
        next.enabled = true;
        next.color = spec.stripes.color;
        next.patternParams = {
          softness: 0.14,
          frequency: spec.stripes.frequency,
          contrast: spec.stripes.contrast,
          angle: spec.stripes.angle,
        };
      } else {
        next.enabled = false;
      }
    } else if (node.id === 'legs-folder' || node.id === 'legs-front' || node.id === 'legs-back') {
      next.color = spec.baseColor;
      if (spec.roughness !== undefined) next.roughness = spec.roughness;
    } else if (node.id === 'hoof-front' || node.id === 'hoof-back') {
      next.color = spec.hoofColor;
    } else if (node.id === 'tail') {
      next.color = spec.tailColor;
    } else if (node.id === 'neck' || node.id === 'head') {
      next.color = spec.baseColor;
      if (spec.roughness !== undefined) next.roughness = spec.roughness;
    } else if (node.id === 'neck-bell') {
      if (spec.bellColor) next.color = spec.bellColor;
      if (spec.bellRoughness !== undefined) next.roughness = spec.bellRoughness;
      if (spec.bellScale) next.scale = [...spec.bellScale];
    } else if (node.id === 'snout') {
      next.color = spec.snoutColor;
    } else if (node.id === 'smile' && spec.smileColor) {
      next.color = spec.smileColor;
    } else if (node.id === 'eyes' && spec.eyeScale) {
      next.scale = [...spec.eyeScale];
    } else if (node.id === 'hair-crest') {
      next.color = spec.crestColor;
      if (spec.crestScale) next.scale = [...spec.crestScale];
    } else if (node.id === 'ears' && spec.ears) {
      if (spec.ears.position) next.position = [...spec.ears.position];
      if (spec.ears.rotation) next.rotation = [...spec.ears.rotation];
      if (spec.ears.scale) next.scale = [...spec.ears.scale];
      if (spec.ears.bend !== undefined) next.bend = spec.ears.bend;
      if (spec.ears.color) next.color = spec.ears.color;
      if (
        spec.ears.alignToNormal !== undefined ||
        spec.ears.anchorNormal !== undefined
      ) {
        next.placer = {
          ...next.placer,
          alignToNormal: spec.ears.alignToNormal ?? next.placer.alignToNormal,
          anchorNormal: spec.ears.anchorNormal
            ? [...spec.ears.anchorNormal]
            : [...next.placer.anchorNormal],
        };
      }
    } else if (node.id === 'horns') {
      next.position = [...spec.horns.position];
      next.rotation = [...spec.horns.rotation];
      next.scale = [...spec.horns.scale];
      next.taper = spec.horns.taper;
      next.bend = spec.horns.bend;
      next.color = spec.horns.color;
      if (spec.horns.roughness !== undefined) next.roughness = spec.horns.roughness;
      next.placer = {
        ...next.placer,
        alignToNormal: spec.horns.alignToNormal ?? false,
        anchorNormal: spec.horns.anchorNormal
          ? [...spec.horns.anchorNormal]
          : [...next.placer.anchorNormal],
      };
    }

    let children = next.children.map(transformNode);

    if (node.id === 'head') {
      const withoutCrown = children.filter((c) => c.id !== 'crown-horns');
      children = spec.crownHorns
        ? [...withoutCrown, makeCrownHornsNode(spec.crownHorns)]
        : withoutCrown;
    }

    if (node.id === 'body') {
      const clean = children.filter((c) => c.id !== 'zebu-hump' && c.id !== 'dewlap');
      const extras: AnimalNode[] = [];
      if (spec.hump) extras.push(makeHumpNode(spec.hump, spec.baseColor));
      if (spec.dewlap) extras.push(makeDewlapNode(spec.dewlap));
      if (extras.length > 0) {
        const idx = clean.findIndex((c) => c.id === 'patterns-folder');
        if (idx >= 0) {
          clean.splice(idx + 1, 0, ...extras);
        } else {
          clean.unshift(...extras);
        }
      }
      children = clean;
    }

    return {
      ...next,
      children,
    };
  };

  return transformNode(baseTree);
}

interface LonghornHybridSpec {
  treeName: string;
  baseColor: string;
  headColor?: string;
  roughness?: number;
  spotColor: string;
  spotColorSecondary?: string;
  spotSoftness?: number;
  snoutColor: string;
  smileColor?: string;
  hoofColor: string;
  tailColor: string;
  bell?: {
    color: string;
    roughness?: number;
    scale?: Vec3;
  };
  crestColor: string;
  crestScale?: Vec3;
  bodyScale?: Vec3;
  facePatch?: {
    enabled: boolean;
    color?: string;
    position?: Vec3;
    scale?: Vec3;
    softness?: number;
  };
  replaceSpots?: SpotSpec[];
  stripes?: {
    color: string;
    frequency: number;
    contrast: number;
    angle: number;
  };
  hump?: {
    position: Vec3;
    rotation: Vec3;
    scale: Vec3;
    color?: string;
  };
  dewlap?: {
    position: Vec3;
    rotation: Vec3;
    scale: Vec3;
    color: string;
  };
  ears?: {
    position?: Vec3;
    rotation?: Vec3;
    scale?: Vec3;
    bend?: number;
    color?: string;
    alignToNormal?: boolean;
    anchorNormal?: Vec3;
  };
  horns: {
    position: Vec3;
    rotation: Vec3;
    scale: Vec3;
    taper: number;
    bend: number;
    color: string;
    roughness?: number;
    alignToNormal?: boolean;
    anchorNormal?: Vec3;
    antlerStyle?: 'ironStag' | 'crystalStag';
  };
}

const LONGHORN_SPECS: Record<Exclude<LonghornHybridTierId, 'tier1'>, LonghornHybridSpec> = {
  't2-copper': {
    treeName: 'Longhorn Api Tembaga',
    baseColor: '#F2D8C4',
    roughness: 0.78,
    spotColor: '#A83219',
    spotColorSecondary: '#8B2611',
    spotSoftness: 0.055,
    snoutColor: '#E5AE98',
    hoofColor: '#3B2219',
    tailColor: '#7A200E',
    crestColor: '#A83219',
    crestScale: [0.22, 0.17, 0.22],
    bodyScale: [0.46, 0.41, 0.72],
    facePatch: {
      enabled: true,
      color: '#A83219',
    },
    ears: { color: '#A83219' },
    horns: {
      position: [0.27, 0.29, -0.02],
      rotation: [8, 0, -82],
      scale: [0.062, 0.36, 0.062],
      taper: 0.65,
      bend: 0.54,
      color: '#EBD9BF',
      roughness: 0.36,
      alignToNormal: false,
    },
  },
  't2-panda-belt': {
    treeName: 'Longhorn Sabuk Panda',
    baseColor: '#1E2026',
    roughness: 0.76,
    spotColor: '#F6F4EE',
    snoutColor: '#DAD5CE',
    smileColor: '#48454D',
    hoofColor: '#18181D',
    tailColor: '#18181D',
    crestColor: '#2B2D35',
    facePatch: {
      enabled: true,
      color: '#323540',
      softness: 0.06,
    },
    replaceSpots: [
      {
        id: 'spot-belt',
        name: 'Sabuk Putih Oreo (360°)',
        position: [0, 0, 0.02],
        scale: [2.4, 2.4, 0.28],
        color: '#F6F4EE',
        softness: 0.045,
      },
    ],
    ears: { color: '#24262E' },
    horns: {
      position: [0.27, 0.29, -0.02],
      rotation: [6, 0, -82],
      scale: [0.056, 0.35, 0.056],
      taper: 0.65,
      bend: 0.52,
      color: '#ECE7DC',
      roughness: 0.38,
      alignToNormal: false,
    },
  },
  't2-gold-cowboy': {
    treeName: 'Longhorn Coklat Emas',
    baseColor: '#F3D29C',
    roughness: 0.78,
    spotColor: '#9E5924',
    spotColorSecondary: '#854719',
    spotSoftness: 0.06,
    snoutColor: '#EFC2A8',
    hoofColor: '#69432B',
    tailColor: '#7D4116',
    bell: {
      color: '#E09E42',
      roughness: 0.22,
      scale: [0.29, 0.29, 0.29],
    },
    crestColor: '#87481B',
    crestScale: [0.24, 0.19, 0.24],
    facePatch: {
      enabled: true,
      color: '#9E5924',
      softness: 0.06,
    },
    ears: { color: '#A85F28' },
    horns: {
      position: [0.27, 0.29, -0.02],
      rotation: [8, 0, -80],
      scale: [0.052, 0.38, 0.052],
      taper: 0.66,
      bend: 0.54,
      color: '#EFE3CA',
      roughness: 0.34,
      alignToNormal: false,
    },
  },
  't2-brahman': {
    treeName: 'Longhorn Punuk Baja',
    baseColor: '#DDD9D1',
    roughness: 0.8,
    spotColor: '#7D7770',
    spotColorSecondary: '#66605A',
    snoutColor: '#A99C97',
    hoofColor: '#3E3A38',
    tailColor: '#635E58',
    crestColor: '#8A837C',
    facePatch: {
      enabled: true,
      color: '#7D7770',
      softness: 0.07,
    },
    hump: {
      position: [0, 0.41, 0.14],
      rotation: [-14, 0, 0],
      scale: [0.41, 0.29, 0.25],
      color: '#DDD9D1',
    },
    dewlap: {
      position: [0, 0.01, 0.58],
      rotation: [-20, 0, 0],
      scale: [0.11, 0.05, 0.31],
      color: '#CCC7BE',
    },
    ears: {
      position: [0.405, 0.1, 0.01],
      rotation: [10, 0, -84],
      scale: [0.115, 0.25, 0.115],
      bend: 0.28,
      color: '#8D867E',
      alignToNormal: true,
      anchorNormal: [0.95, 0.24, 0.04],
    },
    horns: {
      position: [0.27, 0.29, -0.02],
      rotation: [12, 0, -70],
      scale: [0.056, 0.36, 0.056],
      taper: 0.68,
      bend: 0.56,
      color: '#E0DAD0',
      roughness: 0.38,
      alignToNormal: false,
    },
  },
  't3-brindle': {
    treeName: 'Longhorn Belang Harimau',
    baseColor: '#D98F6A',
    roughness: 0.74,
    spotColor: '#6E2414',
    spotColorSecondary: '#541A0D',
    spotSoftness: 0.075,
    snoutColor: '#BA7E6A',
    hoofColor: '#241815',
    tailColor: '#38150D',
    bell: {
      color: '#D99438',
      roughness: 0.2,
      scale: [0.3, 0.3, 0.3],
    },
    crestColor: '#4A1B10',
    crestScale: [0.25, 0.2, 0.25],
    bodyScale: [0.46, 0.41, 0.72],
    facePatch: {
      enabled: true,
      color: '#4F1A0F',
      softness: 0.06,
    },
    stripes: {
      color: '#1C1311',
      frequency: 7.5,
      contrast: 0.85,
      angle: 18,
    },
    ears: { color: '#5E2012' },
    horns: {
      position: [0.26, 0.29, 0.01],
      rotation: [20, 0, -72],
      scale: [0.06, 0.38, 0.06],
      taper: 0.66,
      bend: 0.62,
      color: '#E2D4BC',
      roughness: 0.32,
      alignToNormal: false,
    },
  },
  't3-prairie': {
    treeName: 'Longhorn Salju Hereford',
    baseColor: '#8C341E',
    headColor: '#FBF9F4',
    roughness: 0.78,
    spotColor: '#FAF5EC',
    spotColorSecondary: '#F2E7D8',
    spotSoftness: 0.06,
    snoutColor: '#F3C7BB',
    hoofColor: '#5B3928',
    tailColor: '#FAF5EC',
    bell: {
      color: '#F2C142',
      roughness: 0.2,
      scale: [0.3, 0.3, 0.3],
    },
    crestColor: '#FBF7EE',
    crestScale: [0.27, 0.22, 0.27],
    facePatch: {
      enabled: false,
    },
    ears: { color: '#8C341E' },
    horns: {
      position: [0.27, 0.29, -0.01],
      rotation: [10, 0, -78],
      scale: [0.058, 0.39, 0.058],
      taper: 0.66,
      bend: 0.56,
      color: '#F4ECDC',
      roughness: 0.3,
      alignToNormal: false,
    },
  },
  't4-iron-bull': {
    treeName: 'Longhorn Titan Obsidian',
    baseColor: '#191A20',
    roughness: 0.64,
    spotColor: '#692114',
    spotColorSecondary: '#4D170E',
    spotSoftness: 0.08,
    snoutColor: '#56505A',
    smileColor: '#2B2428',
    hoofColor: '#1A1B20',
    tailColor: '#8F2D18',
    bell: {
      color: '#CBD5E1',
      roughness: 0.16,
      scale: [0.31, 0.31, 0.31],
    },
    crestColor: '#8A2B17',
    crestScale: [0.26, 0.22, 0.26],
    bodyScale: [0.47, 0.41, 0.73],
    facePatch: {
      enabled: true,
      color: '#692114',
      softness: 0.06,
    },
    stripes: {
      color: '#B53F21',
      frequency: 7,
      contrast: 0.76,
      angle: 18,
    },
    hump: {
      position: [0, 0.42, 0.14],
      rotation: [-14, 0, 0],
      scale: [0.43, 0.3, 0.25],
      color: '#191A20',
    },
    dewlap: {
      position: [0, 0.01, 0.6],
      rotation: [-20, 0, 0],
      scale: [0.12, 0.055, 0.34],
      color: '#2B252B',
    },
    ears: { color: '#2B2930' },
    horns: {
      position: [0.26, 0.29, 0.01],
      rotation: [18, 0, -70],
      scale: [0.068, 0.4, 0.068],
      taper: 0.7,
      bend: 0.64,
      color: '#E5D8C1',
      roughness: 0.26,
      alignToNormal: false,
    },
  },
  't4-sunset': {
    treeName: 'Longhorn Putri Senja',
    baseColor: '#FAF3E8',
    roughness: 0.74,
    spotColor: '#DF7432',
    spotColorSecondary: '#C85E20',
    spotSoftness: 0.065,
    snoutColor: '#F3C9B4',
    hoofColor: '#7A5438',
    tailColor: '#DF7432',
    bell: {
      color: '#F7CB45',
      roughness: 0.18,
      scale: [0.31, 0.31, 0.31],
    },
    crestColor: '#F5DCB0',
    crestScale: [0.26, 0.22, 0.26],
    bodyScale: [0.45, 0.4, 0.72],
    facePatch: {
      enabled: true,
      color: '#DF7432',
      softness: 0.07,
    },
    stripes: {
      color: '#EBB14E',
      frequency: 6.5,
      contrast: 0.56,
      angle: 18,
    },
    hump: {
      position: [0, 0.42, 0.13],
      rotation: [-15, 0, 0],
      scale: [0.42, 0.3, 0.25],
      color: '#FAF3E8',
    },
    dewlap: {
      position: [0, 0.01, 0.6],
      rotation: [-20, 0, 0],
      scale: [0.115, 0.055, 0.34],
      color: '#F2C694',
    },
    ears: {
      position: [0.405, 0.11, 0.01],
      rotation: [10, 0, -82],
      scale: [0.115, 0.24, 0.115],
      bend: 0.26,
      color: '#E8A878',
      alignToNormal: true,
      anchorNormal: [0.95, 0.24, 0.04],
    },
    horns: {
      position: [0.27, 0.29, 0],
      rotation: [14, 0, -76],
      scale: [0.058, 0.41, 0.058],
      taper: 0.66,
      bend: 0.6,
      color: '#F5ECDA',
      roughness: 0.24,
      alignToNormal: false,
    },
  },
  't5-iron-stag': {
    treeName: 'Longhorn Maharaja Hutan Besi',
    baseColor: '#1B1C22',
    roughness: 0.62,
    spotColor: '#7A2D18',
    spotColorSecondary: '#5C1E0E',
    spotSoftness: 0.075,
    snoutColor: '#6E635D',
    smileColor: '#2E2623',
    hoofColor: '#9A752A',
    tailColor: '#EBC65E',
    bell: {
      color: '#FFD95A',
      roughness: 0.14,
      scale: [0.34, 0.34, 0.34],
    },
    crestColor: '#D99B3D',
    crestScale: [0.28, 0.24, 0.28],
    bodyScale: [0.48, 0.42, 0.74],
    facePatch: {
      enabled: true,
      color: '#7A2D18',
      softness: 0.065,
    },
    stripes: {
      color: '#C88932',
      frequency: 6.5,
      contrast: 0.64,
      angle: 20,
    },
    hump: {
      position: [0, 0.43, 0.12],
      rotation: [-15, 0, 0],
      scale: [0.44, 0.31, 0.26],
      color: '#1B1C22',
    },
    dewlap: {
      position: [0, 0.01, 0.61],
      rotation: [-20, 0, 0],
      scale: [0.12, 0.055, 0.35],
      color: '#5E2718',
    },
    ears: {
      position: [0.405, 0.11, -0.01],
      rotation: [10, 0, -80],
      scale: [0.11, 0.22, 0.11],
      bend: 0.24,
      color: '#2E2B2F',
      alignToNormal: true,
      anchorNormal: [0.95, 0.24, 0.04],
    },
    horns: {
      position: [0.26, 0.3, 0],
      rotation: [16, 0, -72],
      scale: [0.064, 0.42, 0.064],
      taper: 0.66,
      bend: 0.62,
      color: '#4D4540',
      roughness: 0.22,
      alignToNormal: false,
      antlerStyle: 'ironStag',
    },
  },
  't5-crystal-stag': {
    treeName: 'Longhorn Maharaja Rusa Salju',
    baseColor: '#F7FBFF',
    roughness: 0.62,
    spotColor: '#78A3D1',
    spotColorSecondary: '#6692C2',
    spotSoftness: 0.07,
    snoutColor: '#EBC6CF',
    smileColor: '#C4687E',
    hoofColor: '#4E6A8A',
    tailColor: '#78A3D1',
    bell: {
      color: '#B8EAFF',
      roughness: 0.14,
      scale: [0.34, 0.34, 0.34],
    },
    crestColor: '#8DB5DE',
    crestScale: [0.28, 0.24, 0.28],
    bodyScale: [0.48, 0.42, 0.74],
    facePatch: {
      enabled: true,
      color: '#8AB2DB',
      softness: 0.075,
    },
    stripes: {
      color: '#E8C66B',
      frequency: 6.5,
      contrast: 0.56,
      angle: 18,
    },
    hump: {
      position: [0, 0.43, 0.12],
      rotation: [-15, 0, 0],
      scale: [0.44, 0.31, 0.26],
      color: '#F7FBFF',
    },
    dewlap: {
      position: [0, 0.01, 0.61],
      rotation: [-20, 0, 0],
      scale: [0.12, 0.055, 0.35],
      color: '#8CB2DB',
    },
    ears: {
      position: [0.405, 0.11, -0.01],
      rotation: [10, 0, -82],
      scale: [0.11, 0.24, 0.11],
      bend: 0.26,
      color: '#82A9D4',
      alignToNormal: true,
      anchorNormal: [0.95, 0.24, 0.04],
    },
    horns: {
      position: [0.26, 0.3, 0],
      rotation: [16, 0, -72],
      scale: [0.064, 0.42, 0.064],
      taper: 0.66,
      bend: 0.62,
      color: '#ECF6FF',
      roughness: 0.16,
      alignToNormal: false,
      antlerStyle: 'crystalStag',
    },
  },
};

function makeBellNode(b: NonNullable<LonghornHybridSpec['bell']>): AnimalNode {
  return {
    id: 'neck-bell',
    name: 'Kalung Lonceng Ternak',
    role: 'accessory',
    shape: 'bell',
    op: 'union',
    enabled: true,
    mirrorX: false,
    blend: 0,
    color: b.color,
    roughness: b.roughness ?? 0.2,
    position: [0, 0.01, 0.08],
    rotation: [2, 0, 0],
    scale: b.scale ? [...b.scale] : [0.29, 0.29, 0.29],
    taper: 0,
    bend: 0,
    placer: {
      enabled: true,
      alignToNormal: false,
      normalOffset: 0,
      anchorNormal: [0, 0, 1],
      targetMode: 'all',
      flushToSurface: true,
    },
    children: [],
  };
}

function makeStripesNode(s: NonNullable<LonghornHybridSpec['stripes']>): AnimalNode {
  return {
    id: 'stripes-main',
    name: 'Belang (Stripes)',
    role: 'pattern',
    shape: 'stripes',
    op: 'union',
    enabled: true,
    mirrorX: false,
    blend: 0,
    color: s.color,
    roughness: 0.78,
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    taper: 0,
    bend: 0,
    patternParams: {
      softness: 0.14,
      frequency: s.frequency,
      contrast: s.contrast,
      angle: s.angle,
    },
    placer: {
      enabled: false,
      alignToNormal: false,
      normalOffset: 0,
      anchorNormal: [0, 1, 0],
    },
    children: [],
  };
}

function applyLonghornHybrid(baseTree: AnimalNode, hybridId: string): AnimalNode {
  const spec = LONGHORN_SPECS[hybridId as Exclude<LonghornHybridTierId, 'tier1'>];
  if (!spec) return baseTree;

  const transformNode = (node: AnimalNode): AnimalNode => {
    let next: AnimalNode = { ...node };

    if (node.id === 'root') {
      next.name = spec.treeName;
      next.color = spec.baseColor;
      if (spec.roughness !== undefined) next.roughness = spec.roughness;
    } else if (node.id === 'body') {
      next.color = spec.baseColor;
      if (spec.roughness !== undefined) next.roughness = spec.roughness;
      if (spec.bodyScale) next.scale = [...spec.bodyScale];
    } else if (node.id === 'patterns-folder') {
      next.color = spec.spotColor;
    } else if (node.role === 'pattern' && node.shape === 'spot') {
      if (node.id === 'face-patch') {
        if (spec.facePatch) {
          next.enabled = spec.facePatch.enabled;
          if (spec.facePatch.color) next.color = spec.facePatch.color;
          if (spec.facePatch.position) next.position = [...spec.facePatch.position];
          if (spec.facePatch.scale) next.scale = [...spec.facePatch.scale];
          if (spec.facePatch.softness !== undefined && next.patternParams) {
            next.patternParams = { ...next.patternParams, softness: spec.facePatch.softness };
          }
        } else {
          next.color = spec.spotColor;
        }
      } else {
        next.color =
          (node.id === 'spot-2' || node.id === 'spot-3' || node.id === 'spot-spine') &&
          spec.spotColorSecondary
            ? spec.spotColorSecondary
            : spec.spotColor;
        if (spec.spotSoftness !== undefined && next.patternParams) {
          next.patternParams = { ...next.patternParams, softness: spec.spotSoftness };
        }
      }
    } else if (node.id === 'legs-folder' || node.id === 'legs-front' || node.id === 'legs-back') {
      next.color = spec.baseColor;
      if (spec.roughness !== undefined) next.roughness = spec.roughness;
    } else if (node.id === 'hoof-front' || node.id === 'hoof-back') {
      next.color = spec.hoofColor;
    } else if (node.id === 'tail') {
      next.color = spec.tailColor;
    } else if (node.id === 'neck') {
      next.color = spec.baseColor;
      if (spec.roughness !== undefined) next.roughness = spec.roughness;
    } else if (node.id === 'head') {
      next.color = spec.headColor ?? spec.baseColor;
      if (spec.roughness !== undefined) next.roughness = spec.roughness;
    } else if (node.id === 'snout') {
      next.color = spec.snoutColor;
    } else if (node.id === 'smile' && spec.smileColor) {
      next.color = spec.smileColor;
    } else if (node.id === 'hair-crest') {
      next.color = spec.crestColor;
      if (spec.crestScale) next.scale = [...spec.crestScale];
    } else if (node.id === 'ears' && spec.ears) {
      if (spec.ears.position) next.position = [...spec.ears.position];
      if (spec.ears.rotation) next.rotation = [...spec.ears.rotation];
      if (spec.ears.scale) next.scale = [...spec.ears.scale];
      if (spec.ears.bend !== undefined) next.bend = spec.ears.bend;
      if (spec.ears.color) next.color = spec.ears.color;
      if (
        spec.ears.alignToNormal !== undefined ||
        spec.ears.anchorNormal !== undefined
      ) {
        next.placer = {
          ...next.placer,
          alignToNormal: spec.ears.alignToNormal ?? next.placer.alignToNormal,
          anchorNormal: spec.ears.anchorNormal
            ? [...spec.ears.anchorNormal]
            : [...next.placer.anchorNormal],
        };
      }
    } else if (node.id === 'horns') {
      next.position = [...spec.horns.position];
      next.rotation = [...spec.horns.rotation];
      next.scale = [...spec.horns.scale];
      next.taper = spec.horns.taper;
      next.bend = spec.horns.bend;
      next.color = spec.horns.color;
      if (spec.horns.roughness !== undefined) next.roughness = spec.horns.roughness;
      if (spec.horns.antlerStyle) {
        next.antlerStyle = spec.horns.antlerStyle;
      } else {
        delete next.antlerStyle;
      }
      next.placer = {
        ...next.placer,
        alignToNormal: spec.horns.alignToNormal ?? false,
        anchorNormal: spec.horns.anchorNormal
          ? [...spec.horns.anchorNormal]
          : [...next.placer.anchorNormal],
      };
    }

    let children = next.children.map(transformNode);

    if (node.id === 'patterns-folder') {
      if (spec.replaceSpots && spec.replaceSpots.length > 0) {
        children = makePatternFolderNode(spec.replaceSpots).children;
      } else {
        children = children.filter((c) => c.id !== 'stripes-main');
      }
      if (spec.stripes) {
        children = [...children, makeStripesNode(spec.stripes)];
      }
    }

    if (node.id === 'neck') {
      const clean = children.filter((c) => c.id !== 'neck-bell');
      children = spec.bell ? [makeBellNode(spec.bell), ...clean] : clean;
    }

    if (node.id === 'body') {
      const clean = children.filter((c) => c.id !== 'zebu-hump' && c.id !== 'dewlap');
      const extras: AnimalNode[] = [];
      if (spec.hump) extras.push(makeHumpNode(spec.hump, spec.baseColor));
      if (spec.dewlap) extras.push(makeDewlapNode(spec.dewlap));
      if (extras.length > 0) {
        const idx = clean.findIndex((c) => c.id === 'patterns-folder');
        if (idx >= 0) {
          clean.splice(idx + 1, 0, ...extras);
        } else {
          clean.unshift(...extras);
        }
      }
      children = clean;
    }

    return {
      ...next,
      children,
    };
  };

  return transformNode(baseTree);
}

export function applyAnimalHybrid(
  baseTree: AnimalNode,
  hybridId: string,
  presetId: string
): AnimalNode {
  const cloned = cloneTree(baseTree);
  if (!hybridId || hybridId === 'tier1') {
    return cloned;
  }

  if (presetId === 'sapi-coklat-holstein') {
    return applyHolsteinHybrid(cloned, hybridId);
  }

  if (presetId === 'sapi-texas-longhorn') {
    return applyLonghornHybrid(cloned, hybridId);
  }

  if (presetId !== 'sapi-yak') {
    return cloned;
  }

  const spec = HYBRID_SPECS[hybridId as Exclude<YakHybridTierId, 'tier1'>];
  if (!spec) {
    return cloned;
  }

  const transformNode = (node: AnimalNode): AnimalNode => {
    let next: AnimalNode = { ...node };

    if (node.id === 'root') {
      next.name = spec.treeName;
      next.color = spec.coatColor;
    } else if (node.id === 'body') {
      next.color = spec.coatColor;
      if (spec.bodyScale) next.scale = [...spec.bodyScale];
    } else if (node.id === 'zebu-hump') {
      next.color = spec.coatColor;
      if (spec.humpPosition) next.position = [...spec.humpPosition];
      if (spec.humpRotation) next.rotation = [...spec.humpRotation];
      if (spec.humpScale) next.scale = [...spec.humpScale];
      if (spec.humpTaper !== undefined) next.taper = spec.humpTaper;
    } else if (node.id === 'legs-front' || node.id === 'legs-back') {
      next.color = spec.legColor ?? spec.coatColor;
    } else if (node.id === 'hoof-front' || node.id === 'hoof-back') {
      if (spec.hoofColor) next.color = spec.hoofColor;
    } else if (node.id === 'tail') {
      next.color = spec.tailColor;
    } else if (node.id === 'neck') {
      next.color = spec.coatColor;
      if (spec.neckScale) next.scale = [...spec.neckScale];
    } else if (node.id === 'neck-bell') {
      if (spec.bellColor) next.color = spec.bellColor;
      if (spec.bellRoughness !== undefined) next.roughness = spec.bellRoughness;
      if (spec.bellScale) next.scale = [...spec.bellScale];
    } else if (node.id === 'head') {
      next.color = spec.headFurColor ?? spec.coatColor;
    } else if (node.id === 'snout') {
      next.color = spec.snoutColor;
    } else if (node.id === 'ears' && spec.ears) {
      if (spec.ears.position) next.position = [...spec.ears.position];
      if (spec.ears.rotation) next.rotation = [...spec.ears.rotation];
      if (spec.ears.scale) next.scale = [...spec.ears.scale];
      if (spec.ears.bend !== undefined) next.bend = spec.ears.bend;
      if (spec.ears.color) next.color = spec.ears.color;
      if (
        spec.ears.alignToNormal !== undefined ||
        spec.ears.anchorNormal !== undefined
      ) {
        next.placer = {
          ...next.placer,
          alignToNormal: spec.ears.alignToNormal ?? next.placer.alignToNormal,
          anchorNormal: spec.ears.anchorNormal
            ? [...spec.ears.anchorNormal]
            : [...next.placer.anchorNormal],
        };
      }
    } else if (node.id === 'horns') {
      next.position = [...spec.horns.position];
      next.rotation = [...spec.horns.rotation];
      next.scale = [...spec.horns.scale];
      next.taper = spec.horns.taper;
      next.bend = spec.horns.bend;
      next.color = spec.horns.color;
      if (spec.horns.roughness !== undefined) {
        next.roughness = spec.horns.roughness;
      }
      next.placer = {
        ...next.placer,
        alignToNormal: spec.horns.alignToNormal ?? false,
        anchorNormal: spec.horns.anchorNormal
          ? [...spec.horns.anchorNormal]
          : [...next.placer.anchorNormal],
      };
    } else if (node.role === 'fur') {
      next.color = spec.coatColor;
      if (spec.furRoughness !== undefined) {
        next.roughness = spec.furRoughness;
      }
      const fp = node.furParams;
      if (fp) {
        next.furParams = {
          ...fp,
          ...(spec.furOverrides ?? {}),
          bibColor: spec.bibColor,
          headColor: spec.headFurColor,
          skirtColor: spec.skirtColor,
          legColor: spec.legColor,
        };
      }
    } else if (node.id === 'fur-folder-jambul') {
      next.color = spec.bangsColor;
    } else if (node.id === 'fur-folder-kepala') {
      next.color = spec.headFurColor ?? spec.coatColor;
    } else if (node.id === 'fur-folder-rok') {
      next.color = spec.skirtColor ?? spec.coatColor;
    } else if (node.id === 'fur-folder-kaki') {
      next.color = spec.legColor ?? spec.coatColor;
    } else if (node.role === 'folder') {
      next.color = spec.coatColor;
    } else if (node.role === 'furStroke' && node.furStrokeParams) {
      const zone = node.furStrokeParams.zone;
      if (zone === 'bangs' || zone === 'crown') {
        next.color = spec.bangsColor;
      } else if (zone === 'head') {
        next.color = spec.headFurColor ?? spec.coatColor;
      } else if (zone === 'skirt') {
        next.color = spec.skirtColor ?? spec.coatColor;
      } else if (zone === 'legFront' || zone === 'legBack') {
        next.color = spec.legColor ?? spec.coatColor;
      } else {
        next.color = spec.coatColor;
      }
    }

    let children = next.children.map(transformNode);

    if (node.id === 'head' && spec.crownHorns) {
      const ch = spec.crownHorns;
      const withoutCrown = children.filter((c) => c.id !== 'crown-horns');
      children = [
        ...withoutCrown,
        {
          id: 'crown-horns',
          name: 'Tanduk Mahkota Dalam',
          role: 'accessory',
          shape: 'horn',
          op: 'union',
          enabled: true,
          mirrorX: true,
          blend: 0,
          color: ch.color,
          roughness: ch.roughness ?? 0.2,
          position: [...ch.position],
          rotation: [...ch.rotation],
          scale: [...ch.scale],
          taper: ch.taper,
          bend: ch.bend,
          placer: {
            enabled: true,
            alignToNormal: false,
            normalOffset: 0,
            anchorNormal: [0.4, 0.9, -0.05],
            targetMode: 'parentAndSiblings',
            flushToSurface: true,
          },
          children: [],
        },
      ];
    }

    if (node.id === 'body' && spec.spots && spec.spots.length > 0) {
      const withoutPatterns = children.filter((c) => c.id !== 'patterns-folder');
      children = [makePatternFolderNode(spec.spots), ...withoutPatterns];
    }

    return {
      ...next,
      children,
    };
  };

  return transformNode(cloned);
}
