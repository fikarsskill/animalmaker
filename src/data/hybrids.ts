import type { AnimalNode, FurParams, HornStyle, Vec3 } from '../types/animal';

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

export type HighlandHybridTierId =
  | 'tier1'
  | 't2-oreo'
  | 't2-longhorn'
  | 't2-honey'
  | 't2-silver'
  | 't3-ember'
  | 't3-caramel'
  | 't4-shogun-chestnut'
  | 't4-cotton-princess'
  | 't5-golden-lion'
  | 't5-sakura-cloud';

export type BrahmanHybridTierId =
  | 'tier1'
  | 't2-caramel'
  | 't2-belt'
  | 't2-copper'
  | 't2-silver'
  | 't3-tiger'
  | 't3-snow'
  | 't4-shogun-bronze'
  | 't4-lotus'
  | 't5-indigo-lyre'
  | 't5-jade-kudu';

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

export const HIGHLAND_HYBRID_TIERS: AnimalHybridMeta[] = [
  {
    id: 'tier1',
    tier: 1,
    label: 'Tier 1 · Highland Tembaga (Dasar)',
    recipeLabel: 'Sapi Highland Berbulu Dasar',
    shortSlug: 't1_highland_dasar',
    treeName: 'Sapi Highland Berbulu',
  },
  {
    id: 't2-oreo',
    tier: 2,
    label: 'Tier 2 · Highland Sabuk Oreo',
    recipeLabel: 'Highland × Belted Galloway',
    shortSlug: 't2_highland_sabuk_oreo',
    treeName: 'Highland Sabuk Oreo',
  },
  {
    id: 't2-longhorn',
    tier: 2,
    label: 'Tier 2 · Highland Tanduk Sabit',
    recipeLabel: 'Highland × Texas Longhorn',
    shortSlug: 't2_highland_tanduk_sabit',
    treeName: 'Highland Tanduk Sabit',
  },
  {
    id: 't2-honey',
    tier: 2,
    label: 'Tier 2 · Highland Pirang Madu',
    recipeLabel: 'Highland × Jersey',
    shortSlug: 't2_highland_pirang_madu',
    treeName: 'Highland Pirang Madu',
  },
  {
    id: 't2-silver',
    tier: 2,
    label: 'Tier 2 · Highland Punuk Perak',
    recipeLabel: 'Highland × Brahman',
    shortSlug: 't2_highland_punuk_perak',
    treeName: 'Highland Punuk Perak',
  },
  {
    id: 't3-ember',
    tier: 3,
    label: 'Tier 3 · Highland Bara Skotlandia',
    recipeLabel: 'Quest T2 · Tanduk Sabit × Wagyu',
    shortSlug: 't3_highland_bara_skotlandia',
    treeName: 'Highland Bara Skotlandia',
  },
  {
    id: 't3-caramel',
    tier: 3,
    label: 'Tier 3 · Highland Karamel Salju',
    recipeLabel: 'Quest T2 · Pirang Madu × Hereford',
    shortSlug: 't3_highland_karamel_salju',
    treeName: 'Highland Karamel Salju',
  },
  {
    id: 't4-shogun-chestnut',
    tier: 4,
    label: 'Tier 4 · Highland Shogun Kastanye',
    recipeLabel: 'Quest T3 · Bara Skotlandia × Yak',
    shortSlug: 't4_highland_shogun_kastanye',
    treeName: 'Highland Shogun Kastanye',
  },
  {
    id: 't4-cotton-princess',
    tier: 4,
    label: 'Tier 4 · Highland Putri Kapas',
    recipeLabel: 'Quest T3 · Karamel Salju × Brahman',
    shortSlug: 't4_highland_putri_kapas',
    treeName: 'Highland Putri Kapas',
  },
  {
    id: 't5-golden-lion',
    tier: 5,
    label: 'Tier 5 · Highland Maharaja Singa Emas',
    recipeLabel: 'Quest T4 Apex · Shogun Kastanye',
    shortSlug: 't5_highland_maharaja_singa_emas',
    treeName: 'Highland Maharaja Singa Emas',
  },
  {
    id: 't5-sakura-cloud',
    tier: 5,
    label: 'Tier 5 · Highland Maharaja Awan Sakura',
    recipeLabel: 'Quest T4 Apex · Putri Kapas',
    shortSlug: 't5_highland_maharaja_awan_sakura',
    treeName: 'Highland Maharaja Awan Sakura',
  },
];

export const BRAHMAN_HYBRID_TIERS: AnimalHybridMeta[] = [
  {
    id: 'tier1',
    tier: 1,
    label: 'Tier 1 · Brahman Chubby (Dasar)',
    recipeLabel: 'Sapi Brahman Chubby Dasar',
    shortSlug: 't1_brahman_dasar',
    treeName: 'Sapi Brahman Chubby',
  },
  {
    id: 't2-caramel',
    tier: 2,
    label: 'Tier 2 · Brahman Karamel Susu',
    recipeLabel: 'Brahman × Jersey',
    shortSlug: 't2_brahman_karamel',
    treeName: 'Brahman Karamel Susu',
  },
  {
    id: 't2-belt',
    tier: 2,
    label: 'Tier 2 · Brahman Sabuk Arang',
    recipeLabel: 'Brahman × Belted Galloway',
    shortSlug: 't2_brahman_sabuk',
    treeName: 'Brahman Sabuk Arang',
  },
  {
    id: 't2-copper',
    tier: 2,
    label: 'Tier 2 · Brahman Tembaga Merah',
    recipeLabel: 'Brahman × Limousin',
    shortSlug: 't2_brahman_tembaga',
    treeName: 'Brahman Tembaga Merah',
  },
  {
    id: 't2-silver',
    tier: 2,
    label: 'Tier 2 · Brahman Mutiara Perak',
    recipeLabel: 'Brahman × Holstein',
    shortSlug: 't2_brahman_mutiara',
    treeName: 'Brahman Mutiara Perak',
  },
  {
    id: 't3-tiger',
    tier: 3,
    label: 'Tier 3 · Brahman Panglima Kasta',
    recipeLabel: 'Quest T2 · Karamel Susu × Texas Longhorn',
    shortSlug: 't3_brahman_panglima',
    treeName: 'Brahman Panglima Kasta',
  },
  {
    id: 't3-snow',
    tier: 3,
    label: 'Tier 3 · Brahman Salju Suci',
    recipeLabel: 'Quest T2 · Mutiara Perak × Hereford',
    shortSlug: 't3_brahman_salju',
    treeName: 'Brahman Salju Suci',
  },
  {
    id: 't4-shogun-bronze',
    tier: 4,
    label: 'Tier 4 · Brahman Shogun Perunggu',
    recipeLabel: 'Quest T3 · Panglima Kasta × Wagyu',
    shortSlug: 't4_brahman_shogun',
    treeName: 'Brahman Shogun Perunggu',
  },
  {
    id: 't4-lotus',
    tier: 4,
    label: 'Tier 4 · Brahman Dewi Teratai',
    recipeLabel: 'Quest T3 · Salju Suci × Highland',
    shortSlug: 't4_brahman_teratai',
    treeName: 'Brahman Dewi Teratai',
  },
  {
    id: 't5-indigo-lyre',
    tier: 5,
    label: 'Tier 5 · Brahman Maharaja Nila Emas',
    recipeLabel: 'Quest T4 Apex · Shogun Perunggu',
    shortSlug: 't5_brahman_maharaja_nila',
    treeName: 'Brahman Maharaja Nila Emas',
  },
  {
    id: 't5-jade-kudu',
    tier: 5,
    label: 'Tier 5 · Brahman Maharaja Giok Suci',
    recipeLabel: 'Quest T4 Apex · Dewi Teratai',
    shortSlug: 't5_brahman_maharaja_giok',
    treeName: 'Brahman Maharaja Giok Suci',
  },
];

export function getHybridTiersForPreset(presetId: string): AnimalHybridMeta[] {
  if (presetId === 'sapi-yak') return YAK_HYBRID_TIERS;
  if (presetId === 'sapi-coklat-holstein') return HOLSTEIN_HYBRID_TIERS;
  if (presetId === 'sapi-texas-longhorn') return LONGHORN_HYBRID_TIERS;
  if (presetId === 'sapi-highland-berbulu') return HIGHLAND_HYBRID_TIERS;
  if (presetId === 'sapi-brahman-chubby') return BRAHMAN_HYBRID_TIERS;
  return [];
}

export function getDefaultHybridForPreset(presetId: string): string {
  if (
    presetId === 'sapi-yak' ||
    presetId === 'sapi-coklat-holstein' ||
    presetId === 'sapi-texas-longhorn' ||
    presetId === 'sapi-highland-berbulu' ||
    presetId === 'sapi-brahman-chubby'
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
  chestFur?: {
    color: string;
    length?: number;
    bibLength?: number;
    tipLightness?: number;
    swayAmount?: number;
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
    chestFur: {
      color: '#8F2D18',
      length: 0.24,
      bibLength: 1.04,
      tipLightness: 0.36,
      swayAmount: 0.34,
      roughness: 0.84,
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
    chestFur: {
      color: '#D4963B',
      length: 0.26,
      bibLength: 1.58,
      tipLightness: 0.42,
      swayAmount: 0.38,
      roughness: 0.82,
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
    chestFur: {
      color: '#EBF4FF',
      length: 0.26,
      bibLength: 1.58,
      tipLightness: 0.34,
      swayAmount: 0.38,
      roughness: 0.82,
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

function makeChestFurNode(cf: NonNullable<LonghornHybridSpec['chestFur']>): AnimalNode {
  const rough = cf.roughness ?? 0.84;
  return {
    id: 'fur-coat',
    name: 'Bulu Dada (Surai V)',
    role: 'fur',
    shape: 'furCoat',
    op: 'union',
    enabled: true,
    mirrorX: false,
    blend: 0,
    color: cf.color,
    roughness: rough,
    position: [0, 0, 0],
    rotation: [0, 0, 0],
    scale: [1, 1, 1],
    taper: 0,
    bend: 0,
    furParams: {
      length: cf.length ?? 0.24,
      gravity: 0.84,
      bangsLength: 1.0,
      skirtLength: 1.55,
      bibLength: cf.bibLength ?? 1.2,
      tipLightness: cf.tipLightness ?? 0.36,
      swayAmount: cf.swayAmount ?? 0.36,
      underbellyFur: false,
      bibColor: cf.color,
    },
    placer: {
      enabled: false,
      alignToNormal: false,
      normalOffset: 0,
      anchorNormal: [0, 1, 0],
    },
    children: [
      {
        id: 'fur-dada-tengah',
        name: 'Surai Dada V',
        role: 'furStroke',
        shape: 'furStroke',
        op: 'union',
        enabled: true,
        mirrorX: false,
        blend: 0,
        color: cf.color,
        roughness: rough,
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
        furStrokeParams: {
          zone: 'neck',
          anchorOffset: [0, -0.08, 0.22],
          rayDir: [0.0, -0.48, 0.88],
          sweepDir: [0.0, -0.92, 0.36],
          endSweepDir: [0.0, -0.98, -0.14],
          length: 1.56,
          width: 1.22,
          thickness: 0.98,
          curve: 0.0,
          layerLift: 0.01,
          forks: 4,
        },
        children: [],
      },
    ],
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
      const clean = children.filter(
        (c) => c.id !== 'zebu-hump' && c.id !== 'dewlap' && c.id !== 'fur-coat'
      );
      const extras: AnimalNode[] = [];
      if (spec.hump) extras.push(makeHumpNode(spec.hump, spec.baseColor));
      if (spec.dewlap) extras.push(makeDewlapNode(spec.dewlap));
      if (spec.chestFur) extras.push(makeChestFurNode(spec.chestFur));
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

interface HighlandHybridSpec {
  treeName: string;
  coatColor: string;
  furRoughness?: number;
  bangsColor: string;
  bibColor: string;
  headFurColor?: string;
  skirtColor?: string;
  legColor?: string;
  snoutColor: string;
  smileColor?: string;
  tailColor: string;
  hoofColor?: string;
  bellColor?: string;
  bellRoughness?: number;
  bellScale?: Vec3;
  eyeScale?: Vec3;
  bodyScale?: Vec3;
  neckScale?: Vec3;
  hump?: {
    position: Vec3;
    rotation: Vec3;
    scale: Vec3;
    color?: string;
  };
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
    hornStyle?: HornStyle;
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
  stripes?: {
    color: string;
    frequency: number;
    contrast: number;
    angle: number;
  };
}

const HIGHLAND_SPECS: Record<Exclude<HighlandHybridTierId, 'tier1'>, HighlandHybridSpec> = {
  't2-oreo': {
    treeName: 'Highland Sabuk Oreo',
    coatColor: '#1E2026',
    furRoughness: 0.86,
    bangsColor: '#2E313A',
    bibColor: '#F6F4EE',
    snoutColor: '#56535B',
    tailColor: '#18191F',
    hoofColor: '#17171B',
    bellColor: '#DDE5EF',
    bellRoughness: 0.22,
    furOverrides: {
      length: 0.24,
      bangsLength: 1.62,
      bangsStyle: 'fluffy',
      skirtLength: 1.56,
      bibStyle: 'u',
      bibLength: 1.0,
      tipLightness: 0.28,
    },
    horns: {
      position: [0.23, 0.36, -0.01],
      rotation: [8, 0, -22],
      scale: [0.036, 0.088, 0.036],
      taper: 0.34,
      bend: -0.26,
      color: '#DCD6CD',
      roughness: 0.44,
      alignToNormal: true,
      anchorNormal: [0.56, 0.82, -0.04],
    },
    ears: { color: '#1E2026' },
    spots: [
      {
        id: 'spot-belt',
        name: 'Sabuk Salju Oreo (360°)',
        position: [0, 0, 0.02],
        scale: [2.4, 2.4, 0.28],
        color: '#F6F4EE',
        softness: 0.045,
      },
    ],
  },
  't2-longhorn': {
    treeName: 'Highland Tanduk Sabit',
    coatColor: '#75331E',
    furRoughness: 0.84,
    bangsColor: '#A8522E',
    bibColor: '#F3E3CD',
    snoutColor: '#CFA28C',
    tailColor: '#542112',
    hoofColor: '#2D1D17',
    bodyScale: [0.46, 0.4, 0.72],
    furOverrides: {
      length: 0.245,
      bangsLength: 1.66,
      bangsStyle: 'fluffy',
      skirtLength: 1.6,
      bibStyle: 'u',
      bibLength: 1.04,
      tipLightness: 0.32,
    },
    horns: {
      position: [0.26, 0.3, -0.02],
      rotation: [8, 0, -82],
      scale: [0.056, 0.35, 0.056],
      taper: 0.65,
      bend: 0.5,
      color: '#EBDAC2',
      roughness: 0.36,
      alignToNormal: false,
    },
    ears: { color: '#75331E' },
  },
  't2-honey': {
    treeName: 'Highland Pirang Madu',
    coatColor: '#DDA052',
    furRoughness: 0.86,
    bangsColor: '#F4CA7B',
    bibColor: '#FAF3E6',
    snoutColor: '#F5C4B4',
    smileColor: '#B56352',
    tailColor: '#C48136',
    hoofColor: '#69452B',
    bellColor: '#F5B547',
    bellRoughness: 0.22,
    eyeScale: [0.074, 0.066, 0.074],
    furOverrides: {
      length: 0.24,
      bangsLength: 1.68,
      bangsStyle: 'fluffy',
      skirtLength: 1.56,
      bibStyle: 'u',
      bibLength: 1.02,
      tipLightness: 0.34,
    },
    horns: {
      position: [0.24, 0.35, -0.02],
      rotation: [6, 0, -28],
      scale: [0.042, 0.125, 0.042],
      taper: 0.18,
      bend: -0.42,
      color: '#EADAC2',
      roughness: 0.4,
      alignToNormal: true,
      anchorNormal: [0.56, 0.82, -0.04],
    },
    ears: { color: '#D49144' },
  },
  't2-silver': {
    treeName: 'Highland Punuk Perak',
    coatColor: '#B9BDC4',
    furRoughness: 0.82,
    bangsColor: '#D6DAE0',
    bibColor: '#F7F9FC',
    skirtColor: '#A6ACB5',
    snoutColor: '#9A969B',
    tailColor: '#989CA6',
    hoofColor: '#484952',
    bellColor: '#DCE5F0',
    bellRoughness: 0.2,
    hump: {
      position: [0, 0.42, 0.14],
      rotation: [-14, 0, 0],
      scale: [0.41, 0.28, 0.25],
      color: '#B9BDC4',
    },
    furOverrides: {
      length: 0.245,
      bangsLength: 1.64,
      bangsStyle: 'fluffy',
      skirtLength: 1.6,
      bibStyle: 'u',
      bibLength: 1.05,
      tipLightness: 0.28,
    },
    horns: {
      position: [0.24, 0.32, -0.01],
      rotation: [10, 0, -56],
      scale: [0.048, 0.19, 0.048],
      taper: 0.4,
      bend: 0.38,
      color: '#E2DDD5',
      roughness: 0.38,
      alignToNormal: false,
    },
    ears: {
      position: [0.405, 0.11, 0.01],
      rotation: [10, 0, -84],
      scale: [0.115, 0.25, 0.115],
      bend: 0.28,
      color: '#AEB3BC',
      alignToNormal: true,
      anchorNormal: [0.95, 0.24, 0.04],
    },
  },
  't3-ember': {
    treeName: 'Highland Bara Skotlandia',
    coatColor: '#7A2318',
    furRoughness: 0.8,
    bangsColor: '#B54A26',
    bibColor: '#F2DEC2',
    skirtColor: '#5C1912',
    legColor: '#3B1412',
    snoutColor: '#9E6F62',
    tailColor: '#4D1610',
    hoofColor: '#221614',
    bellColor: '#EDA938',
    bellRoughness: 0.2,
    bodyScale: [0.47, 0.41, 0.73],
    neckScale: [0.28, 0.17, 0.28],
    furOverrides: {
      length: 0.255,
      bangsLength: 1.68,
      bangsStyle: 'fluffy',
      skirtLength: 1.68,
      bibStyle: 'u',
      bibLength: 1.15,
      tipLightness: 0.36,
    },
    stripes: {
      color: '#211412',
      frequency: 7.5,
      contrast: 0.78,
      angle: 18,
    },
    horns: {
      position: [0.25, 0.31, 0],
      rotation: [22, 0, -58],
      scale: [0.062, 0.31, 0.062],
      taper: 0.58,
      bend: 0.56,
      color: '#E2D2B5',
      roughness: 0.32,
      alignToNormal: false,
    },
    ears: { color: '#6E1E14' },
  },
  't3-caramel': {
    treeName: 'Highland Karamel Salju',
    coatColor: '#B86A35',
    furRoughness: 0.84,
    bangsColor: '#FBF9F4',
    headFurColor: '#FBF9F4',
    bibColor: '#FCF9F2',
    snoutColor: '#F3C7BB',
    smileColor: '#A8584B',
    tailColor: '#F7F3EA',
    hoofColor: '#69452B',
    bellColor: '#F2C142',
    bellRoughness: 0.2,
    eyeScale: [0.072, 0.064, 0.072],
    furOverrides: {
      length: 0.25,
      bangsLength: 1.68,
      bangsStyle: 'fluffy',
      skirtLength: 1.64,
      bibStyle: 'u',
      bibLength: 1.12,
      tipLightness: 0.32,
    },
    horns: {
      position: [0.24, 0.34, -0.01],
      rotation: [8, 0, -48],
      scale: [0.048, 0.18, 0.048],
      taper: 0.36,
      bend: -0.46,
      color: '#F4ECDC',
      roughness: 0.32,
      alignToNormal: false,
    },
    ears: { color: '#B86A35' },
  },
  't4-shogun-chestnut': {
    treeName: 'Highland Shogun Kastanye',
    coatColor: '#1E1B1E',
    furRoughness: 0.68,
    bangsColor: '#C46833',
    bibColor: '#E5A852',
    skirtColor: '#3A1F1B',
    legColor: '#1B181B',
    snoutColor: '#5B4C4A',
    tailColor: '#B55726',
    hoofColor: '#231917',
    bellColor: '#D6DFEB',
    bellRoughness: 0.18,
    bodyScale: [0.48, 0.41, 0.73],
    neckScale: [0.29, 0.18, 0.29],
    hump: {
      position: [0, 0.43, 0.14],
      rotation: [-15, 0, 0],
      scale: [0.43, 0.29, 0.25],
      color: '#1E1B1E',
    },
    furOverrides: {
      length: 0.265,
      bangsLength: 1.7,
      bangsStyle: 'fluffy',
      skirtLength: 1.78,
      bibStyle: 'u',
      bibLength: 1.38,
      tipLightness: 0.38,
    },
    stripes: {
      color: '#9C401E',
      frequency: 7,
      contrast: 0.68,
      angle: 18,
    },
    horns: {
      position: [0.26, 0.3, 0.01],
      rotation: [28, 0, -48],
      scale: [0.064, 0.34, 0.064],
      taper: 0.62,
      bend: 0.64,
      color: '#E5D8C1',
      roughness: 0.28,
      alignToNormal: false,
    },
    ears: { color: '#241F22' },
  },
  't4-cotton-princess': {
    treeName: 'Highland Putri Kapas',
    coatColor: '#FAF6F4',
    furRoughness: 0.74,
    bangsColor: '#F5D5B8',
    bibColor: '#FFFFFF',
    skirtColor: '#F2E5DF',
    legColor: '#EFE4DF',
    snoutColor: '#F4C5BA',
    smileColor: '#B5635D',
    tailColor: '#F2D2B8',
    hoofColor: '#916D5E',
    bellColor: '#FFD970',
    bellRoughness: 0.16,
    eyeScale: [0.072, 0.064, 0.072],
    hump: {
      position: [0, 0.42, 0.13],
      rotation: [-14, 0, 0],
      scale: [0.41, 0.28, 0.24],
      color: '#FAF6F4',
    },
    furOverrides: {
      length: 0.26,
      bangsLength: 1.68,
      bangsStyle: 'fluffy',
      skirtLength: 1.76,
      bibStyle: 'u',
      bibLength: 1.38,
      tipLightness: 0.3,
    },
    horns: {
      position: [0.25, 0.32, -0.01],
      rotation: [12, 0, -60],
      scale: [0.052, 0.24, 0.052],
      taper: 0.5,
      bend: 0.48,
      color: '#F5ECDA',
      roughness: 0.24,
      alignToNormal: false,
    },
    ears: {
      position: [0.405, 0.11, 0.01],
      rotation: [10, 0, -82],
      scale: [0.115, 0.24, 0.115],
      bend: 0.26,
      color: '#F2C6B8',
      alignToNormal: true,
      anchorNormal: [0.95, 0.24, 0.04],
    },
  },
  't5-golden-lion': {
    treeName: 'Highland Maharaja Singa Emas',
    coatColor: '#6E1B1A',
    furRoughness: 0.66,
    bangsColor: '#F4D378',
    bibColor: '#F9E6B3',
    skirtColor: '#D4963B',
    legColor: '#4D1517',
    snoutColor: '#D9A78E',
    tailColor: '#F4D378',
    hoofColor: '#9A752A',
    bellColor: '#FFE058',
    bellRoughness: 0.14,
    bellScale: [0.34, 0.34, 0.34],
    bodyScale: [0.49, 0.42, 0.72],
    neckScale: [0.29, 0.19, 0.29],
    hump: {
      position: [0, 0.44, 0.14],
      rotation: [-15, 0, 0],
      scale: [0.44, 0.31, 0.26],
      color: '#6E1B1A',
    },
    furOverrides: {
      length: 0.27,
      bangsLength: 1.72,
      bangsStyle: 'fluffy',
      skirtLength: 1.88,
      bibStyle: 'u',
      bibLength: 1.95,
      tipLightness: 0.42,
    },
    stripes: {
      color: '#E5AA42',
      frequency: 6.5,
      contrast: 0.56,
      angle: 18,
    },
    spots: [
      {
        id: 'spot-royal-mantle',
        name: 'Jubah Emas Bahu & Punuk',
        position: [0, 0.34, 0.02],
        scale: [0.44, 0.28, 0.54],
        color: '#DF9F3E',
        softness: 0.14,
      },
    ],
    horns: {
      position: [0.26, 0.3, 0.01],
      rotation: [18, 0, -68],
      scale: [0.068, 0.36, 0.068],
      taper: 0.64,
      bend: 0.66,
      color: '#F5E4AE',
      roughness: 0.24,
      alignToNormal: false,
      hornStyle: 'ramSpiral',
    },
    ears: {
      position: [0.405, 0.11, 0.01],
      rotation: [10, 0, -80],
      scale: [0.11, 0.22, 0.11],
      bend: 0.24,
      color: '#8C2A24',
      alignToNormal: true,
      anchorNormal: [0.95, 0.24, 0.04],
    },
  },
  't5-sakura-cloud': {
    treeName: 'Highland Maharaja Awan Sakura',
    coatColor: '#FBF6F8',
    furRoughness: 0.68,
    bangsColor: '#F4AFC0',
    bibColor: '#FFFFFF',
    skirtColor: '#F5CFD9',
    legColor: '#F2D7DF',
    snoutColor: '#F5B9C6',
    smileColor: '#BD6278',
    tailColor: '#F09FB4',
    hoofColor: '#A67B6E',
    bellColor: '#FFD3C4',
    bellRoughness: 0.14,
    bellScale: [0.34, 0.34, 0.34],
    bodyScale: [0.49, 0.42, 0.72],
    neckScale: [0.29, 0.19, 0.29],
    hump: {
      position: [0, 0.44, 0.14],
      rotation: [-15, 0, 0],
      scale: [0.44, 0.31, 0.26],
      color: '#FBF6F8',
    },
    furOverrides: {
      length: 0.27,
      bangsLength: 1.72,
      bangsStyle: 'fluffy',
      skirtLength: 1.88,
      bibStyle: 'u',
      bibLength: 1.95,
      tipLightness: 0.34,
    },
    spots: [
      {
        id: 'spot-royal-mantle',
        name: 'Jubah Sakura Bahu & Punuk',
        position: [0, 0.34, 0.02],
        scale: [0.44, 0.28, 0.54],
        color: '#F5C4D1',
        softness: 0.14,
      },
    ],
    horns: {
      position: [0.25, 0.31, 0.01],
      rotation: [12, 0, -56],
      scale: [0.064, 0.36, 0.064],
      taper: 0.64,
      bend: 0.66,
      color: '#FFF4F6',
      roughness: 0.2,
      alignToNormal: false,
      hornStyle: 'royalCrescent',
    },
    ears: {
      position: [0.405, 0.11, 0.01],
      rotation: [10, 0, -82],
      scale: [0.11, 0.23, 0.11],
      bend: 0.24,
      color: '#F2B8C6',
      alignToNormal: true,
      anchorNormal: [0.95, 0.24, 0.04],
    },
  },
};

function applyHighlandHybrid(baseTree: AnimalNode, hybridId: string): AnimalNode {
  const spec = HIGHLAND_SPECS[hybridId as Exclude<HighlandHybridTierId, 'tier1'>];
  if (!spec) return baseTree;

  const transformNode = (node: AnimalNode): AnimalNode => {
    let next: AnimalNode = { ...node };

    if (node.id === 'root') {
      next.name = spec.treeName;
      next.color = spec.coatColor;
    } else if (node.id === 'body') {
      next.color = spec.coatColor;
      if (spec.bodyScale) next.scale = [...spec.bodyScale];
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
    } else if (node.id === 'smile' && spec.smileColor) {
      next.color = spec.smileColor;
    } else if (node.id === 'eyes' && spec.eyeScale) {
      next.scale = [...spec.eyeScale];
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
      if (spec.horns.hornStyle && spec.horns.hornStyle !== 'default') {
        next.hornStyle = spec.horns.hornStyle;
      } else {
        delete next.hornStyle;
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

    if (node.id === 'head') {
      const withoutCrown = children.filter((c) => c.id !== 'crown-horns');
      children = spec.crownHorns
        ? [...withoutCrown, makeCrownHornsNode(spec.crownHorns)]
        : withoutCrown;
    }

    if (node.id === 'body') {
      const clean = children.filter(
        (c) => c.id !== 'zebu-hump' && c.id !== 'patterns-folder'
      );
      const extras: AnimalNode[] = [];
      if ((spec.spots && spec.spots.length > 0) || spec.stripes) {
        const patternFolder = makePatternFolderNode(spec.spots ?? []);
        if (spec.stripes) {
          patternFolder.children = [
            ...patternFolder.children,
            makeStripesNode(spec.stripes),
          ];
        }
        extras.push(patternFolder);
      }
      if (spec.hump) {
        extras.push(makeHumpNode(spec.hump, spec.coatColor));
      }
      if (extras.length > 0) {
        clean.unshift(...extras);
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

interface BrahmanHybridSpec {
  treeName: string;
  baseColor: string;
  headColor?: string;
  roughness?: number;
  humpColor?: string;
  humpScale?: Vec3;
  dewlapColor?: string;
  dewlapScale?: Vec3;
  hideDewlap?: boolean;
  snoutColor: string;
  smileColor?: string;
  hoofColor: string;
  tailColor: string;
  bodyScale?: Vec3;
  eyeScale?: Vec3;
  bell?: {
    color: string;
    roughness?: number;
    scale?: Vec3;
  };
  spots?: SpotSpec[];
  stripes?: {
    color: string;
    frequency: number;
    contrast: number;
    angle: number;
  };
  chestFur?: {
    color: string;
    length?: number;
    bibLength?: number;
    tipLightness?: number;
    swayAmount?: number;
    roughness?: number;
  };
  ears?: {
    position?: Vec3;
    rotation?: Vec3;
    scale?: Vec3;
    bend?: number;
    color?: string;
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
    hornStyle?: HornStyle;
  };
}

const BRAHMAN_SPECS: Record<Exclude<BrahmanHybridTierId, 'tier1'>, BrahmanHybridSpec> = {
  't2-caramel': {
    treeName: 'Brahman Karamel Susu',
    baseColor: '#C88B54',
    roughness: 0.78,
    humpColor: '#BA7C46',
    dewlapColor: '#E5BC96',
    snoutColor: '#564137',
    smileColor: '#362721',
    hoofColor: '#48342A',
    tailColor: '#69422C',
    eyeScale: [0.072, 0.06, 0.072],
    bell: {
      color: '#E29B4E',
      roughness: 0.22,
      scale: [0.29, 0.29, 0.29],
    },
    ears: { color: '#B57742' },
    horns: {
      position: [0.20, 0.35, -0.02],
      rotation: [0, 0, 6],
      scale: [0.042, 0.085, 0.042],
      taper: 0.16,
      bend: 0.24,
      color: '#5C4436',
      roughness: 0.44,
      alignToNormal: true,
      anchorNormal: [0.52, 0.85, -0.04],
    },
  },
  't2-belt': {
    treeName: 'Brahman Sabuk Arang',
    baseColor: '#2B2D34',
    roughness: 0.78,
    humpColor: '#24262D',
    humpScale: [0.40, 0.27, 0.24],
    dewlapColor: '#3B3E47',
    snoutColor: '#66636B',
    smileColor: '#302D34',
    hoofColor: '#1B1C21',
    tailColor: '#202127',
    bell: {
      color: '#D6DFEB',
      roughness: 0.2,
      scale: [0.29, 0.29, 0.29],
    },
    spots: [
      {
        id: 'spot-belt',
        name: 'Sabuk Putih Oreo (360°)',
        position: [0, 0, 0.02],
        scale: [2.4, 2.4, 0.28],
        color: '#F6F4EE',
        softness: 0.045,
      },
    ],
    ears: { color: '#26282F' },
    horns: {
      position: [0.20, 0.35, -0.02],
      rotation: [0, 0, 4],
      scale: [0.042, 0.078, 0.042],
      taper: 0.12,
      bend: 0.22,
      color: '#DFDCD5',
      roughness: 0.42,
      alignToNormal: true,
      anchorNormal: [0.52, 0.85, -0.04],
    },
  },
  't2-copper': {
    treeName: 'Brahman Tembaga Merah',
    baseColor: '#B54B27',
    roughness: 0.74,
    humpColor: '#A13D1C',
    humpScale: [0.41, 0.28, 0.24],
    dewlapColor: '#E8B87E',
    snoutColor: '#E5AE96',
    hoofColor: '#543222',
    tailColor: '#7D2C16',
    ears: { color: '#9E3D1E' },
    horns: {
      position: [0.22, 0.33, -0.01],
      rotation: [10, 0, -48],
      scale: [0.05, 0.18, 0.05],
      taper: 0.44,
      bend: 0.42,
      color: '#EBD9C1',
      roughness: 0.36,
      alignToNormal: false,
    },
  },
  't2-silver': {
    treeName: 'Brahman Mutiara Perak',
    baseColor: '#F3F5F8',
    roughness: 0.76,
    humpColor: '#F3F5F8',
    dewlapColor: '#E8ECF2',
    snoutColor: '#D6C4C2',
    hoofColor: '#4F5763',
    tailColor: '#758294',
    bell: {
      color: '#D8E3F0',
      roughness: 0.2,
      scale: [0.29, 0.29, 0.29],
    },
    spots: [
      {
        id: 'spot-1',
        name: 'Totol Bahu Perak',
        position: [0.35, 0.22, 0.20],
        scale: [0.32, 0.28, 0.34],
        color: '#7D8A9C',
        softness: 0.06,
      },
      {
        id: 'spot-2',
        name: 'Totol Pinggul Perak',
        position: [-0.36, 0.14, -0.22],
        scale: [0.34, 0.3, 0.38],
        color: '#6E7B8E',
        softness: 0.06,
      },
      {
        id: 'face-patch',
        name: 'Bercak Wajah Perak',
        position: [0.33, 0.04, 0.2],
        scale: [0.16, 0.19, 0.18],
        color: '#7D8A9C',
        softness: 0.055,
      },
    ],
    ears: { color: '#8A96A8' },
    horns: {
      position: [0.21, 0.34, -0.01],
      rotation: [8, 0, -34],
      scale: [0.046, 0.14, 0.046],
      taper: 0.32,
      bend: 0.34,
      color: '#E4E0D8',
      roughness: 0.38,
      alignToNormal: false,
    },
  },
  't3-tiger': {
    treeName: 'Brahman Panglima Kasta',
    baseColor: '#914624',
    roughness: 0.72,
    humpColor: '#7D391B',
    humpScale: [0.43, 0.3, 0.25],
    dewlapColor: '#D69956',
    snoutColor: '#BA856E',
    hoofColor: '#3B2318',
    tailColor: '#4F1E0E',
    bodyScale: [0.46, 0.42, 0.65],
    bell: {
      color: '#E3A642',
      roughness: 0.2,
      scale: [0.3, 0.3, 0.3],
    },
    stripes: {
      color: '#24140F',
      frequency: 7.5,
      contrast: 0.8,
      angle: 18,
    },
    ears: { color: '#6E3219' },
    horns: {
      position: [0.23, 0.32, -0.01],
      rotation: [14, 0, -64],
      scale: [0.056, 0.29, 0.056],
      taper: 0.62,
      bend: 0.54,
      color: '#EAD8BE',
      roughness: 0.3,
      alignToNormal: false,
    },
  },
  't3-snow': {
    treeName: 'Brahman Salju Suci',
    baseColor: '#8D9AA8',
    headColor: '#FAF7F0',
    roughness: 0.76,
    humpColor: '#9BA8B6',
    dewlapColor: '#F2ECE1',
    snoutColor: '#F2C6BA',
    hoofColor: '#4E5866',
    tailColor: '#FAF7F0',
    bell: {
      color: '#E2ECF7',
      roughness: 0.18,
      scale: [0.3, 0.3, 0.3],
    },
    spots: [
      {
        id: 'spot-1',
        name: 'Corak Awan Samping',
        position: [0.38, 0.18, 0.08],
        scale: [0.32, 0.28, 0.42],
        color: '#FAF7F0',
        softness: 0.08,
        mirrorX: true,
      },
    ],
    ears: { color: '#8390A0' },
    horns: {
      position: [0.22, 0.32, -0.01],
      rotation: [10, 0, -52],
      scale: [0.05, 0.22, 0.05],
      taper: 0.48,
      bend: 0.44,
      color: '#F4ECDC',
      roughness: 0.28,
      alignToNormal: false,
    },
  },
  't4-shogun-bronze': {
    treeName: 'Brahman Shogun Perunggu',
    baseColor: '#1E2027',
    roughness: 0.64,
    humpColor: '#181920',
    humpScale: [0.44, 0.32, 0.26],
    dewlapColor: '#A67A44',
    dewlapScale: [0.12, 0.055, 0.35],
    snoutColor: '#5B545A',
    smileColor: '#2C2629',
    hoofColor: '#9C762F',
    tailColor: '#D49E48',
    bodyScale: [0.47, 0.43, 0.66],
    bell: {
      color: '#F0C24B',
      roughness: 0.18,
      scale: [0.31, 0.31, 0.31],
    },
    stripes: {
      color: '#C48C3C',
      frequency: 7.0,
      contrast: 0.74,
      angle: 16,
    },
    ears: { color: '#282A33' },
    horns: {
      position: [0.24, 0.31, 0],
      rotation: [22, 0, -60],
      scale: [0.06, 0.32, 0.06],
      taper: 0.64,
      bend: 0.58,
      color: '#E5D5B8',
      roughness: 0.24,
      alignToNormal: false,
    },
  },
  't4-lotus': {
    treeName: 'Brahman Dewi Teratai',
    baseColor: '#FAF6FA',
    roughness: 0.72,
    humpColor: '#F5ECF5',
    humpScale: [0.41, 0.29, 0.25],
    hideDewlap: true,
    snoutColor: '#F4C4CF',
    smileColor: '#B55B73',
    hoofColor: '#8B7082',
    tailColor: '#D4A8CF',
    eyeScale: [0.07, 0.058, 0.07],
    bell: {
      color: '#F5D0E6',
      roughness: 0.16,
      scale: [0.31, 0.31, 0.31],
    },
    spots: [
      {
        id: 'spot-1',
        name: 'Corak Teratai Bahu',
        position: [0.34, 0.20, 0.14],
        scale: [0.32, 0.28, 0.36],
        color: '#DFB4DB',
        softness: 0.09,
        mirrorX: true,
      },
      {
        id: 'spot-2',
        name: 'Corak Teratai Belakang',
        position: [-0.34, 0.12, -0.24],
        scale: [0.34, 0.3, 0.34],
        color: '#CE9AC9',
        softness: 0.09,
      },
    ],
    chestFur: {
      color: '#FFF4FA',
      length: 0.23,
      bibLength: 1.08,
      tipLightness: 0.34,
      swayAmount: 0.34,
      roughness: 0.84,
    },
    ears: { color: '#D9B0D6' },
    horns: {
      position: [0.22, 0.32, -0.01],
      rotation: [12, 0, -56],
      scale: [0.052, 0.25, 0.052],
      taper: 0.54,
      bend: 0.48,
      color: '#FAF0F6',
      roughness: 0.22,
      alignToNormal: false,
    },
  },
  't5-indigo-lyre': {
    treeName: 'Brahman Maharaja Nila Emas',
    baseColor: '#1D274D',
    roughness: 0.62,
    humpColor: '#E0AE43',
    humpScale: [0.46, 0.34, 0.27],
    dewlapColor: '#E5B852',
    dewlapScale: [0.125, 0.06, 0.36],
    snoutColor: '#667091',
    smileColor: '#2A314A',
    hoofColor: '#B3892D',
    tailColor: '#F5D26B',
    bodyScale: [0.48, 0.43, 0.67],
    bell: {
      color: '#FFE058',
      roughness: 0.14,
      scale: [0.34, 0.34, 0.34],
    },
    spots: [
      {
        id: 'spot-royal-mantle',
        name: 'Jubah Emas Bahu & Punuk',
        position: [0, 0.33, 0.04],
        scale: [0.44, 0.28, 0.50],
        color: '#E0AE43',
        softness: 0.13,
      },
    ],
    stripes: {
      color: '#EBBF52',
      frequency: 6.5,
      contrast: 0.58,
      angle: 18,
    },
    ears: {
      position: [0.405, 0.1, 0.01],
      rotation: [10, 0, -80],
      scale: [0.115, 0.26, 0.115],
      bend: 0.26,
      color: '#2A3768',
    },
    horns: {
      position: [0.23, 0.32, 0],
      rotation: [10, 0, -48],
      scale: [0.062, 0.38, 0.062],
      taper: 0.64,
      bend: 0.6,
      color: '#F6E8BD',
      roughness: 0.2,
      alignToNormal: false,
      hornStyle: 'lyreCrown',
    },
  },
  't5-jade-kudu': {
    treeName: 'Brahman Maharaja Giok Suci',
    baseColor: '#F6FBF8',
    roughness: 0.64,
    humpColor: '#63AE90',
    humpScale: [0.45, 0.33, 0.27],
    dewlapColor: '#6EB89B',
    dewlapScale: [0.12, 0.058, 0.35],
    snoutColor: '#F2C7CE',
    smileColor: '#B55C70',
    hoofColor: '#3E735E',
    tailColor: '#66B094',
    bodyScale: [0.48, 0.43, 0.67],
    eyeScale: [0.07, 0.058, 0.07],
    bell: {
      color: '#9BF0CE',
      roughness: 0.14,
      scale: [0.34, 0.34, 0.34],
    },
    spots: [
      {
        id: 'spot-royal-mantle',
        name: 'Jubah Giok Bahu & Punuk',
        position: [0, 0.33, 0.04],
        scale: [0.44, 0.28, 0.50],
        color: '#63AE90',
        softness: 0.13,
      },
    ],
    stripes: {
      color: '#E2C572',
      frequency: 6.5,
      contrast: 0.48,
      angle: 16,
    },
    ears: {
      position: [0.405, 0.1, 0.01],
      rotation: [10, 0, -82],
      scale: [0.115, 0.26, 0.115],
      bend: 0.26,
      color: '#6DB599',
    },
    horns: {
      position: [0.23, 0.32, 0],
      rotation: [10, 0, -48],
      scale: [0.06, 0.38, 0.06],
      taper: 0.64,
      bend: 0.6,
      color: '#E9FAF2',
      roughness: 0.18,
      alignToNormal: false,
      hornStyle: 'helixTwist',
    },
  },
};

function applyBrahmanHybrid(baseTree: AnimalNode, hybridId: string): AnimalNode {
  const spec = BRAHMAN_SPECS[hybridId as Exclude<BrahmanHybridTierId, 'tier1'>];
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
    } else if (node.id === 'zebu-hump') {
      next.color = spec.humpColor ?? spec.baseColor;
      if (spec.roughness !== undefined) next.roughness = spec.roughness;
      if (spec.humpScale) next.scale = [...spec.humpScale];
    } else if (node.id === 'dewlap') {
      if (spec.hideDewlap) {
        next.enabled = false;
      } else {
        next.enabled = true;
        if (spec.dewlapColor) next.color = spec.dewlapColor;
        if (spec.dewlapScale) next.scale = [...spec.dewlapScale];
        if (spec.roughness !== undefined) next.roughness = spec.roughness;
      }
    } else if (node.id === 'legs-folder' || node.id === 'legs-front' || node.id === 'legs-back') {
      next.color = spec.baseColor;
      if (spec.roughness !== undefined) next.roughness = spec.roughness;
    } else if (node.id === 'hoof-front' || node.id === 'hoof-back') {
      next.color = spec.hoofColor;
    } else if (node.id === 'tail') {
      next.color = spec.tailColor;
    } else if (node.id === 'neck') {
      next.color = spec.headColor ?? spec.baseColor;
      if (spec.roughness !== undefined) next.roughness = spec.roughness;
    } else if (node.id === 'neck-bell') {
      if (spec.bell) {
        next.enabled = true;
        next.color = spec.bell.color;
        if (spec.bell.roughness !== undefined) next.roughness = spec.bell.roughness;
        if (spec.bell.scale) next.scale = [...spec.bell.scale];
      } else {
        next.enabled = false;
      }
    } else if (node.id === 'head') {
      next.color = spec.headColor ?? spec.baseColor;
      if (spec.roughness !== undefined) next.roughness = spec.roughness;
    } else if (node.id === 'snout') {
      next.color = spec.snoutColor;
    } else if (node.id === 'smile' && spec.smileColor) {
      next.color = spec.smileColor;
    } else if (node.id === 'eyes' && spec.eyeScale) {
      next.scale = [...spec.eyeScale];
    } else if (node.id === 'ears' && spec.ears) {
      if (spec.ears.position) next.position = [...spec.ears.position];
      if (spec.ears.rotation) next.rotation = [...spec.ears.rotation];
      if (spec.ears.scale) next.scale = [...spec.ears.scale];
      if (spec.ears.bend !== undefined) next.bend = spec.ears.bend;
      if (spec.ears.color) next.color = spec.ears.color;
    } else if (node.id === 'horns') {
      next.position = [...spec.horns.position];
      next.rotation = [...spec.horns.rotation];
      next.scale = [...spec.horns.scale];
      next.taper = spec.horns.taper;
      next.bend = spec.horns.bend;
      next.color = spec.horns.color;
      if (spec.horns.roughness !== undefined) next.roughness = spec.horns.roughness;
      if (spec.horns.hornStyle && spec.horns.hornStyle !== 'default') {
        next.hornStyle = spec.horns.hornStyle;
      } else {
        delete next.hornStyle;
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

    if (node.id === 'body') {
      const clean = children.filter(
        (c) => c.id !== 'patterns-folder' && c.id !== 'fur-coat'
      );
      const extras: AnimalNode[] = [];
      if ((spec.spots && spec.spots.length > 0) || spec.stripes) {
        const patternFolder = makePatternFolderNode(spec.spots ?? []);
        if (spec.stripes) {
          patternFolder.children = [
            ...patternFolder.children,
            makeStripesNode(spec.stripes),
          ];
        }
        extras.push(patternFolder);
      }
      if (spec.chestFur) {
        extras.push(makeChestFurNode(spec.chestFur));
      }
      if (extras.length > 0) {
        clean.unshift(...extras);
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

  if (presetId === 'sapi-highland-berbulu') {
    return applyHighlandHybrid(cloned, hybridId);
  }

  if (presetId === 'sapi-brahman-chubby') {
    return applyBrahmanHybrid(cloned, hybridId);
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
