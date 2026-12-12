import type {
  AnimalNode,
  FurParams,
  HairCrestStyle,
  HoofStyle,
  HornStyle,
  Vec3,
} from '../types/animal';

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

export type GallowayHybridTierId =
  | 'tier1'
  | 't2-bara'
  | 't2-arang'
  | 't2-karamel'
  | 't2-salju'
  | 't3-panglima'
  | 't3-susu'
  | 't4-shogun-sabuk'
  | 't4-dewi-safir'
  | 't5-sabuk-gerhana'
  | 't5-sabuk-kecubung';

export type HerefordHybridTierId =
  | 'tier1'
  | 't2-bara'
  | 't2-wagyu'
  | 't2-sabuk'
  | 't2-madu'
  | 't3-banteng'
  | 't3-stroberi'
  | 't4-shogun-merah'
  | 't4-dewi-koral'
  | 't5-maharaja-karmila'
  | 't5-maharaja-fajar';

export type JerseyHybridTierId =
  | 'tier1'
  | 't2-latte'
  | 't2-oreo'
  | 't2-madu'
  | 't2-cinnamon'
  | 't3-milk-tea'
  | 't3-rose-cream'
  | 't4-golden-butter'
  | 't4-matcha'
  | 't5-pearl-sun'
  | 't5-pearl-fawn';

export type WagyuHybridTierId =
  | 'tier1'
  | 't2-akaushi'
  | 't2-shimofuri'
  | 't2-sabuk'
  | 't2-emas'
  | 't3-banteng-kobe'
  | 't3-kabuto-salju'
  | 't4-shogun-kuro'
  | 't4-dewi-sakura'
  | 't5-maharaja-kuro'
  | 't5-maharaja-fuyu';

export type LimousinHybridTierId =
  | 'tier1'
  | 't2-bara'
  | 't2-sabuk'
  | 't2-surya'
  | 't2-salju'
  | 't3-banteng'
  | 't3-singa'
  | 't4-shogun-bara'
  | 't4-ksatria-mawar'
  | 't5-maharaja-surya'
  | 't5-maharaja-perak';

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

export const GALLOWAY_HYBRID_TIERS: AnimalHybridMeta[] = [
  {
    id: 'tier1',
    tier: 1,
    label: 'Tier 1 · Galloway Oreo (Dasar)',
    recipeLabel: 'Sapi Belted Galloway Dasar',
    shortSlug: 't1_galloway_dasar',
    treeName: 'Sapi Belted Galloway',
  },
  {
    id: 't2-bara',
    tier: 2,
    label: 'Tier 2 · Galloway Sabuk Bara',
    recipeLabel: 'Galloway × Limousin',
    shortSlug: 't2_galloway_bara',
    treeName: 'Galloway Sabuk Bara',
  },
  {
    id: 't2-arang',
    tier: 2,
    label: 'Tier 2 · Galloway Arang Marmer',
    recipeLabel: 'Galloway × Wagyu',
    shortSlug: 't2_galloway_arang',
    treeName: 'Galloway Arang Marmer',
  },
  {
    id: 't2-karamel',
    tier: 2,
    label: 'Tier 2 · Galloway Karamel Oreo',
    recipeLabel: 'Galloway × Jersey',
    shortSlug: 't2_galloway_karamel',
    treeName: 'Galloway Karamel Oreo',
  },
  {
    id: 't2-salju',
    tier: 2,
    label: 'Tier 2 · Galloway Wajah Salju',
    recipeLabel: 'Galloway × Hereford',
    shortSlug: 't2_galloway_wajah_salju',
    treeName: 'Galloway Wajah Salju',
  },
  {
    id: 't3-panglima',
    tier: 3,
    label: 'Tier 3 · Galloway Panglima Sabuk',
    recipeLabel: 'Quest T2 · Arang Marmer × Brahman',
    shortSlug: 't3_galloway_panglima',
    treeName: 'Galloway Panglima Sabuk',
  },
  {
    id: 't3-susu',
    tier: 3,
    label: 'Tier 3 · Galloway Susu Marmer',
    recipeLabel: 'Quest T2 · Karamel Oreo × Holstein',
    shortSlug: 't3_galloway_susu_marmer',
    treeName: 'Galloway Susu Marmer',
  },
  {
    id: 't4-shogun-sabuk',
    tier: 4,
    label: 'Tier 4 · Galloway Shogun Sabuk Emas',
    recipeLabel: 'Quest T3 · Panglima Sabuk × Longhorn',
    shortSlug: 't4_galloway_shogun_sabuk',
    treeName: 'Galloway Shogun Sabuk Emas',
  },
  {
    id: 't4-dewi-safir',
    tier: 4,
    label: 'Tier 4 · Galloway Dewi Safir',
    recipeLabel: 'Quest T3 · Susu Marmer × Brahman',
    shortSlug: 't4_galloway_dewi_safir',
    treeName: 'Galloway Dewi Safir',
  },
  {
    id: 't5-sabuk-gerhana',
    tier: 5,
    label: 'Tier 5 · Galloway Maharaja Sabuk Gerhana',
    recipeLabel: 'Quest T4 Apex · Shogun Sabuk Emas',
    shortSlug: 't5_galloway_maharaja_gerhana',
    treeName: 'Galloway Maharaja Sabuk Gerhana',
  },
  {
    id: 't5-sabuk-kecubung',
    tier: 5,
    label: 'Tier 5 · Galloway Maharaja Sabuk Kecubung',
    recipeLabel: 'Quest T4 Apex · Dewi Safir',
    shortSlug: 't5_galloway_maharaja_kecubung',
    treeName: 'Galloway Maharaja Sabuk Kecubung',
  },
];

export const HEREFORD_HYBRID_TIERS: AnimalHybridMeta[] = [
  {
    id: 'tier1',
    tier: 1,
    label: 'Tier 1 · Hereford Klasik (Dasar)',
    recipeLabel: 'Sapi Hereford Dasar',
    shortSlug: 't1_hereford_dasar',
    treeName: 'Sapi Hereford',
  },
  {
    id: 't2-bara',
    tier: 2,
    label: 'Tier 2 · Hereford Merah Bara',
    recipeLabel: 'Hereford × Limousin',
    shortSlug: 't2_hereford_bara',
    treeName: 'Hereford Merah Bara',
  },
  {
    id: 't2-wagyu',
    tier: 2,
    label: 'Tier 2 · Hereford Obsidian Wagyu',
    recipeLabel: 'Hereford × Wagyu',
    shortSlug: 't2_hereford_wagyu',
    treeName: 'Hereford Obsidian Wagyu',
  },
  {
    id: 't2-sabuk',
    tier: 2,
    label: 'Tier 2 · Hereford Sabuk Salju',
    recipeLabel: 'Hereford × Belted Galloway',
    shortSlug: 't2_hereford_sabuk_salju',
    treeName: 'Hereford Sabuk Salju',
  },
  {
    id: 't2-madu',
    tier: 2,
    label: 'Tier 2 · Hereford Karamel Madu',
    recipeLabel: 'Hereford × Jersey',
    shortSlug: 't2_hereford_karamel_madu',
    treeName: 'Hereford Karamel Madu',
  },
  {
    id: 't3-banteng',
    tier: 3,
    label: 'Tier 3 · Hereford Banteng Perunggu',
    recipeLabel: 'Quest T2 · Obsidian Wagyu × Brahman',
    shortSlug: 't3_hereford_banteng_perunggu',
    treeName: 'Hereford Banteng Perunggu',
  },
  {
    id: 't3-stroberi',
    tier: 3,
    label: 'Tier 3 · Hereford Stroberi Susu',
    recipeLabel: 'Quest T2 · Karamel Madu × Holstein',
    shortSlug: 't3_hereford_stroberi_susu',
    treeName: 'Hereford Stroberi Susu',
  },
  {
    id: 't4-shogun-merah',
    tier: 4,
    label: 'Tier 4 · Hereford Shogun Merah',
    recipeLabel: 'Quest T3 · Banteng Perunggu × Longhorn',
    shortSlug: 't4_hereford_shogun_merah',
    treeName: 'Hereford Shogun Merah',
  },
  {
    id: 't4-dewi-koral',
    tier: 4,
    label: 'Tier 4 · Hereford Dewi Koral',
    recipeLabel: 'Quest T3 · Stroberi Susu × Brahman',
    shortSlug: 't4_hereford_dewi_koral',
    treeName: 'Hereford Dewi Koral',
  },
  {
    id: 't5-maharaja-karmila',
    tier: 5,
    label: 'Tier 5 · Hereford Maharaja Ksatria Bara',
    recipeLabel: 'Quest T4 Apex · Shogun Merah',
    shortSlug: 't5_hereford_maharaja_ksatria',
    treeName: 'Hereford Maharaja Ksatria Bara',
  },
  {
    id: 't5-maharaja-fajar',
    tier: 5,
    label: 'Tier 5 · Hereford Maharaja Fajar Delima',
    recipeLabel: 'Quest T4 Apex · Dewi Koral',
    shortSlug: 't5_hereford_maharaja_fajar',
    treeName: 'Hereford Maharaja Fajar Delima',
  },
];

export const JERSEY_HYBRID_TIERS: AnimalHybridMeta[] = [
  {
    id: 'tier1',
    tier: 1,
    label: 'Tier 1 · Jersey Karamel (Dasar)',
    recipeLabel: 'Sapi Jersey Dasar · Kaki Cagak 3',
    shortSlug: 't1_jersey_dasar',
    treeName: 'Sapi Jersey',
  },
  {
    id: 't2-latte',
    tier: 2,
    label: 'Tier 2 · Jersey Latte Marmer',
    recipeLabel: 'Jersey × Holstein',
    shortSlug: 't2_jersey_latte',
    treeName: 'Jersey Latte Marmer',
  },
  {
    id: 't2-oreo',
    tier: 2,
    label: 'Tier 2 · Jersey Krim Oreo',
    recipeLabel: 'Jersey × Belted Galloway',
    shortSlug: 't2_jersey_oreo',
    treeName: 'Jersey Krim Oreo',
  },
  {
    id: 't2-madu',
    tier: 2,
    label: 'Tier 2 · Jersey Madu Wajah Salju',
    recipeLabel: 'Jersey × Hereford',
    shortSlug: 't2_jersey_madu',
    treeName: 'Jersey Madu Wajah Salju',
  },
  {
    id: 't2-cinnamon',
    tier: 2,
    label: 'Tier 2 · Jersey Kayu Manis',
    recipeLabel: 'Jersey × Limousin',
    shortSlug: 't2_jersey_cinnamon',
    treeName: 'Jersey Kayu Manis',
  },
  {
    id: 't3-milk-tea',
    tier: 3,
    label: 'Tier 3 · Jersey Pangeran Teh Susu',
    recipeLabel: 'Quest T2 · Latte Marmer × Brahman',
    shortSlug: 't3_jersey_teh_susu',
    treeName: 'Jersey Pangeran Teh Susu',
  },
  {
    id: 't3-rose-cream',
    tier: 3,
    label: 'Tier 3 · Jersey Putri Mawar Krim',
    recipeLabel: 'Quest T2 · Krim Oreo × Highland',
    shortSlug: 't3_jersey_mawar_krim',
    treeName: 'Jersey Putri Mawar Krim',
  },
  {
    id: 't4-golden-butter',
    tier: 4,
    label: 'Tier 4 · Jersey Adipati Emas',
    recipeLabel: 'Quest T3 · Pangeran Teh Susu × Longhorn',
    shortSlug: 't4_jersey_adipati_emas',
    treeName: 'Jersey Adipati Emas',
  },
  {
    id: 't4-matcha',
    tier: 4,
    label: 'Tier 4 · Jersey Dewi Matcha',
    recipeLabel: 'Quest T3 · Putri Mawar Krim × Yak',
    shortSlug: 't4_jersey_dewi_matcha',
    treeName: 'Jersey Dewi Matcha',
  },
  {
    id: 't5-pearl-sun',
    tier: 5,
    label: 'Tier 5 · Jersey Maharani Mutiara Surya',
    recipeLabel: 'Quest T4 Apex · Adipati Emas',
    shortSlug: 't5_jersey_mutiara_surya',
    treeName: 'Jersey Maharani Mutiara Surya',
  },
  {
    id: 't5-pearl-fawn',
    tier: 5,
    label: 'Tier 5 · Jersey Maharani Rusa Salju',
    recipeLabel: 'Quest T4 Apex · Dewi Matcha',
    shortSlug: 't5_jersey_rusa_salju',
    treeName: 'Jersey Maharani Rusa Salju',
  },
];

export const WAGYU_HYBRID_TIERS: AnimalHybridMeta[] = [
  {
    id: 'tier1',
    tier: 1,
    label: 'Tier 1 · Wagyu Kuroge (Dasar)',
    recipeLabel: 'Sapi Wagyu Dasar · Tapak Baja Sumo',
    shortSlug: 't1_wagyu_dasar',
    treeName: 'Sapi Wagyu',
  },
  {
    id: 't2-akaushi',
    tier: 2,
    label: 'Tier 2 · Wagyu Akaushi Merah',
    recipeLabel: 'Wagyu × Limousin',
    shortSlug: 't2_wagyu_akaushi',
    treeName: 'Wagyu Akaushi Merah',
  },
  {
    id: 't2-shimofuri',
    tier: 2,
    label: 'Tier 2 · Wagyu Marmer A5 Salju',
    recipeLabel: 'Wagyu × Holstein',
    shortSlug: 't2_wagyu_shimofuri',
    treeName: 'Wagyu Marmer A5 Salju',
  },
  {
    id: 't2-sabuk',
    tier: 2,
    label: 'Tier 2 · Wagyu Sabuk Yokozuna',
    recipeLabel: 'Wagyu × Belted Galloway',
    shortSlug: 't2_wagyu_yokozuna',
    treeName: 'Wagyu Sabuk Yokozuna',
  },
  {
    id: 't2-emas',
    tier: 2,
    label: 'Tier 2 · Wagyu Karamel Kobe',
    recipeLabel: 'Wagyu × Jersey',
    shortSlug: 't2_wagyu_karamel_kobe',
    treeName: 'Wagyu Karamel Kobe',
  },
  {
    id: 't3-banteng-kobe',
    tier: 3,
    label: 'Tier 3 · Wagyu Banteng Kobe',
    recipeLabel: 'Quest T2 · Akaushi Merah × Brahman',
    shortSlug: 't3_wagyu_banteng_kobe',
    treeName: 'Wagyu Banteng Kobe',
  },
  {
    id: 't3-kabuto-salju',
    tier: 3,
    label: 'Tier 3 · Wagyu Kabuto Salju',
    recipeLabel: 'Quest T2 · Marmer A5 Salju × Highland',
    shortSlug: 't3_wagyu_kabuto_salju',
    treeName: 'Wagyu Kabuto Salju',
  },
  {
    id: 't4-shogun-kuro',
    tier: 4,
    label: 'Tier 4 · Wagyu Shogun Kuroge',
    recipeLabel: 'Quest T3 · Banteng Kobe × Longhorn',
    shortSlug: 't4_wagyu_shogun_kuroge',
    treeName: 'Wagyu Shogun Kuroge',
  },
  {
    id: 't4-dewi-sakura',
    tier: 4,
    label: 'Tier 4 · Wagyu Dewi Sakura',
    recipeLabel: 'Quest T3 · Kabuto Salju × Jersey',
    shortSlug: 't4_wagyu_dewi_sakura',
    treeName: 'Wagyu Dewi Sakura',
  },
  {
    id: 't5-maharaja-kuro',
    tier: 5,
    label: 'Tier 5 · Wagyu Maharaja Daimyo Kuroge',
    recipeLabel: 'Quest T4 Apex · Shogun Kuroge',
    shortSlug: 't5_wagyu_daimyo_kuroge',
    treeName: 'Wagyu Maharaja Daimyo Kuroge',
  },
  {
    id: 't5-maharaja-fuyu',
    tier: 5,
    label: 'Tier 5 · Wagyu Maharaja Fuyu Salju',
    recipeLabel: 'Quest T4 Apex · Dewi Sakura',
    shortSlug: 't5_wagyu_fuyu_salju',
    treeName: 'Wagyu Maharaja Fuyu Salju',
  },
];

export const LIMOUSIN_HYBRID_TIERS: AnimalHybridMeta[] = [
  {
    id: 'tier1',
    tier: 1,
    label: 'Tier 1 · Limousin Merah Gandum (Dasar)',
    recipeLabel: 'Sapi Limousin Dasar · Badan Panjang',
    shortSlug: 't1_limousin_dasar',
    treeName: 'Sapi Limousin',
  },
  {
    id: 't2-bara',
    tier: 2,
    label: 'Tier 2 · Limousin Hitam Bara',
    recipeLabel: 'Limousin × Wagyu',
    shortSlug: 't2_limousin_hitam_bara',
    treeName: 'Limousin Hitam Bara',
  },
  {
    id: 't2-sabuk',
    tier: 2,
    label: 'Tier 2 · Limousin Sabuk Gandum',
    recipeLabel: 'Limousin × Belted Galloway',
    shortSlug: 't2_limousin_sabuk_gandum',
    treeName: 'Limousin Sabuk Gandum',
  },
  {
    id: 't2-surya',
    tier: 2,
    label: 'Tier 2 · Limousin Karamel Surya',
    recipeLabel: 'Limousin × Jersey',
    shortSlug: 't2_limousin_karamel_surya',
    treeName: 'Limousin Karamel Surya',
  },
  {
    id: 't2-salju',
    tier: 2,
    label: 'Tier 2 · Limousin Wajah Salju',
    recipeLabel: 'Limousin × Hereford',
    shortSlug: 't2_limousin_wajah_salju',
    treeName: 'Limousin Wajah Salju',
  },
  {
    id: 't3-banteng',
    tier: 3,
    label: 'Tier 3 · Limousin Banteng Perunggu',
    recipeLabel: 'Quest T2 · Hitam Bara × Brahman',
    shortSlug: 't3_limousin_banteng_perunggu',
    treeName: 'Limousin Banteng Perunggu',
  },
  {
    id: 't3-singa',
    tier: 3,
    label: 'Tier 3 · Limousin Singa Gandum',
    recipeLabel: 'Quest T2 · Karamel Surya × Highland',
    shortSlug: 't3_limousin_singa_gandum',
    treeName: 'Limousin Singa Gandum',
  },
  {
    id: 't4-shogun-bara',
    tier: 4,
    label: 'Tier 4 · Limousin Shogun Bara',
    recipeLabel: 'Quest T3 · Banteng Perunggu × Longhorn',
    shortSlug: 't4_limousin_shogun_bara',
    treeName: 'Limousin Shogun Bara',
  },
  {
    id: 't4-ksatria-mawar',
    tier: 4,
    label: 'Tier 4 · Limousin Kesatria Mawar',
    recipeLabel: 'Quest T3 · Singa Gandum × Holstein',
    shortSlug: 't4_limousin_kesatria_mawar',
    treeName: 'Limousin Kesatria Mawar',
  },
  {
    id: 't5-maharaja-surya',
    tier: 5,
    label: 'Tier 5 · Limousin Maharaja Surya Emas',
    recipeLabel: 'Quest T4 Apex · Shogun Bara',
    shortSlug: 't5_limousin_maharaja_surya',
    treeName: 'Limousin Maharaja Surya Emas',
  },
  {
    id: 't5-maharaja-perak',
    tier: 5,
    label: 'Tier 5 · Limousin Maharaja Singa Perak',
    recipeLabel: 'Quest T4 Apex · Kesatria Mawar',
    shortSlug: 't5_limousin_maharaja_perak',
    treeName: 'Limousin Maharaja Singa Perak',
  },
];

export function getHybridTiersForPreset(presetId: string): AnimalHybridMeta[] {
  if (presetId === 'sapi-yak') return YAK_HYBRID_TIERS;
  if (presetId === 'sapi-coklat-holstein') return HOLSTEIN_HYBRID_TIERS;
  if (presetId === 'sapi-texas-longhorn') return LONGHORN_HYBRID_TIERS;
  if (presetId === 'sapi-highland-berbulu') return HIGHLAND_HYBRID_TIERS;
  if (presetId === 'sapi-brahman-chubby') return BRAHMAN_HYBRID_TIERS;
  if (presetId === 'sapi-belted-galloway') return GALLOWAY_HYBRID_TIERS;
  if (presetId === 'sapi-hereford') return HEREFORD_HYBRID_TIERS;
  if (presetId === 'sapi-jersey') return JERSEY_HYBRID_TIERS;
  if (presetId === 'sapi-wagyu') return WAGYU_HYBRID_TIERS;
  if (presetId === 'sapi-limousin') return LIMOUSIN_HYBRID_TIERS;
  return [];
}

export function getDefaultHybridForPreset(presetId: string): string {
  if (
    presetId === 'sapi-yak' ||
    presetId === 'sapi-coklat-holstein' ||
    presetId === 'sapi-texas-longhorn' ||
    presetId === 'sapi-highland-berbulu' ||
    presetId === 'sapi-brahman-chubby' ||
    presetId === 'sapi-belted-galloway' ||
    presetId === 'sapi-hereford' ||
    presetId === 'sapi-jersey' ||
    presetId === 'sapi-wagyu' ||
    presetId === 'sapi-limousin'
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
  udderScale?: Vec3;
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
    udderScale: [0.148, 0.096, 0.168],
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
    eyeScale: [0.078, 0.02, 0.078],
    udderScale: [0.148, 0.096, 0.168],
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
    udderScale: [0.148, 0.096, 0.168],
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
    udderScale: [0.148, 0.096, 0.168],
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
    udderScale: [0.164, 0.104, 0.188],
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
    eyeScale: [0.078, 0.02, 0.078],
    udderScale: [0.164, 0.104, 0.188],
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
    udderScale: [0.180, 0.111, 0.208],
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
    udderScale: [0.180, 0.111, 0.208],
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
    udderScale: [0.194, 0.118, 0.228],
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
    udderScale: [0.194, 0.118, 0.228],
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
    } else if (node.id === 'udder' && spec.udderScale) {
      next = {
        ...next,
        name: 'Ambing Susu (Udder)',
        role: 'accessory',
        shape: 'udder',
        op: 'union',
        mirrorX: false,
        blend: 0,
        color: '#F4A6BA',
        roughness: 0.72,
        scale: [...spec.udderScale],
        taper: 0,
        bend: 0,
        placer: {
          enabled: true,
          alignToNormal: false,
          normalOffset: -0.012,
          anchorNormal: [0, -1, 0],
          targetMode: 'parent',
          flushToSurface: true,
        },
      };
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
      if (!spec.dewlap && spec.chestFur) extras.push(makeChestFurNode(spec.chestFur));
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
    eyeScale: [0.074, 0.02, 0.074],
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
    eyeScale: [0.072, 0.02, 0.072],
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
    eyeScale: [0.072, 0.02, 0.072],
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
      } else if (zone === 'dewlap') {
        next.color = spec.bibColor ?? spec.coatColor;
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
    eyeScale: [0.072, 0.02, 0.072],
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
    eyeScale: [0.07, 0.02, 0.07],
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
    eyeScale: [0.07, 0.02, 0.07],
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
      if (spec.hideDewlap && spec.chestFur) {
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

interface GallowayHybridSpec {
  treeName: string;
  baseColor: string;
  headColor?: string;
  roughness?: number;
  snoutColor: string;
  smileColor?: string;
  hoofColor: string;
  tailColor: string;
  crestColor: string;
  crestScale?: Vec3;
  bodyScale?: Vec3;
  neckScale?: Vec3;
  eyeScale?: Vec3;
  bell?: {
    color: string;
    roughness?: number;
    scale?: Vec3;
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
  spots: SpotSpec[];
  stripes?: {
    color: string;
    frequency: number;
    contrast: number;
    angle: number;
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
  horns?: {
    enabled: boolean;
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

const GALLOWAY_SPECS: Record<Exclude<GallowayHybridTierId, 'tier1'>, GallowayHybridSpec> = {
  't2-bara': {
    treeName: 'Galloway Sabuk Bara',
    baseColor: '#B54A28',
    roughness: 0.80,
    snoutColor: '#E5B098',
    hoofColor: '#4A2C20',
    tailColor: '#8B3218',
    crestColor: '#CC5B33',
    spots: [
      {
        id: 'spot-belt',
        name: 'Sabuk Gading 360°',
        position: [0, 0, 0.03],
        scale: [2.4, 2.4, 0.27],
        color: '#F6EBDC',
        softness: 0.045,
      },
    ],
    ears: { color: '#9E3C1E' },
    horns: {
      enabled: true,
      position: [0.22, 0.37, -0.02],
      rotation: [0, 0, 6],
      scale: [0.036, 0.068, 0.036],
      taper: 0.16,
      bend: 0.20,
      color: '#D8C7B2',
      roughness: 0.44,
      alignToNormal: true,
      anchorNormal: [0.52, 0.85, -0.04],
    },
  },
  't2-arang': {
    treeName: 'Galloway Arang Marmer',
    baseColor: '#18191F',
    roughness: 0.68,
    snoutColor: '#4B4D57',
    hoofColor: '#15161B',
    tailColor: '#1A1B21',
    crestColor: '#2B2D36',
    spots: [
      {
        id: 'spot-belt',
        name: 'Sabuk Perak Marmer 360°',
        position: [0, 0, 0.03],
        scale: [2.4, 2.4, 0.28],
        color: '#DFE3EA',
        softness: 0.055,
      },
    ],
    ears: { color: '#1B1C23' },
    horns: {
      enabled: true,
      position: [0.22, 0.37, -0.02],
      rotation: [0, 0, 4],
      scale: [0.034, 0.058, 0.034],
      taper: 0.12,
      bend: 0.16,
      color: '#CFCBD0',
      roughness: 0.42,
      alignToNormal: true,
      anchorNormal: [0.52, 0.85, -0.04],
    },
  },
  't2-karamel': {
    treeName: 'Galloway Karamel Oreo',
    baseColor: '#D99B52',
    roughness: 0.80,
    snoutColor: '#F4BEB0',
    smileColor: '#A85B52',
    hoofColor: '#69452C',
    tailColor: '#C4813B',
    crestColor: '#E5B06B',
    eyeScale: [0.076, 0.02, 0.076],
    spots: [
      {
        id: 'spot-belt',
        name: 'Sabuk Susu Oreo 360°',
        position: [0, 0, 0.03],
        scale: [2.4, 2.4, 0.28],
        color: '#FCF9F2',
        softness: 0.05,
      },
    ],
    ears: { color: '#C98740' },
    horns: {
      enabled: true,
      position: [0.22, 0.37, -0.02],
      rotation: [0, 0, 6],
      scale: [0.032, 0.048, 0.032],
      taper: 0.15,
      bend: 0.14,
      color: '#DFCEBA',
      roughness: 0.45,
      alignToNormal: true,
      anchorNormal: [0.52, 0.85, -0.04],
    },
  },
  't2-salju': {
    treeName: 'Galloway Wajah Salju',
    baseColor: '#9E3A24',
    headColor: '#FAF8F4',
    roughness: 0.80,
    snoutColor: '#F2B8AE',
    smileColor: '#A8524C',
    hoofColor: '#4A2B20',
    tailColor: '#F8F6F2',
    crestColor: '#FAF8F4',
    crestScale: [0.24, 0.19, 0.22],
    spots: [
      {
        id: 'spot-belt',
        name: 'Sabuk Salju 360°',
        position: [0, 0, 0.03],
        scale: [2.4, 2.4, 0.28],
        color: '#F8F6F2',
        softness: 0.045,
      },
      {
        id: 'spot-chest-salju',
        name: 'Dada Salju Hereford',
        position: [0, -0.08, 0.56],
        scale: [0.30, 0.30, 0.24],
        color: '#FAF8F4',
        softness: 0.06,
      },
    ],
    ears: { color: '#8E301D' },
    horns: {
      enabled: true,
      position: [0.22, 0.36, -0.01],
      rotation: [6, 0, -24],
      scale: [0.040, 0.115, 0.040],
      taper: 0.22,
      bend: 0.32,
      color: '#EDE4D4',
      roughness: 0.38,
      alignToNormal: true,
      anchorNormal: [0.52, 0.85, -0.04],
    },
  },
  't3-panglima': {
    treeName: 'Galloway Panglima Sabuk',
    baseColor: '#25232A',
    roughness: 0.72,
    snoutColor: '#5B5056',
    hoofColor: '#362A22',
    tailColor: '#C99F5C',
    crestColor: '#38343E',
    crestScale: [0.25, 0.20, 0.23],
    bodyScale: [0.47, 0.42, 0.68],
    bell: {
      color: '#D8A24A',
      roughness: 0.20,
      scale: [0.30, 0.30, 0.30],
    },
    dewlap: {
      position: [0, 0.02, 0.60],
      rotation: [-20, 0, 0],
      scale: [0.105, 0.048, 0.31],
      color: '#D6B684',
    },
    spots: [
      {
        id: 'spot-belt',
        name: 'Sabuk Sampanye 360°',
        position: [0, 0, 0.03],
        scale: [2.4, 2.4, 0.30],
        color: '#EBD3A8',
        softness: 0.05,
      },
    ],
    ears: { color: '#2B2830' },
    horns: {
      enabled: true,
      position: [0.23, 0.33, -0.01],
      rotation: [12, 0, -48],
      scale: [0.046, 0.18, 0.046],
      taper: 0.44,
      bend: 0.40,
      color: '#E6D6BC',
      roughness: 0.32,
      alignToNormal: false,
    },
  },
  't3-susu': {
    treeName: 'Galloway Susu Marmer',
    baseColor: '#FAF7F2',
    roughness: 0.76,
    snoutColor: '#F3C4BB',
    smileColor: '#A85E5A',
    hoofColor: '#594238',
    tailColor: '#5C463B',
    crestColor: '#EBD4B7',
    crestScale: [0.25, 0.20, 0.23],
    bell: {
      color: '#E2E9F2',
      roughness: 0.18,
      scale: [0.29, 0.29, 0.29],
    },
    dewlap: {
      position: [0, 0.02, 0.60],
      rotation: [-20, 0, 0],
      scale: [0.095, 0.042, 0.28],
      color: '#F2E7D8',
    },
    spots: [
      {
        id: 'spot-belt-halo',
        name: 'Bingkai Sabuk Karamel 360°',
        position: [0, 0, 0.03],
        scale: [2.4, 2.4, 0.36],
        color: '#E8CFAF',
        softness: 0.055,
      },
      {
        id: 'spot-belt',
        name: 'Sabuk Kakao Marmer 360°',
        position: [0, 0, 0.03],
        scale: [2.4, 2.4, 0.22],
        color: '#5C463B',
        softness: 0.05,
      },
      {
        id: 'spot-hip-susu',
        name: 'Totol Pinggul Marmer',
        position: [-0.36, 0.14, -0.34],
        scale: [0.28, 0.24, 0.30],
        color: '#6E5548',
        softness: 0.07,
      },
    ],
    ears: { color: '#7D5E4E' },
    horns: {
      enabled: true,
      position: [0.23, 0.34, -0.01],
      rotation: [8, 0, -40],
      scale: [0.044, 0.155, 0.044],
      taper: 0.36,
      bend: 0.36,
      color: '#F2EAE0',
      roughness: 0.32,
      alignToNormal: false,
    },
  },
  't4-shogun-sabuk': {
    treeName: 'Galloway Shogun Sabuk Emas',
    baseColor: '#17181E',
    roughness: 0.65,
    snoutColor: '#4E4B54',
    hoofColor: '#9C752E',
    tailColor: '#DFA848',
    crestColor: '#CFA044',
    crestScale: [0.27, 0.22, 0.25],
    bodyScale: [0.47, 0.42, 0.68],
    neckScale: [0.28, 0.16, 0.28],
    bell: {
      color: '#F2C549',
      roughness: 0.16,
      scale: [0.31, 0.31, 0.31],
    },
    dewlap: {
      position: [0, 0.01, 0.60],
      rotation: [-20, 0, 0],
      scale: [0.118, 0.056, 0.34],
      color: '#D69F40',
    },
    spots: [
      {
        id: 'spot-belt-outer',
        name: 'Bingkai Sabuk Emas 360°',
        position: [0, 0, 0.03],
        scale: [2.4, 2.4, 0.38],
        color: '#D99E3A',
        softness: 0.045,
      },
      {
        id: 'spot-belt',
        name: 'Sabuk Gading Inti 360°',
        position: [0, 0, 0.03],
        scale: [2.4, 2.4, 0.21],
        color: '#F7EBD2',
        softness: 0.04,
      },
    ],
    stripes: {
      color: '#B88438',
      frequency: 7.0,
      contrast: 0.62,
      angle: 16,
    },
    ears: { color: '#262833' },
    horns: {
      enabled: true,
      position: [0.23, 0.32, 0],
      rotation: [10, 0, -48],
      scale: [0.050, 0.24, 0.050],
      taper: 0.56,
      bend: 0.50,
      color: '#EFE1BE',
      roughness: 0.24,
      alignToNormal: false,
      hornStyle: 'helixTwist',
    },
  },
  't4-dewi-safir': {
    treeName: 'Galloway Dewi Safir',
    baseColor: '#F6F9FD',
    roughness: 0.70,
    snoutColor: '#F2C3CE',
    smileColor: '#B55D76',
    hoofColor: '#4A74A8',
    tailColor: '#76A6DE',
    crestColor: '#79A8DE',
    crestScale: [0.26, 0.21, 0.24],
    eyeScale: [0.072, 0.02, 0.072],
    bodyScale: [0.47, 0.42, 0.68],
    bell: {
      color: '#B8E0FF',
      roughness: 0.16,
      scale: [0.31, 0.31, 0.31],
    },
    dewlap: {
      position: [0, 0.01, 0.60],
      rotation: [-20, 0, 0],
      scale: [0.108, 0.050, 0.32],
      color: '#DCEAF7',
    },
    spots: [
      {
        id: 'spot-belt-outer',
        name: 'Bingkai Sabuk Safir 360°',
        position: [0, 0, 0.03],
        scale: [2.4, 2.4, 0.38],
        color: '#5E90C9',
        softness: 0.045,
      },
      {
        id: 'spot-belt',
        name: 'Sabuk Salju Inti 360°',
        position: [0, 0, 0.03],
        scale: [2.4, 2.4, 0.21],
        color: '#EAF3FC',
        softness: 0.04,
      },
    ],
    ears: { color: '#83ADE0' },
    horns: {
      enabled: true,
      position: [0.23, 0.32, 0],
      rotation: [10, 0, -46],
      scale: [0.048, 0.22, 0.048],
      taper: 0.54,
      bend: 0.48,
      color: '#EDF5FF',
      roughness: 0.20,
      alignToNormal: false,
      hornStyle: 'helixTwist',
    },
  },
  't5-sabuk-gerhana': {
    treeName: 'Galloway Maharaja Sabuk Gerhana',
    baseColor: '#161926',
    roughness: 0.62,
    snoutColor: '#4E546B',
    hoofColor: '#B5892E',
    tailColor: '#F2CB63',
    crestColor: '#F0C75E',
    crestScale: [0.29, 0.24, 0.26],
    bodyScale: [0.48, 0.43, 0.69],
    neckScale: [0.29, 0.17, 0.29],
    bell: {
      color: '#FFE058',
      roughness: 0.14,
      scale: [0.34, 0.34, 0.34],
    },
    dewlap: {
      position: [0, 0.01, 0.61],
      rotation: [-20, 0, 0],
      scale: [0.128, 0.062, 0.36],
      color: '#E3B24B',
    },
    spots: [
      {
        id: 'spot-belt-outer',
        name: 'Bingkai Sabuk Gerhana Emas 360°',
        position: [0, 0, 0.03],
        scale: [2.4, 2.4, 0.41],
        color: '#E8AE3C',
        softness: 0.04,
      },
      {
        id: 'spot-belt',
        name: 'Sabuk Cahaya Gading 360°',
        position: [0, 0, 0.03],
        scale: [2.4, 2.4, 0.22],
        color: '#FFF6DE',
        softness: 0.04,
      },
    ],
    stripes: {
      color: '#D49C38',
      frequency: 6.5,
      contrast: 0.56,
      angle: 16,
    },
    ears: {
      position: [0.402, 0.16, -0.01],
      rotation: [10, 0, -28],
      scale: [0.12, 0.21, 0.115],
      bend: 0.24,
      color: '#252A3F',
      alignToNormal: true,
      anchorNormal: [0.92, 0.34, 0.02],
    },
    horns: {
      enabled: true,
      position: [0.23, 0.32, 0],
      rotation: [10, 0, -48],
      scale: [0.055, 0.28, 0.055],
      taper: 0.60,
      bend: 0.56,
      color: '#F5E6C0',
      roughness: 0.20,
      alignToNormal: false,
      hornStyle: 'kuduFork',
    },
  },
  't5-sabuk-kecubung': {
    treeName: 'Galloway Maharaja Sabuk Kecubung',
    baseColor: '#F8F5FC',
    roughness: 0.64,
    snoutColor: '#F2C3D2',
    smileColor: '#AD5A7C',
    hoofColor: '#7A549E',
    tailColor: '#A97FD4',
    crestColor: '#B58CE0',
    crestScale: [0.29, 0.24, 0.26],
    eyeScale: [0.072, 0.02, 0.072],
    bodyScale: [0.48, 0.43, 0.69],
    neckScale: [0.29, 0.17, 0.29],
    bell: {
      color: '#E0C2FF',
      roughness: 0.14,
      scale: [0.34, 0.34, 0.34],
    },
    dewlap: {
      position: [0, 0.01, 0.61],
      rotation: [-20, 0, 0],
      scale: [0.122, 0.058, 0.35],
      color: '#DEC9F5',
    },
    spots: [
      {
        id: 'spot-belt-outer',
        name: 'Bingkai Sabuk Kecubung 360°',
        position: [0, 0, 0.03],
        scale: [2.4, 2.4, 0.41],
        color: '#8E5CC4',
        softness: 0.04,
      },
      {
        id: 'spot-belt',
        name: 'Sabuk Perak Lavender 360°',
        position: [0, 0, 0.03],
        scale: [2.4, 2.4, 0.22],
        color: '#F2EAFF',
        softness: 0.04,
      },
    ],
    stripes: {
      color: '#B892D6',
      frequency: 6.5,
      contrast: 0.46,
      angle: 16,
    },
    ears: {
      position: [0.402, 0.16, -0.01],
      rotation: [10, 0, -28],
      scale: [0.12, 0.21, 0.115],
      bend: 0.24,
      color: '#A984CF',
      alignToNormal: true,
      anchorNormal: [0.92, 0.34, 0.02],
    },
    horns: {
      enabled: true,
      position: [0.23, 0.32, 0],
      rotation: [10, 0, -48],
      scale: [0.054, 0.27, 0.054],
      taper: 0.60,
      bend: 0.56,
      color: '#F2ECFF',
      roughness: 0.18,
      alignToNormal: false,
      hornStyle: 'kuduFork',
    },
  },
};

function applyGallowayHybrid(baseTree: AnimalNode, hybridId: string): AnimalNode {
  const spec = GALLOWAY_SPECS[hybridId as Exclude<GallowayHybridTierId, 'tier1'>];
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
      next.color = spec.spots[0]?.color ?? '#F6F3EC';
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
      if (spec.neckScale) next.scale = [...spec.neckScale];
    } else if (node.id === 'head') {
      next.color = spec.headColor ?? spec.baseColor;
      if (spec.roughness !== undefined) next.roughness = spec.roughness;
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
    } else if (node.id === 'horns' && spec.horns) {
      next.enabled = spec.horns.enabled;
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

    if (node.id === 'patterns-folder') {
      const patternSpots = makePatternFolderNode(spec.spots).children;
      children = spec.stripes
        ? [...patternSpots, makeStripesNode(spec.stripes)]
        : patternSpots;
    }

    if (node.id === 'neck') {
      const clean = children.filter((c) => c.id !== 'neck-bell');
      children = spec.bell ? [makeBellNode(spec.bell), ...clean] : clean;
    }

    if (node.id === 'body') {
      // Galloway T2-T5: intentionally NO zebu-hump; dewlap grows prominently without a hump!
      const clean = children.filter(
        (c) => c.id !== 'zebu-hump' && c.id !== 'dewlap' && c.id !== 'fur-coat'
      );
      const extras: AnimalNode[] = [];
      if (spec.dewlap) extras.push(makeDewlapNode(spec.dewlap));
      if (!spec.dewlap && spec.chestFur) extras.push(makeChestFurNode(spec.chestFur));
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

interface HerefordHybridSpec {
  treeName: string;
  baseColor: string;
  faceColor: string;
  roughness?: number;
  snoutColor: string;
  smileColor?: string;
  hoofColor: string;
  tailColor: string;
  crestColor: string;
  crestScale?: Vec3;
  bodyScale?: Vec3;
  neckScale?: Vec3;
  eyeScale?: Vec3;
  bell?: {
    color: string;
    roughness?: number;
    scale?: Vec3;
  };
  dewlap?: {
    position?: Vec3;
    rotation?: Vec3;
    scale?: Vec3;
    color: string;
  };
  spots: SpotSpec[];
  stripes?: {
    color: string;
    frequency: number;
    contrast: number;
    angle: number;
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
  horns?: {
    enabled: boolean;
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

function makeHerefordBaseSpots(
  markingColor: string,
  sockColor: string = markingColor,
  brisketColor: string = markingColor
): SpotSpec[] {
  return [
    {
      id: 'spot-brisket-chest',
      name: 'Dada Putih (Brisket)',
      position: [0, -0.06, 0.56],
      scale: [0.34, 0.34, 0.34],
      color: brisketColor,
      softness: 0.055,
    },
    {
      id: 'spot-belly',
      name: 'Garis Perut Bawah',
      position: [0, -0.4, 0.04],
      scale: [0.32, 0.24, 0.62],
      color: markingColor,
      softness: 0.055,
    },
    {
      id: 'spot-neck-crest',
      name: 'Garis Punggung Leher',
      position: [0, 0.4, 0.36],
      scale: [0.16, 0.24, 0.34],
      color: markingColor,
      softness: 0.055,
    },
    {
      id: 'spot-socks-front',
      name: 'Kaus Kaki Depan (Mirror)',
      position: [0.22, -0.61, 0.33],
      scale: [0.18, 0.14, 0.18],
      color: sockColor,
      softness: 0.045,
      mirrorX: true,
    },
    {
      id: 'spot-socks-back',
      name: 'Kaus Kaki Belakang (Mirror)',
      position: [0.23, -0.61, -0.35],
      scale: [0.18, 0.14, 0.18],
      color: sockColor,
      softness: 0.045,
      mirrorX: true,
    },
  ];
}

const HEREFORD_SPECS: Record<Exclude<HerefordHybridTierId, 'tier1'>, HerefordHybridSpec> = {
  't2-bara': {
    treeName: 'Hereford Merah Bara',
    baseColor: '#B5381A',
    faceColor: '#FAF3E8',
    roughness: 0.78,
    snoutColor: '#F3C0AC',
    smileColor: '#8F3C2B',
    hoofColor: '#5B3926',
    tailColor: '#FAF3E8',
    crestColor: '#F6EAD5',
    bodyScale: [0.47, 0.41, 0.71],
    dewlap: { color: '#FAF3E8' },
    spots: makeHerefordBaseSpots('#FAF3E8', '#F2DFC6'),
    ears: { color: '#A12F15' },
    horns: {
      enabled: true,
      position: [0.22, 0.37, -0.02],
      rotation: [16, 0, 10],
      scale: [0.047, 0.115, 0.047],
      taper: 0.24,
      bend: 0.34,
      color: '#E5CFAF',
      roughness: 0.38,
      alignToNormal: true,
      anchorNormal: [0.52, 0.85, -0.04],
    },
  },
  't2-wagyu': {
    treeName: 'Hereford Obsidian Wagyu',
    baseColor: '#202128',
    faceColor: '#F7F5F0',
    roughness: 0.72,
    snoutColor: '#C2B7B8',
    smileColor: '#4A4146',
    hoofColor: '#191A20',
    tailColor: '#F5F2EC',
    crestColor: '#F2EFE8',
    dewlap: { color: '#F7F5F0' },
    spots: makeHerefordBaseSpots('#F7F5F0'),
    ears: { color: '#272932' },
    horns: {
      enabled: true,
      position: [0.22, 0.37, -0.02],
      rotation: [12, 0, 8],
      scale: [0.045, 0.095, 0.045],
      taper: 0.20,
      bend: 0.30,
      color: '#DCD5CA',
      roughness: 0.40,
      alignToNormal: true,
      anchorNormal: [0.52, 0.85, -0.04],
    },
  },
  't2-sabuk': {
    treeName: 'Hereford Sabuk Salju',
    baseColor: '#8E311E',
    faceColor: '#F8F4EC',
    roughness: 0.80,
    snoutColor: '#F2C1AE',
    smileColor: '#914636',
    hoofColor: '#4E3426',
    tailColor: '#F8F4EC',
    crestColor: '#F5EFE2',
    dewlap: { color: '#F8F4EC' },
    spots: [
      ...makeHerefordBaseSpots('#F8F4EC'),
      {
        id: 'spot-belt',
        name: 'Sabuk Putih Oreo (360°)',
        position: [0, 0, 0.03],
        scale: [2.4, 2.4, 0.26],
        color: '#F8F4EC',
        softness: 0.045,
      },
    ],
    ears: { color: '#822B19' },
    horns: {
      enabled: true,
      position: [0.22, 0.37, -0.02],
      rotation: [12, 0, 14],
      scale: [0.042, 0.072, 0.042],
      taper: 0.16,
      bend: 0.25,
      color: '#E8DBC5',
      roughness: 0.44,
      alignToNormal: true,
      anchorNormal: [0.52, 0.85, -0.04],
    },
  },
  't2-madu': {
    treeName: 'Hereford Karamel Madu',
    baseColor: '#D48844',
    faceColor: '#FDF8EE',
    roughness: 0.80,
    snoutColor: '#F5C4B6',
    smileColor: '#A85C4E',
    hoofColor: '#6E4B32',
    tailColor: '#FDF8EE',
    crestColor: '#F9E8CC',
    eyeScale: [0.077, 0.02, 0.077],
    dewlap: { color: '#FDF8EE' },
    spots: makeHerefordBaseSpots('#FDF8EE'),
    ears: { color: '#C27636' },
    horns: {
      enabled: true,
      position: [0.22, 0.37, -0.02],
      rotation: [12, 0, 10],
      scale: [0.042, 0.076, 0.042],
      taper: 0.20,
      bend: 0.28,
      color: '#EFE3CF',
      roughness: 0.42,
      alignToNormal: true,
      anchorNormal: [0.52, 0.85, -0.04],
    },
  },
  't3-banteng': {
    treeName: 'Hereford Banteng Perunggu',
    baseColor: '#2A201E',
    faceColor: '#F5EDE0',
    roughness: 0.70,
    snoutColor: '#8B7068',
    smileColor: '#3B2B26',
    hoofColor: '#4A3422',
    tailColor: '#E5BD73',
    crestColor: '#EAD2A6',
    crestScale: [0.23, 0.18, 0.22],
    bodyScale: [0.47, 0.41, 0.71],
    neckScale: [0.28, 0.16, 0.28],
    bell: {
      color: '#D8A24A',
      roughness: 0.20,
      scale: [0.29, 0.29, 0.29],
    },
    dewlap: {
      position: [0, -0.15, 0.18],
      rotation: [-18, 0, 0],
      scale: [0.155, 0.21, 0.165],
      color: '#EAD4B2',
    },
    spots: makeHerefordBaseSpots('#F5EDE0', '#EAD0A6', '#EAD4B2'),
    stripes: {
      color: '#945B30',
      frequency: 7.0,
      contrast: 0.56,
      angle: 16,
    },
    ears: { color: '#382B27' },
    horns: {
      enabled: true,
      position: [0.23, 0.34, 0],
      rotation: [16, 0, -24],
      scale: [0.048, 0.175, 0.048],
      taper: 0.46,
      bend: 0.48,
      color: '#EDE0C7',
      roughness: 0.30,
      alignToNormal: false,
    },
  },
  't3-stroberi': {
    treeName: 'Hereford Stroberi Susu',
    baseColor: '#FCF6F4',
    faceColor: '#FFF9FA',
    roughness: 0.74,
    snoutColor: '#F5AEB9',
    smileColor: '#B54E63',
    hoofColor: '#874D5B',
    tailColor: '#D6657B',
    crestColor: '#F7D2DC',
    crestScale: [0.23, 0.18, 0.22],
    eyeScale: [0.076, 0.02, 0.076],
    bell: {
      color: '#F5CBD8',
      roughness: 0.18,
      scale: [0.29, 0.29, 0.29],
    },
    dewlap: {
      position: [0, -0.14, 0.17],
      rotation: [-18, 0, 0],
      scale: [0.15, 0.20, 0.155],
      color: '#FFF9FA',
    },
    spots: [
      {
        id: 'spot-saddle-berry',
        name: 'Mantel Punggung Stroberi',
        position: [0, 0.26, -0.06],
        scale: [0.56, 0.34, 0.54],
        color: '#D6657B',
        softness: 0.08,
      },
      {
        id: 'spot-hip-berry',
        name: 'Totol Pinggul Rosi (Mirror)',
        position: [0.34, 0.08, -0.32],
        scale: [0.26, 0.24, 0.28],
        color: '#C74F67',
        softness: 0.07,
        mirrorX: true,
      },
      ...makeHerefordBaseSpots('#FFF9FA', '#F7D4DF', '#FFF9FA'),
    ],
    ears: { color: '#DF7A8F' },
    horns: {
      enabled: true,
      position: [0.23, 0.35, -0.01],
      rotation: [12, 0, -18],
      scale: [0.045, 0.14, 0.045],
      taper: 0.38,
      bend: 0.38,
      color: '#FBECEF',
      roughness: 0.30,
      alignToNormal: false,
    },
  },
  't4-shogun-merah': {
    treeName: 'Hereford Shogun Merah',
    baseColor: '#19171E',
    faceColor: '#FBF4E6',
    roughness: 0.65,
    snoutColor: '#C49A8E',
    smileColor: '#692C28',
    hoofColor: '#A3762C',
    tailColor: '#E5B454',
    crestColor: '#F2CA78',
    crestScale: [0.25, 0.20, 0.24],
    bodyScale: [0.48, 0.42, 0.72],
    neckScale: [0.29, 0.17, 0.29],
    bell: {
      color: '#F5C94C',
      roughness: 0.16,
      scale: [0.31, 0.31, 0.31],
    },
    dewlap: {
      position: [0, -0.16, 0.18],
      rotation: [-18, 0, 0],
      scale: [0.165, 0.235, 0.175],
      color: '#E8C588',
    },
    spots: [
      {
        id: 'spot-saddle-shogun',
        name: 'Mantel Zirah Merah Tua',
        position: [0, 0.28, -0.06],
        scale: [0.58, 0.34, 0.56],
        color: '#8C2318',
        softness: 0.075,
      },
      ...makeHerefordBaseSpots('#FBF4E6', '#E5C27D', '#E8C588'),
    ],
    stripes: {
      color: '#C78A32',
      frequency: 6.8,
      contrast: 0.58,
      angle: 16,
    },
    ears: { color: '#7D2016' },
    horns: {
      enabled: true,
      position: [0.23, 0.33, 0],
      rotation: [22, 0, -42],
      scale: [0.056, 0.26, 0.056],
      taper: 0.60,
      bend: 0.60,
      color: '#EFE0BE',
      roughness: 0.24,
      alignToNormal: false,
      hornStyle: 'ramSpiral',
    },
  },
  't4-dewi-koral': {
    treeName: 'Hereford Dewi Koral',
    baseColor: '#FFF7F5',
    faceColor: '#FFFFFF',
    roughness: 0.68,
    snoutColor: '#F4BAC2',
    smileColor: '#B55365',
    hoofColor: '#B55C54',
    tailColor: '#E57A73',
    crestColor: '#F7C2BC',
    crestScale: [0.25, 0.19, 0.23],
    eyeScale: [0.074, 0.02, 0.074],
    bodyScale: [0.47, 0.41, 0.71],
    bell: {
      color: '#FFD8CE',
      roughness: 0.16,
      scale: [0.31, 0.31, 0.31],
    },
    dewlap: {
      position: [0, -0.15, 0.18],
      rotation: [-18, 0, 0],
      scale: [0.158, 0.22, 0.168],
      color: '#FFEBE6',
    },
    spots: [
      {
        id: 'spot-saddle-coral',
        name: 'Jubah Koral Mutiara',
        position: [0, 0.26, -0.05],
        scale: [0.56, 0.33, 0.54],
        color: '#E37C75',
        softness: 0.08,
      },
      ...makeHerefordBaseSpots('#FFFFFF', '#FAD2CC', '#FFEBE6'),
    ],
    ears: { color: '#E3827A' },
    horns: {
      enabled: true,
      position: [0.23, 0.33, 0],
      rotation: [10, 0, -44],
      scale: [0.050, 0.24, 0.050],
      taper: 0.54,
      bend: 0.48,
      color: '#FFF0EC',
      roughness: 0.20,
      alignToNormal: false,
      hornStyle: 'royalCrescent',
    },
  },
  't5-maharaja-karmila': {
    treeName: 'Hereford Maharaja Ksatria Bara',
    baseColor: '#16171F',
    faceColor: '#FCF6EA',
    roughness: 0.62,
    snoutColor: '#D6A698',
    smileColor: '#7A302B',
    hoofColor: '#B8892E',
    tailColor: '#F2C963',
    crestColor: '#F5CE6C',
    crestScale: [0.27, 0.22, 0.25],
    bodyScale: [0.48, 0.42, 0.72],
    neckScale: [0.30, 0.175, 0.30],
    bell: {
      color: '#FFE058',
      roughness: 0.14,
      scale: [0.34, 0.34, 0.34],
    },
    dewlap: {
      position: [0, -0.17, 0.18],
      rotation: [-18, 0, 0],
      scale: [0.172, 0.25, 0.182],
      color: '#F2D28B',
    },
    spots: [
      {
        id: 'spot-saddle-maharaja',
        name: 'Jubah Ksatria Merah Delima',
        position: [0, 0.28, -0.06],
        scale: [0.60, 0.36, 0.58],
        color: '#9C2519',
        softness: 0.075,
      },
      ...makeHerefordBaseSpots('#FCF6EA', '#EBC773', '#F2D28B'),
    ],
    stripes: {
      color: '#D99E38',
      frequency: 6.5,
      contrast: 0.56,
      angle: 16,
    },
    ears: {
      position: [0.40, 0.19, -0.02],
      rotation: [8, 0, 12],
      scale: [0.12, 0.19, 0.115],
      bend: 0.20,
      color: '#8E2217',
      alignToNormal: true,
      anchorNormal: [0.89, 0.45, -0.04],
    },
    horns: {
      enabled: true,
      position: [0.23, 0.32, 0],
      rotation: [10, 0, -48],
      scale: [0.056, 0.29, 0.056],
      taper: 0.62,
      bend: 0.56,
      color: '#F6E7BF',
      roughness: 0.20,
      alignToNormal: false,
      hornStyle: 'bullForward',
    },
  },
  't5-maharaja-fajar': {
    treeName: 'Hereford Maharaja Fajar Delima',
    baseColor: '#FDF9F6',
    faceColor: '#FFFFFF',
    roughness: 0.64,
    snoutColor: '#F5BEC7',
    smileColor: '#B54B62',
    hoofColor: '#A6525C',
    tailColor: '#E57A84',
    crestColor: '#F7C97E',
    crestScale: [0.27, 0.22, 0.25],
    eyeScale: [0.074, 0.02, 0.074],
    bodyScale: [0.48, 0.42, 0.72],
    neckScale: [0.295, 0.17, 0.295],
    bell: {
      color: '#FFE08A',
      roughness: 0.14,
      scale: [0.34, 0.34, 0.34],
    },
    dewlap: {
      position: [0, -0.16, 0.18],
      rotation: [-18, 0, 0],
      scale: [0.166, 0.24, 0.178],
      color: '#FFECE8',
    },
    spots: [
      {
        id: 'spot-saddle-fajar',
        name: 'Jubah Fajar Delima Emas',
        position: [0, 0.28, -0.06],
        scale: [0.60, 0.36, 0.58],
        color: '#D65A68',
        softness: 0.075,
      },
      ...makeHerefordBaseSpots('#FFFFFF', '#F7C7C0', '#FFECE8'),
    ],
    stripes: {
      color: '#E6BD6A',
      frequency: 6.5,
      contrast: 0.48,
      angle: 16,
    },
    ears: {
      position: [0.40, 0.19, -0.02],
      rotation: [8, 0, 12],
      scale: [0.12, 0.19, 0.115],
      bend: 0.20,
      color: '#DE6E79',
      alignToNormal: true,
      anchorNormal: [0.89, 0.45, -0.04],
    },
    horns: {
      enabled: true,
      position: [0.23, 0.32, 0],
      rotation: [10, 0, -48],
      scale: [0.055, 0.28, 0.055],
      taper: 0.62,
      bend: 0.56,
      color: '#FFF1ED',
      roughness: 0.18,
      alignToNormal: false,
      hornStyle: 'bullForward',
    },
  },
};

function applyHerefordHybrid(baseTree: AnimalNode, hybridId: string): AnimalNode {
  const spec = HEREFORD_SPECS[hybridId as Exclude<HerefordHybridTierId, 'tier1'>];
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
      next.color = spec.faceColor;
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
      if (spec.neckScale) next.scale = [...spec.neckScale];
    } else if (node.id === 'dewlap') {
      next.enabled = true;
      if (spec.dewlap) {
        next.color = spec.dewlap.color;
        if (spec.dewlap.position) next.position = [...spec.dewlap.position];
        if (spec.dewlap.rotation) next.rotation = [...spec.dewlap.rotation];
        if (spec.dewlap.scale) next.scale = [...spec.dewlap.scale];
      } else {
        next.color = spec.faceColor;
      }
      if (spec.roughness !== undefined) next.roughness = spec.roughness;
    } else if (node.id === 'head') {
      next.color = spec.faceColor;
      if (spec.roughness !== undefined) next.roughness = spec.roughness;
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
    } else if (node.id === 'horns' && spec.horns) {
      next.enabled = spec.horns.enabled;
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

    if (node.id === 'patterns-folder') {
      const patternSpots = makePatternFolderNode(spec.spots).children;
      children = spec.stripes
        ? [...patternSpots, makeStripesNode(spec.stripes)]
        : patternSpots;
    }

    if (node.id === 'neck') {
      const clean = children.filter((c) => c.id !== 'neck-bell');
      children = spec.bell ? [makeBellNode(spec.bell), ...clean] : clean;
    }

    if (node.id === 'body') {
      // Hereford retains its dewlap without chestFur or zebu-hump
      children = children.filter((c) => c.id !== 'zebu-hump' && c.id !== 'fur-coat');
    }

    return {
      ...next,
      children,
    };
  };

  return transformNode(baseTree);
}

interface JerseyHybridSpec {
  treeName: string;
  baseColor: string;
  headColor: string;
  faceShadeColor?: string;
  roughness?: number;
  snoutColor: string;
  muzzleTipColor?: string;
  smileColor?: string;
  hoofColor: string;
  tailColor: string;
  crestColor: string;
  crestScale?: Vec3;
  bodyScale?: Vec3;
  neckScale?: Vec3;
  eyeScale?: Vec3;
  bell?: {
    color: string;
    roughness?: number;
    scale?: Vec3;
  };
  spots: SpotSpec[];
  stripes?: {
    color: string;
    frequency: number;
    contrast: number;
    angle: number;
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
  horns?: {
    enabled: boolean;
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
    antlerStyle?: 'ironStag' | 'crystalStag';
  };
}

function makeJerseyBaseSpots(
  backColor: string,
  legColor: string
): SpotSpec[] {
  return [
    {
      id: 'spot-back-shade',
      name: 'Gradasi Punggung & Bahu',
      position: [0, 0.34, 0.04],
      scale: [0.32, 0.24, 0.58],
      color: backColor,
      softness: 0.14,
      mirrorX: false,
    },
    {
      id: 'spot-leg-front',
      name: 'Kaos Kaki Depan',
      position: [0.21, -0.58, 0.33],
      scale: [0.17, 0.18, 0.17],
      color: legColor,
      softness: 0.11,
      mirrorX: true,
    },
    {
      id: 'spot-leg-back',
      name: 'Kaos Kaki Belakang',
      position: [0.22, -0.58, -0.35],
      scale: [0.18, 0.18, 0.18],
      color: legColor,
      softness: 0.11,
      mirrorX: true,
    },
  ];
}

const JERSEY_SPECS: Record<Exclude<JerseyHybridTierId, 'tier1'>, JerseyHybridSpec> = {
  't2-latte': {
    treeName: 'Jersey Latte Marmer',
    baseColor: '#FBF7EE',
    headColor: '#F7EFE2',
    faceShadeColor: '#B67B48',
    snoutColor: '#EFE0CE',
    muzzleTipColor: '#4A362E',
    hoofColor: '#362720',
    tailColor: '#69452C',
    crestColor: '#A86D3D',
    spots: [
      {
        id: 'spot-latte-saddle',
        name: 'Pelana Latte Punggung',
        position: [0.06, 0.24, 0.0],
        scale: [0.46, 0.30, 0.44],
        color: '#BA7E4A',
        softness: 0.06,
        mirrorX: false,
      },
      {
        id: 'spot-latte-flank',
        name: 'Bercak Marmer Pinggul',
        position: [-0.28, -0.02, -0.36],
        scale: [0.26, 0.22, 0.28],
        color: '#A16838',
        softness: 0.055,
        mirrorX: false,
      },
      {
        id: 'spot-leg-front',
        name: 'Kaos Kaki Latte Depan',
        position: [0.21, -0.58, 0.33],
        scale: [0.17, 0.18, 0.17],
        color: '#8C5932',
        softness: 0.10,
        mirrorX: true,
      },
    ],
    ears: { color: '#A16838' },
  },
  't2-oreo': {
    treeName: 'Jersey Krim Oreo',
    baseColor: '#563B2D',
    headColor: '#4E3427',
    faceShadeColor: '#33221A',
    snoutColor: '#EFE2D2',
    muzzleTipColor: '#2B201E',
    hoofColor: '#362620',
    tailColor: '#F8EFE0',
    crestColor: '#402B21',
    spots: [
      {
        id: 'spot-belt',
        name: 'Sabuk Krim Oreo',
        position: [0, 0.0, 0.02],
        scale: [0.58, 0.56, 0.28],
        color: '#F8EFE0',
        softness: 0.035,
        mirrorX: false,
      },
      ...makeJerseyBaseSpots('#422C21', '#38251C'),
    ],
    ears: { color: '#422C21' },
  },
  't2-madu': {
    treeName: 'Jersey Madu Wajah Salju',
    baseColor: '#D9933B',
    headColor: '#FBF8F3',
    faceShadeColor: '#E8C58E',
    snoutColor: '#FFF4EB',
    muzzleTipColor: '#8F5844',
    hoofColor: '#5C3B22',
    tailColor: '#FFF8EE',
    crestColor: '#FBF4E8',
    spots: [
      ...makeJerseyBaseSpots('#BD7726', '#F8F2E8'),
    ],
    ears: { color: '#D9933B' },
  },
  't2-cinnamon': {
    treeName: 'Jersey Kayu Manis',
    baseColor: '#B85A34',
    headColor: '#A84E2B',
    faceShadeColor: '#75331B',
    snoutColor: '#EED8C0',
    muzzleTipColor: '#40241E',
    hoofColor: '#4A2B1D',
    tailColor: '#6E321C',
    crestColor: '#8A3C20',
    spots: [
      ...makeJerseyBaseSpots('#8F3E1E', '#6B2F18'),
    ],
    ears: { color: '#8F3E1E' },
  },
  't3-milk-tea': {
    treeName: 'Jersey Pangeran Teh Susu',
    baseColor: '#EBD8BE',
    headColor: '#E5CFAF',
    faceShadeColor: '#A87042',
    snoutColor: '#F7ECE0',
    muzzleTipColor: '#543A2E',
    hoofColor: '#69462D',
    tailColor: '#8C5832',
    crestColor: '#BA804D',
    crestScale: [0.19, 0.15, 0.19],
    bell: {
      color: '#D4954E',
      roughness: 0.24,
      scale: [0.068, 0.068, 0.068],
    },
    spots: [
      ...makeJerseyBaseSpots('#BA804D', '#99653B'),
    ],
    ears: {
      position: [0.39, 0.19, -0.02],
      rotation: [8, 0, 12],
      scale: [0.115, 0.18, 0.115],
      bend: 0.22,
      color: '#BA804D',
    },
    horns: {
      enabled: true,
      position: [0.21, 0.36, -0.02],
      rotation: [10, 0, 10],
      scale: [0.040, 0.095, 0.040],
      taper: 0,
      bend: 0.42,
      color: '#EFE2CC',
      roughness: 0.34,
      alignToNormal: true,
      anchorNormal: [0.50, 0.86, -0.04],
    },
  },
  't3-rose-cream': {
    treeName: 'Jersey Putri Mawar Krim',
    baseColor: '#DF9BA3',
    headColor: '#F5DFE2',
    faceShadeColor: '#C47480',
    snoutColor: '#FAF0F2',
    muzzleTipColor: '#8C4E5A',
    smileColor: '#A84E5E',
    hoofColor: '#7A545E',
    tailColor: '#F7E4E8',
    crestColor: '#D67D89',
    crestScale: [0.19, 0.15, 0.19],
    bell: {
      color: '#F5D6E0',
      roughness: 0.20,
      scale: [0.068, 0.068, 0.068],
    },
    spots: [
      {
        id: 'spot-rose-belt',
        name: 'Sabuk Krim Mawar',
        position: [0, 0.0, 0.02],
        scale: [0.56, 0.52, 0.26],
        color: '#FAF0F2',
        softness: 0.045,
        mirrorX: false,
      },
      ...makeJerseyBaseSpots('#C47480', '#F5E4E8'),
    ],
    ears: {
      position: [0.39, 0.19, -0.02],
      rotation: [8, 0, 12],
      scale: [0.115, 0.18, 0.115],
      bend: 0.22,
      color: '#C97B86',
    },
    horns: {
      enabled: true,
      position: [0.21, 0.36, -0.02],
      rotation: [10, 0, 10],
      scale: [0.038, 0.09, 0.038],
      taper: 0,
      bend: 0.44,
      color: '#F7E8EC',
      roughness: 0.28,
      alignToNormal: true,
      anchorNormal: [0.50, 0.86, -0.04],
    },
  },
  't4-golden-butter': {
    treeName: 'Jersey Adipati Emas',
    baseColor: '#F5DC9B',
    headColor: '#FAE7B8',
    faceShadeColor: '#CC8A32',
    roughness: 0.68,
    snoutColor: '#FFF5E2',
    muzzleTipColor: '#7A4E28',
    hoofColor: '#8F6224',
    tailColor: '#E5A83C',
    crestColor: '#F2BF5E',
    crestScale: [0.22, 0.18, 0.22],
    bodyScale: [0.41, 0.38, 0.71],
    neckScale: [0.25, 0.165, 0.25],
    eyeScale: [0.08, 0.02, 0.08],
    bell: {
      color: '#F5C242',
      roughness: 0.18,
      scale: [0.072, 0.072, 0.072],
    },
    spots: [
      {
        id: 'spot-butter-saddle',
        name: 'Pelana Emas Karamel',
        position: [0, 0.28, 0.02],
        scale: [0.48, 0.30, 0.60],
        color: '#C98128',
        softness: 0.08,
        mirrorX: false,
      },
      ...makeJerseyBaseSpots('#D49334', '#BD7D26'),
    ],
    ears: {
      position: [0.39, 0.195, -0.02],
      rotation: [8, 0, 14],
      scale: [0.115, 0.185, 0.115],
      bend: 0.20,
      color: '#D49334',
      alignToNormal: true,
      anchorNormal: [0.89, 0.45, -0.04],
    },
    horns: {
      enabled: true,
      position: [0.21, 0.35, -0.01],
      rotation: [8, 0, -18],
      scale: [0.042, 0.14, 0.042],
      taper: 0.35,
      bend: 0.50,
      color: '#FFF0C2',
      roughness: 0.22,
      alignToNormal: false,
      hornStyle: 'royalCrescent',
    },
  },
  't4-matcha': {
    treeName: 'Jersey Dewi Matcha',
    baseColor: '#F5F2E6',
    headColor: '#F8F6ED',
    faceShadeColor: '#6FA382',
    roughness: 0.68,
    snoutColor: '#FCFAF2',
    muzzleTipColor: '#3B634B',
    smileColor: '#568568',
    hoofColor: '#486E56',
    tailColor: '#72A885',
    crestColor: '#7CB390',
    crestScale: [0.22, 0.18, 0.22],
    bodyScale: [0.41, 0.38, 0.71],
    neckScale: [0.25, 0.165, 0.25],
    eyeScale: [0.08, 0.02, 0.08],
    bell: {
      color: '#A4E0BA',
      roughness: 0.16,
      scale: [0.072, 0.072, 0.072],
    },
    spots: [
      {
        id: 'spot-matcha-saddle',
        name: 'Pelana Hijau Matcha',
        position: [0, 0.28, 0.0],
        scale: [0.48, 0.30, 0.58],
        color: '#649C78',
        softness: 0.075,
        mirrorX: false,
      },
      ...makeJerseyBaseSpots('#72A885', '#5C916F'),
    ],
    ears: {
      position: [0.39, 0.195, -0.02],
      rotation: [8, 0, 14],
      scale: [0.115, 0.185, 0.115],
      bend: 0.20,
      color: '#6FA382',
      alignToNormal: true,
      anchorNormal: [0.89, 0.45, -0.04],
    },
    horns: {
      enabled: true,
      position: [0.21, 0.35, -0.01],
      rotation: [8, 0, -18],
      scale: [0.042, 0.14, 0.042],
      taper: 0.35,
      bend: 0.50,
      color: '#E6F5EA',
      roughness: 0.20,
      alignToNormal: false,
      hornStyle: 'royalCrescent',
    },
  },
  't5-pearl-sun': {
    treeName: 'Jersey Maharani Mutiara Surya',
    baseColor: '#FFFBF2',
    headColor: '#FFF9EB',
    faceShadeColor: '#E5B047',
    roughness: 0.56,
    snoutColor: '#FFFDF7',
    muzzleTipColor: '#8C5B2E',
    hoofColor: '#B88628',
    tailColor: '#F2C14E',
    crestColor: '#FCE39C',
    crestScale: [0.25, 0.21, 0.24],
    bodyScale: [0.42, 0.385, 0.72],
    neckScale: [0.26, 0.17, 0.26],
    eyeScale: [0.082, 0.02, 0.082],
    bell: {
      color: '#FFD866',
      roughness: 0.14,
      scale: [0.078, 0.078, 0.078],
    },
    spots: [
      {
        id: 'spot-sun-mantle',
        name: 'Jubah Surya Emas',
        position: [0, 0.28, 0.02],
        scale: [0.54, 0.34, 0.62],
        color: '#E0A32E',
        softness: 0.07,
        mirrorX: false,
      },
      ...makeJerseyBaseSpots('#E8B23F', '#C98F26'),
    ],
    stripes: {
      color: '#FFF0B8',
      frequency: 7.0,
      contrast: 0.46,
      angle: 14,
    },
    ears: {
      position: [0.39, 0.195, -0.02],
      rotation: [8, 0, 14],
      scale: [0.12, 0.19, 0.12],
      bend: 0.18,
      color: '#E5B047',
      alignToNormal: true,
      anchorNormal: [0.89, 0.45, -0.04],
    },
    horns: {
      enabled: true,
      position: [0.21, 0.34, -0.01],
      rotation: [6, 0, -14],
      scale: [0.044, 0.20, 0.044],
      taper: 0.42,
      bend: 0.48,
      color: '#FFE699',
      roughness: 0.15,
      alignToNormal: false,
      hornStyle: 'lyreCrown',
    },
  },
  't5-pearl-fawn': {
    treeName: 'Jersey Maharani Rusa Salju',
    baseColor: '#F2F4FC',
    headColor: '#F6F7FD',
    faceShadeColor: '#8CA6DE',
    roughness: 0.56,
    snoutColor: '#FFFFFF',
    muzzleTipColor: '#4E6591',
    smileColor: '#6982B3',
    hoofColor: '#5E7599',
    tailColor: '#A9BCE8',
    crestColor: '#DCE6FC',
    crestScale: [0.25, 0.21, 0.24],
    bodyScale: [0.42, 0.385, 0.72],
    neckScale: [0.26, 0.17, 0.26],
    eyeScale: [0.082, 0.02, 0.082],
    bell: {
      color: '#CCE6FF',
      roughness: 0.12,
      scale: [0.078, 0.078, 0.078],
    },
    spots: [
      {
        id: 'spot-fawn-mantle',
        name: 'Jubah Rusa Salju',
        position: [0, 0.28, 0.0],
        scale: [0.54, 0.34, 0.62],
        color: '#869FD6',
        softness: 0.07,
        mirrorX: false,
      },
      ...makeJerseyBaseSpots('#9AB1E3', '#6E85BA'),
    ],
    stripes: {
      color: '#DCEBFF',
      frequency: 6.5,
      contrast: 0.42,
      angle: 16,
    },
    ears: {
      position: [0.39, 0.195, -0.02],
      rotation: [8, 0, 14],
      scale: [0.12, 0.19, 0.12],
      bend: 0.18,
      color: '#9AB1E3',
      alignToNormal: true,
      anchorNormal: [0.89, 0.45, -0.04],
    },
    horns: {
      enabled: true,
      position: [0.21, 0.34, -0.01],
      rotation: [4, 0, -16],
      scale: [0.040, 0.21, 0.040],
      taper: 0.48,
      bend: 0.45,
      color: '#D8EFFF',
      roughness: 0.12,
      alignToNormal: false,
      hornStyle: 'kuduFork',
      antlerStyle: 'crystalStag',
    },
  },
};

function applyJerseyHybrid(baseTree: AnimalNode, hybridId: string): AnimalNode {
  const spec = JERSEY_SPECS[hybridId as Exclude<JerseyHybridTierId, 'tier1'>];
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
      next.color = spec.headColor;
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
      if (spec.neckScale) next.scale = [...spec.neckScale];
    } else if (node.id === 'head') {
      next.color = spec.headColor;
      if (spec.roughness !== undefined) next.roughness = spec.roughness;
    } else if (node.id === 'face-shade' && spec.faceShadeColor) {
      next.color = spec.faceShadeColor;
    } else if (node.id === 'snout') {
      next.color = spec.snoutColor;
    } else if (node.id === 'spot-dark-muzzle' && spec.muzzleTipColor) {
      next.color = spec.muzzleTipColor;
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
    } else if (node.id === 'horns' && spec.horns) {
      next.enabled = spec.horns.enabled;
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
      const patternSpots = makePatternFolderNode(spec.spots).children;
      children = spec.stripes
        ? [...patternSpots, makeStripesNode(spec.stripes)]
        : patternSpots;
    }

    if (node.id === 'neck') {
      const clean = children.filter((c) => c.id !== 'neck-bell');
      children = spec.bell ? [makeBellNode(spec.bell), ...clean] : clean;
    }

    return {
      ...next,
      children,
    };
  };

  return transformNode(baseTree);
}

interface WagyuHybridSpec {
  treeName: string;
  baseColor: string;
  headColor?: string;
  roughness?: number;
  snoutColor: string;
  smileColor?: string;
  hoofColor: string;
  tailColor: string;
  crestColor: string;
  crestScale?: Vec3;
  bodyScale?: Vec3;
  neckScale?: Vec3;
  dewlapColor?: string;
  dewlapScale?: Vec3;
  eyeScale?: Vec3;
  ribbonColor?: string;
  bell?: {
    color: string;
    roughness?: number;
    scale?: Vec3;
  };
  hump?: {
    position: Vec3;
    rotation: Vec3;
    scale: Vec3;
    color?: string;
  };
  spots?: SpotSpec[];
  stripes?: {
    color: string;
    frequency: number;
    contrast: number;
    angle: number;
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
  horns?: {
    enabled: boolean;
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

const WAGYU_SPECS: Record<Exclude<WagyuHybridTierId, 'tier1'>, WagyuHybridSpec> = {
  't2-akaushi': {
    treeName: 'Wagyu Akaushi Merah',
    baseColor: '#8C291C',
    roughness: 0.66,
    snoutColor: '#C98A78',
    smileColor: '#692218',
    hoofColor: '#2B1815',
    tailColor: '#631B12',
    crestColor: '#A33828',
    dewlapColor: '#8C291C',
    spots: [
      {
        id: 'spot-akaushi-mantle',
        name: 'Kilau Punggung Akaushi',
        position: [0, 0.30, 0.0],
        scale: [0.46, 0.28, 0.56],
        color: '#6E1E14',
        softness: 0.14,
      },
      {
        id: 'spot-akaushi-chest',
        name: 'Tameng Dada Tembaga',
        position: [0, -0.14, 0.52],
        scale: [0.34, 0.28, 0.26],
        color: '#A8422C',
        softness: 0.12,
      },
    ],
    ears: { color: '#7A2217' },
    horns: {
      enabled: true,
      position: [0.22, 0.37, -0.02],
      rotation: [20, 0, 10],
      scale: [0.048, 0.125, 0.048],
      taper: 0,
      bend: 0.48,
      color: '#DFD2BD',
      roughness: 0.36,
      alignToNormal: true,
      anchorNormal: [0.52, 0.85, -0.04],
    },
  },
  't2-shimofuri': {
    treeName: 'Wagyu Marmer A5 Salju',
    baseColor: '#1E2027',
    roughness: 0.64,
    snoutColor: '#6E6B75',
    smileColor: '#3A3842',
    hoofColor: '#16171D',
    tailColor: '#E8ECF2',
    crestColor: '#313542',
    dewlapColor: '#1E2027',
    spots: [
      {
        id: 'spot-shimofuri-shoulder',
        name: 'Marmer Salju Bahu',
        position: [0.34, 0.14, 0.22],
        scale: [0.28, 0.24, 0.30],
        color: '#EBEEF5',
        softness: 0.11,
        mirrorX: true,
      },
      {
        id: 'spot-shimofuri-hip',
        name: 'Marmer Salju Pinggul',
        position: [-0.34, 0.08, -0.34],
        scale: [0.28, 0.24, 0.30],
        color: '#E5E9F2',
        softness: 0.11,
      },
    ],
    stripes: {
      color: '#DFE5F0',
      frequency: 9.5,
      contrast: 0.52,
      angle: 28,
    },
    ears: { color: '#262933' },
    horns: {
      enabled: true,
      position: [0.22, 0.37, -0.02],
      rotation: [18, 0, 12],
      scale: [0.046, 0.115, 0.046],
      taper: 0,
      bend: 0.44,
      color: '#EAECEF',
      roughness: 0.32,
      alignToNormal: true,
      anchorNormal: [0.52, 0.85, -0.04],
    },
  },
  't2-sabuk': {
    treeName: 'Wagyu Sabuk Yokozuna',
    baseColor: '#181920',
    roughness: 0.66,
    snoutColor: '#544E54',
    hoofColor: '#13141A',
    tailColor: '#F5F2EA',
    crestColor: '#292B36',
    dewlapColor: '#181920',
    ribbonColor: '#D63838',
    spots: [
      {
        id: 'spot-belt',
        name: 'Sabuk Yokozuna Putih (360°)',
        position: [0, 0, 0.02],
        scale: [0.64, 0.58, 0.27],
        color: '#F6F3EB',
        softness: 0.035,
      },
    ],
    ears: { color: '#1C1D25' },
  },
  't2-emas': {
    treeName: 'Wagyu Karamel Kobe',
    baseColor: '#8C4E26',
    headColor: '#96562C',
    roughness: 0.66,
    snoutColor: '#E8C5A5',
    smileColor: '#8C4E3A',
    hoofColor: '#3B2314',
    tailColor: '#5E3216',
    crestColor: '#AD6938',
    dewlapColor: '#8C4E26',
    spots: [
      {
        id: 'spot-kobe-gold-back',
        name: 'Marmer Madu Punggung',
        position: [0, 0.30, 0.02],
        scale: [0.46, 0.28, 0.56],
        color: '#BA753C',
        softness: 0.12,
      },
    ],
    stripes: {
      color: '#E5B26B',
      frequency: 8.8,
      contrast: 0.46,
      angle: 24,
    },
    ears: { color: '#7D4420' },
  },
  't3-banteng-kobe': {
    treeName: 'Wagyu Banteng Kobe',
    baseColor: '#3B1718',
    roughness: 0.62,
    snoutColor: '#8C5B52',
    smileColor: '#592420',
    hoofColor: '#291714',
    tailColor: '#240E0F',
    crestColor: '#692522',
    crestScale: [0.21, 0.16, 0.21],
    bodyScale: [0.50, 0.43, 0.70],
    neckScale: [0.30, 0.17, 0.30],
    dewlapColor: '#4D1E1E',
    dewlapScale: [0.20, 0.21, 0.17],
    bell: {
      color: '#EDA83B',
      roughness: 0.18,
      scale: [0.31, 0.31, 0.31],
    },
    hump: {
      position: [0, 0.39, 0.18],
      rotation: [-14, 0, 0],
      scale: [0.38, 0.26, 0.25],
      color: '#3B1718',
    },
    spots: [
      {
        id: 'spot-kobe-armor-back',
        name: 'Pelana Marmer Kobe',
        position: [0, 0.30, -0.02],
        scale: [0.52, 0.30, 0.58],
        color: '#6E251F',
        softness: 0.10,
      },
    ],
    stripes: {
      color: '#C7582C',
      frequency: 8.6,
      contrast: 0.54,
      angle: 22,
    },
    ears: { color: '#471B1C' },
    horns: {
      enabled: true,
      position: [0.22, 0.35, -0.01],
      rotation: [16, 0, -24],
      scale: [0.052, 0.175, 0.052],
      taper: 0.42,
      bend: 0.48,
      color: '#EDE0C5',
      roughness: 0.26,
      alignToNormal: false,
    },
  },
  't3-kabuto-salju': {
    treeName: 'Wagyu Kabuto Salju',
    baseColor: '#262C3D',
    headColor: '#E8ECF4',
    roughness: 0.60,
    snoutColor: '#F5E4E8',
    smileColor: '#8F4E5B',
    hoofColor: '#2D374A',
    tailColor: '#DCE4F0',
    crestColor: '#2E364D',
    crestScale: [0.21, 0.16, 0.21],
    bodyScale: [0.49, 0.425, 0.70],
    neckScale: [0.29, 0.165, 0.29],
    dewlapColor: '#DCE4F0',
    dewlapScale: [0.19, 0.195, 0.16],
    bell: {
      color: '#D6E5F5',
      roughness: 0.16,
      scale: [0.31, 0.31, 0.31],
    },
    spots: [
      {
        id: 'spot-kabuto-mantle',
        name: 'Jubah Salju Kabuto',
        position: [0, 0.28, -0.04],
        scale: [0.54, 0.32, 0.58],
        color: '#EBF0F7',
        softness: 0.08,
      },
      {
        id: 'spot-kabuto-socks',
        name: 'Kaos Kaki Baja Salju',
        position: [0.23, -0.58, 0.33],
        scale: [0.18, 0.16, 0.18],
        color: '#E8ECF4',
        softness: 0.08,
        mirrorX: true,
      },
    ],
    stripes: {
      color: '#9BB5DB',
      frequency: 9.0,
      contrast: 0.48,
      angle: 26,
    },
    ears: { color: '#2E364D' },
    horns: {
      enabled: true,
      position: [0.22, 0.35, -0.01],
      rotation: [12, 0, -22],
      scale: [0.048, 0.165, 0.048],
      taper: 0.38,
      bend: 0.45,
      color: '#EEF4FA',
      roughness: 0.22,
      alignToNormal: false,
    },
  },
  't4-shogun-kuro': {
    treeName: 'Wagyu Shogun Kuroge',
    baseColor: '#14151B',
    roughness: 0.54,
    snoutColor: '#4A464D',
    smileColor: '#C25B4A',
    hoofColor: '#26221E',
    tailColor: '#E5B54E',
    crestColor: '#242733',
    crestScale: [0.24, 0.19, 0.23],
    bodyScale: [0.51, 0.44, 0.71],
    neckScale: [0.31, 0.175, 0.31],
    dewlapColor: '#1B1D26',
    dewlapScale: [0.21, 0.225, 0.18],
    bell: {
      color: '#F5C94C',
      roughness: 0.14,
      scale: [0.33, 0.33, 0.33],
    },
    hump: {
      position: [0, 0.41, 0.17],
      rotation: [-15, 0, 0],
      scale: [0.41, 0.28, 0.26],
      color: '#14151B',
    },
    spots: [
      {
        id: 'spot-shogun-chest',
        name: 'Tameng Dada Emas Shogun',
        position: [0, -0.10, 0.50],
        scale: [0.38, 0.30, 0.28],
        color: '#8C6828',
        softness: 0.11,
      },
    ],
    stripes: {
      color: '#D9A13B',
      frequency: 9.2,
      contrast: 0.58,
      angle: 26,
    },
    ears: { color: '#1B1D26' },
    horns: {
      enabled: true,
      position: [0.22, 0.33, 0],
      rotation: [12, 0, -44],
      scale: [0.056, 0.24, 0.056],
      taper: 0.58,
      bend: 0.56,
      color: '#EFE2C0',
      roughness: 0.20,
      alignToNormal: false,
      hornStyle: 'bullForward',
    },
  },
  't4-dewi-sakura': {
    treeName: 'Wagyu Dewi Sakura',
    baseColor: '#FAF2F4',
    headColor: '#FFF7F9',
    roughness: 0.56,
    snoutColor: '#FCE6EB',
    smileColor: '#B55369',
    hoofColor: '#915262',
    tailColor: '#DF7A90',
    crestColor: '#E3889C',
    crestScale: [0.24, 0.19, 0.23],
    bodyScale: [0.49, 0.425, 0.70],
    neckScale: [0.29, 0.165, 0.29],
    dewlapColor: '#FDECF0',
    dewlapScale: [0.195, 0.20, 0.165],
    eyeScale: [0.076, 0.02, 0.076],
    bell: {
      color: '#FFD4E0',
      roughness: 0.14,
      scale: [0.32, 0.32, 0.32],
    },
    spots: [
      {
        id: 'spot-sakura-mantle',
        name: 'Jubah Marmer Sakura',
        position: [0, 0.28, -0.02],
        scale: [0.54, 0.32, 0.58],
        color: '#D66D82',
        softness: 0.09,
      },
      {
        id: 'spot-sakura-flank',
        name: 'Kelopak Sakura Pinggul',
        position: [0.34, 0.06, -0.32],
        scale: [0.28, 0.24, 0.28],
        color: '#E58FA0',
        softness: 0.08,
        mirrorX: true,
      },
    ],
    stripes: {
      color: '#F5B8C6',
      frequency: 8.8,
      contrast: 0.46,
      angle: 24,
    },
    ears: { color: '#DF8094' },
    horns: {
      enabled: true,
      position: [0.22, 0.33, 0],
      rotation: [10, 0, -40],
      scale: [0.050, 0.22, 0.050],
      taper: 0.52,
      bend: 0.48,
      color: '#FFF0F3',
      roughness: 0.18,
      alignToNormal: false,
      hornStyle: 'royalCrescent',
    },
  },
  't5-maharaja-kuro': {
    treeName: 'Wagyu Maharaja Daimyo Kuroge',
    baseColor: '#121319',
    roughness: 0.48,
    snoutColor: '#57505A',
    smileColor: '#D97B48',
    hoofColor: '#B8892E',
    tailColor: '#F5CB5C',
    crestColor: '#F2C65A',
    crestScale: [0.27, 0.22, 0.25],
    bodyScale: [0.52, 0.45, 0.72],
    neckScale: [0.32, 0.18, 0.32],
    dewlapColor: '#1E202B',
    dewlapScale: [0.22, 0.24, 0.19],
    bell: {
      color: '#FFE058',
      roughness: 0.12,
      scale: [0.35, 0.35, 0.35],
    },
    hump: {
      position: [0, 0.42, 0.17],
      rotation: [-15, 0, 0],
      scale: [0.43, 0.30, 0.27],
      color: '#121319',
    },
    spots: [
      {
        id: 'spot-daimyo-mantle',
        name: 'Jubah Zirah Obsidian Emas',
        position: [0, 0.30, -0.02],
        scale: [0.56, 0.34, 0.60],
        color: '#2A2218',
        softness: 0.09,
      },
      {
        id: 'spot-daimyo-chest',
        name: 'Tameng Dada Emas Daimyo',
        position: [0, -0.10, 0.52],
        scale: [0.40, 0.32, 0.30],
        color: '#B8862D',
        softness: 0.10,
      },
    ],
    stripes: {
      color: '#F2C14B',
      frequency: 9.8,
      contrast: 0.62,
      angle: 28,
    },
    ears: { color: '#1E202B' },
    horns: {
      enabled: true,
      position: [0.22, 0.32, 0],
      rotation: [10, 0, -48],
      scale: [0.062, 0.30, 0.062],
      taper: 0.64,
      bend: 0.60,
      color: '#F5E4AE',
      roughness: 0.16,
      alignToNormal: false,
      hornStyle: 'bullForward',
    },
  },
  't5-maharaja-fuyu': {
    treeName: 'Wagyu Maharaja Fuyu Salju',
    baseColor: '#F5F7FC',
    headColor: '#FAFCFF',
    roughness: 0.48,
    snoutColor: '#FFFFFF',
    smileColor: '#5B7BB5',
    hoofColor: '#48689E',
    tailColor: '#6E95D6',
    crestColor: '#D6E6FF',
    crestScale: [0.27, 0.22, 0.25],
    bodyScale: [0.51, 0.44, 0.72],
    neckScale: [0.31, 0.175, 0.31],
    dewlapColor: '#EDF3FC',
    dewlapScale: [0.21, 0.23, 0.18],
    eyeScale: [0.076, 0.02, 0.076],
    bell: {
      color: '#BBE2FF',
      roughness: 0.12,
      scale: [0.35, 0.35, 0.35],
    },
    spots: [
      {
        id: 'spot-fuyu-mantle',
        name: 'Jubah Marmer A5 Salju Safir',
        position: [0, 0.30, -0.02],
        scale: [0.56, 0.34, 0.60],
        color: '#5B80C4',
        softness: 0.085,
      },
      {
        id: 'spot-fuyu-flank',
        name: 'Kilau Marmer Fuyu (Mirror)',
        position: [0.34, 0.06, -0.32],
        scale: [0.28, 0.24, 0.28],
        color: '#7A9ED9',
        softness: 0.08,
        mirrorX: true,
      },
    ],
    stripes: {
      color: '#A3C6FA',
      frequency: 9.6,
      contrast: 0.50,
      angle: 26,
    },
    ears: { color: '#6E93D4' },
    horns: {
      enabled: true,
      position: [0.22, 0.32, 0],
      rotation: [8, 0, -40],
      scale: [0.056, 0.28, 0.056],
      taper: 0.56,
      bend: 0.52,
      color: '#E6F3FF',
      roughness: 0.14,
      alignToNormal: false,
      hornStyle: 'lyreCrown',
    },
  },
};

function applyWagyuHybrid(baseTree: AnimalNode, hybridId: string): AnimalNode {
  const spec = WAGYU_SPECS[hybridId as Exclude<WagyuHybridTierId, 'tier1'>];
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
      if (spec.neckScale) next.scale = [...spec.neckScale];
    } else if (node.id === 'dewlap') {
      next.color = spec.dewlapColor ?? spec.baseColor;
      if (spec.roughness !== undefined) next.roughness = spec.roughness;
      if (spec.dewlapScale) next.scale = [...spec.dewlapScale];
    } else if (node.id === 'neck-ribbon') {
      if (spec.ribbonColor && !spec.bell) {
        next.enabled = true;
        next.color = spec.ribbonColor;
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
    } else if (node.id === 'horns' && spec.horns) {
      next.enabled = spec.horns.enabled;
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

    if (node.id === 'neck') {
      const clean = children.filter((c) => c.id !== 'neck-bell');
      children = spec.bell ? [makeBellNode(spec.bell), ...clean] : clean;
    }

    if (node.id === 'body') {
      const clean = children.filter(
        (c) => c.id !== 'patterns-folder' && c.id !== 'zebu-hump'
      );
      const extras: AnimalNode[] = [];
      if ((spec.spots && spec.spots.length > 0) || spec.stripes) {
        const folder = makePatternFolderNode(spec.spots ?? []);
        if (spec.stripes) {
          folder.children = [...folder.children, makeStripesNode(spec.stripes)];
        }
        extras.push(folder);
      }
      if (spec.hump) {
        extras.push(makeHumpNode(spec.hump, spec.baseColor));
      }
      children = [...extras, ...clean];
    }

    return {
      ...next,
      children,
    };
  };

  return transformNode(baseTree);
}

interface LimousinHybridSpec {
  treeName: string;
  baseColor: string;
  headColor?: string;
  roughness?: number;
  wheatColor: string;
  chestColor?: string;
  sockColor?: string;
  eyeRingColor: string;
  snoutColor: string;
  smileColor?: string;
  hoofColor: string;
  tailColor: string;
  crestColor: string;
  crestScale?: Vec3;
  bodyLength: number;
  bodyWidth?: number;
  bodyHeight?: number;
  neckScale?: Vec3;
  dewlapColor?: string;
  eyeScale?: Vec3;
  bell?: {
    color: string;
    roughness?: number;
    scale?: Vec3;
  };
  hump?: {
    position: Vec3;
    rotation: Vec3;
    scale: Vec3;
    color?: string;
  };
  extraSpots?: SpotSpec[];
  stripes?: {
    color: string;
    frequency: number;
    contrast: number;
    angle: number;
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
  horns?: {
    enabled: boolean;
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

const LIMOUSIN_SPECS: Record<Exclude<LimousinHybridTierId, 'tier1'>, LimousinHybridSpec> = {
  't2-bara': {
    treeName: 'Limousin Hitam Bara',
    baseColor: '#261918',
    roughness: 0.70,
    wheatColor: '#B55B2E',
    chestColor: '#C46834',
    sockColor: '#8C4020',
    eyeRingColor: '#C96D33',
    snoutColor: '#8A5B4E',
    smileColor: '#592319',
    hoofColor: '#1E1615',
    tailColor: '#1B1312',
    crestColor: '#B55526',
    dewlapColor: '#B55B2E',
    bodyLength: 0.88,
    ears: { color: '#261918' },
  },
  't2-sabuk': {
    treeName: 'Limousin Sabuk Gandum',
    baseColor: '#B85A28',
    roughness: 0.76,
    wheatColor: '#FAF2E4',
    chestColor: '#E8B87D',
    sockColor: '#FAF2E4',
    eyeRingColor: '#F5DEC0',
    snoutColor: '#F2C9B2',
    hoofColor: '#4A3122',
    tailColor: '#FAF2E4',
    crestColor: '#DF9550',
    dewlapColor: '#F5DEC0',
    bodyLength: 0.88,
    extraSpots: [
      {
        id: 'spot-belt',
        name: 'Sabuk Panjang Gandum (360°)',
        position: [0, 0, 0.0],
        scale: [0.64, 0.56, 0.34],
        color: '#FAF2E4',
        softness: 0.04,
      },
    ],
    ears: { color: '#A34A1E' },
  },
  't2-surya': {
    treeName: 'Limousin Karamel Surya',
    baseColor: '#DE8B35',
    roughness: 0.74,
    wheatColor: '#FCE6C0',
    chestColor: '#F7D296',
    sockColor: '#FAE2B8',
    eyeRingColor: '#FFF0D2',
    snoutColor: '#FCE0CB',
    smileColor: '#A85C3A',
    hoofColor: '#7A5130',
    tailColor: '#FCE6C0',
    crestColor: '#F2B254',
    dewlapColor: '#F7D296',
    bodyLength: 0.88,
    ears: { color: '#CC7826' },
  },
  't2-salju': {
    treeName: 'Limousin Wajah Salju',
    baseColor: '#B54826',
    headColor: '#FAF4EA',
    roughness: 0.76,
    wheatColor: '#FAF4EA',
    chestColor: '#FAF4EA',
    sockColor: '#FAF4EA',
    eyeRingColor: '#E8B27A',
    snoutColor: '#F7C9BE',
    hoofColor: '#5C3A28',
    tailColor: '#FAF4EA',
    crestColor: '#F2D2A8',
    dewlapColor: '#FAF4EA',
    bodyLength: 0.88,
    ears: { color: '#A33C1D' },
  },
  't3-banteng': {
    treeName: 'Limousin Banteng Perunggu',
    baseColor: '#5C2318',
    roughness: 0.68,
    wheatColor: '#D68945',
    chestColor: '#DE924B',
    sockColor: '#C47737',
    eyeRingColor: '#E5A45C',
    snoutColor: '#A6725B',
    smileColor: '#692A1E',
    hoofColor: '#362116',
    tailColor: '#421810',
    crestColor: '#C96E30',
    crestScale: [0.22, 0.17, 0.22],
    dewlapColor: '#D68945',
    bodyLength: 0.94,
    bodyWidth: 0.47,
    neckScale: [0.285, 0.165, 0.285],
    bell: {
      color: '#D89A3E',
      roughness: 0.20,
      scale: [0.30, 0.30, 0.30],
    },
    hump: {
      position: [0, 0.40, 0.24],
      rotation: [-14, 0, 0],
      scale: [0.36, 0.24, 0.25],
      color: '#5C2318',
    },
    stripes: {
      color: '#D68032',
      frequency: 7.4,
      contrast: 0.56,
      angle: 18,
    },
    ears: { color: '#4A1B12' },
    horns: {
      enabled: true,
      position: [0.22, 0.35, -0.01],
      rotation: [16, 0, -24],
      scale: [0.050, 0.175, 0.050],
      taper: 0.40,
      bend: 0.48,
      color: '#EFE1C6',
      roughness: 0.28,
      alignToNormal: false,
    },
  },
  't3-singa': {
    treeName: 'Limousin Singa Gandum',
    baseColor: '#D9822B',
    roughness: 0.70,
    wheatColor: '#FFF2D6',
    chestColor: '#FFE8B8',
    sockColor: '#FFF0CE',
    eyeRingColor: '#FFF5DE',
    snoutColor: '#FFEAD8',
    smileColor: '#A85838',
    hoofColor: '#7A542B',
    tailColor: '#FFE8B8',
    crestColor: '#F5C469',
    crestScale: [0.23, 0.18, 0.23],
    dewlapColor: '#FFE8B8',
    bodyLength: 0.94,
    bodyWidth: 0.465,
    neckScale: [0.28, 0.16, 0.28],
    bell: {
      color: '#F2C14B',
      roughness: 0.18,
      scale: [0.30, 0.30, 0.30],
    },
    extraSpots: [
      {
        id: 'spot-lion-saddle',
        name: 'Pelana Singa Gandum',
        position: [0, 0.28, 0.02],
        scale: [0.46, 0.30, 0.68],
        color: '#BA651E',
        softness: 0.12,
      },
    ],
    ears: { color: '#C26E20' },
    horns: {
      enabled: true,
      position: [0.22, 0.35, -0.01],
      rotation: [14, 0, -20],
      scale: [0.048, 0.165, 0.048],
      taper: 0.36,
      bend: 0.44,
      color: '#FFF2D6',
      roughness: 0.26,
      alignToNormal: false,
    },
  },
  't4-shogun-bara': {
    treeName: 'Limousin Shogun Bara',
    baseColor: '#17161D',
    roughness: 0.60,
    wheatColor: '#D97C38',
    chestColor: '#E59442',
    sockColor: '#C45E26',
    eyeRingColor: '#E89B4A',
    snoutColor: '#694942',
    smileColor: '#C2503B',
    hoofColor: '#966524',
    tailColor: '#E5A83C',
    crestColor: '#E58035',
    crestScale: [0.24, 0.19, 0.24],
    dewlapColor: '#D97C38',
    bodyLength: 1.00,
    bodyWidth: 0.475,
    neckScale: [0.29, 0.165, 0.29],
    bell: {
      color: '#F5C445',
      roughness: 0.16,
      scale: [0.32, 0.32, 0.32],
    },
    hump: {
      position: [0, 0.41, 0.25],
      rotation: [-15, 0, 0],
      scale: [0.38, 0.25, 0.26],
      color: '#17161D',
    },
    extraSpots: [
      {
        id: 'spot-shogun-bara-saddle',
        name: 'Jubah Panjang Bara Shogun',
        position: [0, 0.28, -0.02],
        scale: [0.48, 0.30, 0.74],
        color: '#9C2B1B',
        softness: 0.10,
      },
    ],
    stripes: {
      color: '#E09234',
      frequency: 7.2,
      contrast: 0.58,
      angle: 16,
    },
    ears: { color: '#7D2418' },
    horns: {
      enabled: true,
      position: [0.22, 0.33, 0],
      rotation: [12, 0, -44],
      scale: [0.054, 0.25, 0.054],
      taper: 0.56,
      bend: 0.56,
      color: '#F2E2BF',
      roughness: 0.22,
      alignToNormal: false,
      hornStyle: 'bullForward',
    },
  },
  't4-ksatria-mawar': {
    treeName: 'Limousin Kesatria Mawar',
    baseColor: '#FBF3EE',
    headColor: '#FFF9F5',
    roughness: 0.62,
    wheatColor: '#F5D8C8',
    chestColor: '#F2CFC2',
    sockColor: '#D67C74',
    eyeRingColor: '#E0867E',
    snoutColor: '#FADEE0',
    smileColor: '#B8545C',
    hoofColor: '#915258',
    tailColor: '#D67870',
    crestColor: '#E59C8C',
    crestScale: [0.24, 0.19, 0.24],
    dewlapColor: '#F7DFD4',
    eyeScale: [0.075, 0.02, 0.075],
    bodyLength: 1.00,
    bodyWidth: 0.46,
    neckScale: [0.28, 0.16, 0.28],
    bell: {
      color: '#FFD8CC',
      roughness: 0.16,
      scale: [0.32, 0.32, 0.32],
    },
    extraSpots: [
      {
        id: 'spot-mawar-saddle',
        name: 'Jubah Tembaga Mawar Panjang',
        position: [0, 0.28, -0.02],
        scale: [0.48, 0.30, 0.72],
        color: '#C9625C',
        softness: 0.09,
      },
      {
        id: 'spot-mawar-hip',
        name: 'Totol Pinggul Tembaga (Mirror)',
        position: [0.34, 0.06, -0.44],
        scale: [0.26, 0.24, 0.30],
        color: '#D67A70',
        softness: 0.08,
        mirrorX: true,
      },
    ],
    ears: { color: '#D67870' },
    horns: {
      enabled: true,
      position: [0.22, 0.33, 0],
      rotation: [10, 0, -40],
      scale: [0.050, 0.22, 0.050],
      taper: 0.52,
      bend: 0.48,
      color: '#FFF0EC',
      roughness: 0.18,
      alignToNormal: false,
      hornStyle: 'royalCrescent',
    },
  },
  't5-maharaja-surya': {
    treeName: 'Limousin Maharaja Surya Emas',
    baseColor: '#7D1B18',
    roughness: 0.52,
    wheatColor: '#F7CF63',
    chestColor: '#FFE07D',
    sockColor: '#F2C14B',
    eyeRingColor: '#F7CF63',
    snoutColor: '#F5D6A8',
    smileColor: '#9C3B2B',
    hoofColor: '#C49027',
    tailColor: '#FFE07D',
    crestColor: '#F7CF63',
    crestScale: [0.26, 0.21, 0.25],
    dewlapColor: '#F7CF63',
    bodyLength: 1.06,
    bodyWidth: 0.48,
    bodyHeight: 0.42,
    neckScale: [0.30, 0.17, 0.30],
    bell: {
      color: '#FFE058',
      roughness: 0.12,
      scale: [0.34, 0.34, 0.34],
    },
    hump: {
      position: [0, 0.42, 0.26],
      rotation: [-15, 0, 0],
      scale: [0.40, 0.26, 0.27],
      color: '#7D1B18',
    },
    extraSpots: [
      {
        id: 'spot-surya-mantle',
        name: 'Jubah Delima Surya Panjang',
        position: [0, 0.28, -0.02],
        scale: [0.50, 0.32, 0.78],
        color: '#A6281E',
        softness: 0.09,
      },
    ],
    stripes: {
      color: '#F5C445',
      frequency: 7.4,
      contrast: 0.56,
      angle: 16,
    },
    ears: { color: '#9E261C' },
    horns: {
      enabled: true,
      position: [0.22, 0.32, 0],
      rotation: [10, 0, -48],
      scale: [0.058, 0.29, 0.058],
      taper: 0.62,
      bend: 0.58,
      color: '#F5E4AE',
      roughness: 0.16,
      alignToNormal: false,
      hornStyle: 'bullForward',
    },
  },
  't5-maharaja-perak': {
    treeName: 'Limousin Maharaja Singa Perak',
    baseColor: '#F6F8FC',
    headColor: '#FFFFFF',
    roughness: 0.50,
    wheatColor: '#DCE8FA',
    chestColor: '#CFE0FC',
    sockColor: '#7A9AD6',
    eyeRingColor: '#7DA2E0',
    snoutColor: '#FFFFFF',
    smileColor: '#5B7BB5',
    hoofColor: '#4E6FA8',
    tailColor: '#8CAEE8',
    crestColor: '#D6E6FF',
    crestScale: [0.26, 0.21, 0.25],
    dewlapColor: '#DCE8FA',
    eyeScale: [0.075, 0.02, 0.075],
    bodyLength: 1.06,
    bodyWidth: 0.47,
    bodyHeight: 0.42,
    neckScale: [0.295, 0.168, 0.295],
    bell: {
      color: '#C7E6FF',
      roughness: 0.12,
      scale: [0.34, 0.34, 0.34],
    },
    extraSpots: [
      {
        id: 'spot-perak-mantle',
        name: 'Jubah Singa Perak Panjang',
        position: [0, 0.28, -0.02],
        scale: [0.50, 0.32, 0.78],
        color: '#6E91D1',
        softness: 0.085,
      },
      {
        id: 'spot-perak-hip',
        name: 'Totol Safir Pinggul (Mirror)',
        position: [0.34, 0.06, -0.46],
        scale: [0.28, 0.24, 0.30],
        color: '#88A9E0',
        softness: 0.08,
        mirrorX: true,
      },
    ],
    stripes: {
      color: '#B3CEF7',
      frequency: 7.2,
      contrast: 0.46,
      angle: 16,
    },
    ears: { color: '#7D9ED9' },
    horns: {
      enabled: true,
      position: [0.22, 0.32, 0],
      rotation: [8, 0, -34],
      scale: [0.052, 0.27, 0.052],
      taper: 0.56,
      bend: 0.50,
      color: '#EAF4FF',
      roughness: 0.14,
      alignToNormal: false,
      hornStyle: 'helixTwist',
    },
  },
};

function applyLimousinHybrid(baseTree: AnimalNode, hybridId: string): AnimalNode {
  const spec = LIMOUSIN_SPECS[hybridId as Exclude<LimousinHybridTierId, 'tier1'>];
  if (!spec) return baseTree;

  const zRatio = spec.bodyLength / 0.82;
  const chestColor = spec.chestColor ?? spec.wheatColor;
  const sockColor = spec.sockColor ?? spec.wheatColor;

  const transformNode = (node: AnimalNode): AnimalNode => {
    let next: AnimalNode = { ...node };

    if (node.id === 'root') {
      next.name = spec.treeName;
      next.color = spec.baseColor;
      if (spec.roughness !== undefined) next.roughness = spec.roughness;
    } else if (node.id === 'body') {
      next.color = spec.baseColor;
      if (spec.roughness !== undefined) next.roughness = spec.roughness;
      next.position = [
        node.position[0],
        node.position[1],
        -0.13 - (spec.bodyLength - 0.82) * 0.28,
      ];
      next.scale = [
        spec.bodyWidth ?? node.scale[0],
        spec.bodyHeight ?? node.scale[1],
        spec.bodyLength,
      ];
    } else if (node.id === 'patterns-folder') {
      next.color = spec.wheatColor;
    } else if (node.id === 'spot-belly') {
      next.color = spec.wheatColor;
      next.scale = [node.scale[0], node.scale[1], node.scale[2] * zRatio];
    } else if (node.id === 'spot-chest') {
      next.color = chestColor;
      next.position = [node.position[0], node.position[1], node.position[2] * zRatio];
    } else if (node.id === 'spot-leg-front' || node.id === 'spot-leg-back') {
      next.color = sockColor;
      next.position = [node.position[0], node.position[1], node.position[2] * zRatio];
    } else if (node.id === 'legs-folder') {
      next.color = spec.baseColor;
      if (spec.roughness !== undefined) next.roughness = spec.roughness;
    } else if (node.id === 'legs-front' || node.id === 'legs-back') {
      next.color = spec.baseColor;
      if (spec.roughness !== undefined) next.roughness = spec.roughness;
      next.position = [node.position[0], node.position[1], node.position[2] * zRatio];
    } else if (node.id === 'hoof-front' || node.id === 'hoof-back') {
      next.color = spec.hoofColor;
    } else if (node.id === 'tail') {
      next.color = spec.tailColor;
      next.position = [node.position[0], node.position[1], node.position[2] * zRatio];
    } else if (node.id === 'neck') {
      next.color = spec.baseColor;
      if (spec.roughness !== undefined) next.roughness = spec.roughness;
      next.position = [node.position[0], node.position[1], node.position[2] * zRatio];
      if (node.collapsedChildOffset) {
        next.collapsedChildOffset = [
          node.collapsedChildOffset[0],
          node.collapsedChildOffset[1],
          node.collapsedChildOffset[2] * zRatio,
        ];
      }
      if (spec.neckScale) next.scale = [...spec.neckScale];
    } else if (node.id === 'dewlap') {
      next.color = spec.dewlapColor ?? chestColor;
      if (spec.roughness !== undefined) next.roughness = spec.roughness;
    } else if (node.id === 'head') {
      next.color = spec.headColor ?? spec.baseColor;
      if (spec.roughness !== undefined) next.roughness = spec.roughness;
    } else if (node.id === 'spot-eye-ring') {
      next.color = spec.eyeRingColor;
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
    } else if (node.id === 'horns' && spec.horns) {
      next.enabled = spec.horns.enabled;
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

    if (node.id === 'patterns-folder') {
      const baseChildren = children.filter((c) => c.id !== 'stripes-main');
      const extraChildren = spec.extraSpots
        ? makePatternFolderNode(spec.extraSpots).children
        : [];
      children = [...extraChildren, ...baseChildren];
      if (spec.stripes) {
        children.push(makeStripesNode(spec.stripes));
      }
    }

    if (node.id === 'neck') {
      const clean = children.filter((c) => c.id !== 'neck-bell');
      children = spec.bell ? [makeBellNode(spec.bell), ...clean] : clean;
    }

    if (node.id === 'body') {
      const clean = children.filter((c) => c.id !== 'zebu-hump');
      if (spec.hump) {
        const idx = clean.findIndex((c) => c.id === 'patterns-folder');
        const humpNode = makeHumpNode(spec.hump, spec.baseColor);
        if (idx >= 0) {
          clean.splice(idx + 1, 0, humpNode);
        } else {
          clean.unshift(humpNode);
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

interface CowPartVariantRule {
  eyeColor?: string;
  hoofStyle?: HoofStyle;
  crestStyle?: HairCrestStyle;
}

const COW_VARIANT_RULES: Record<string, Record<string, CowPartVariantRule>> = {
  'sapi-yak': {
    tier1: { eyeColor: '#3B2314', hoofStyle: 'flaredDraft' },
    't2-longhorn': { eyeColor: '#7A3E18', hoofStyle: 'chiselPoint' },
    't2-belted': { eyeColor: '#252732', hoofStyle: 'roundedChubby' },
    't2-highland': { eyeColor: '#B55D1E', hoofStyle: 'flaredDraft' },
    't2-brahman': { eyeColor: '#54463F', hoofStyle: 'clovenClassic' },
    't3-panglima': { eyeColor: '#C46F1D', hoofStyle: 'ridgeArmored' },
    't3-frost': { eyeColor: '#4A8BC7', hoofStyle: 'clovenClassic' },
    't4-shogun': { eyeColor: '#B8332A', hoofStyle: 'ridgeArmored' },
    't4-glacier': { eyeColor: '#38A3D9', hoofStyle: 'chiselPoint' },
    't5-maharaja': { eyeColor: '#E5A823', hoofStyle: 'royalTipped' },
    't5-maharaja-glacier': { eyeColor: '#66D4F5', hoofStyle: 'royalTipped' },
  },
  'sapi-coklat-holstein': {
    tier1: { eyeColor: '#362218', hoofStyle: 'clovenClassic', crestStyle: 'holsteinBase' },
    't2-panda': { eyeColor: '#1E2430', hoofStyle: 'clovenClassic', crestStyle: 'holsteinBase' },
    't2-honey': { eyeColor: '#B87224', hoofStyle: 'roundedChubby', crestStyle: 'holsteinBase' },
    't2-sabit': { eyeColor: '#8C351D', hoofStyle: 'chiselPoint', crestStyle: 'holsteinBase' },
    't2-brahman': { eyeColor: '#5E728A', hoofStyle: 'clovenClassic', crestStyle: 'holsteinBase' },
    't3-marmer': { eyeColor: '#4E5869', hoofStyle: 'flaredDraft', crestStyle: 'holsteinBase' },
    't3-berry': { eyeColor: '#C24662', hoofStyle: 'roundedChubby', crestStyle: 'holsteinBase' },
    't4-shogun-panda': { eyeColor: '#C9382E', hoofStyle: 'ridgeArmored', crestStyle: 'holsteinMid' },
    't4-golden': { eyeColor: '#D99E26', hoofStyle: 'royalTipped', crestStyle: 'holsteinMid' },
    't5-maharaja-obsidian': { eyeColor: '#E8B229', hoofStyle: 'ridgeArmored', crestStyle: 'holsteinFull' },
    't5-maharaja-crystal': { eyeColor: '#3B9EE8', hoofStyle: 'royalTipped', crestStyle: 'holsteinFull' },
  },
  'sapi-texas-longhorn': {
    tier1: { eyeColor: '#5C3317', hoofStyle: 'chiselPoint', crestStyle: 'longhornBase' },
    't2-copper': { eyeColor: '#A8421B', hoofStyle: 'chiselPoint', crestStyle: 'longhornBase' },
    't2-panda-belt': { eyeColor: '#252936', hoofStyle: 'clovenClassic', crestStyle: 'longhornBase' },
    't2-gold-cowboy': { eyeColor: '#C48024', hoofStyle: 'flaredDraft', crestStyle: 'longhornBase' },
    't2-brahman': { eyeColor: '#665E58', hoofStyle: 'clovenClassic', crestStyle: 'longhornBase' },
    't3-brindle': { eyeColor: '#C44D18', hoofStyle: 'ridgeArmored', crestStyle: 'longhornBase' },
    't3-prairie': { eyeColor: '#4B785A', hoofStyle: 'chiselPoint', crestStyle: 'longhornBase' },
    't4-iron-bull': { eyeColor: '#D43E24', hoofStyle: 'ridgeArmored', crestStyle: 'longhornMid' },
    't4-sunset': { eyeColor: '#E07A2B', hoofStyle: 'royalTipped', crestStyle: 'longhornMid' },
    't5-iron-stag': { eyeColor: '#E5A324', hoofStyle: 'splitStag', crestStyle: 'longhornFull' },
    't5-crystal-stag': { eyeColor: '#4DB8F0', hoofStyle: 'splitStag', crestStyle: 'longhornFull' },
  },
  'sapi-highland-berbulu': {
    tier1: { eyeColor: '#543118', hoofStyle: 'roundedChubby' },
    't2-oreo': { eyeColor: '#242733', hoofStyle: 'clovenClassic' },
    't2-longhorn': { eyeColor: '#8A3E1D', hoofStyle: 'chiselPoint' },
    't2-honey': { eyeColor: '#C78226', hoofStyle: 'roundedChubby' },
    't2-silver': { eyeColor: '#5B7694', hoofStyle: 'clovenClassic' },
    't3-ember': { eyeColor: '#B8341E', hoofStyle: 'flaredDraft' },
    't3-caramel': { eyeColor: '#9E5B24', hoofStyle: 'roundedChubby' },
    't4-shogun-chestnut': { eyeColor: '#D45728', hoofStyle: 'ridgeArmored' },
    't4-cotton-princess': { eyeColor: '#C96885', hoofStyle: 'royalTipped' },
    't5-golden-lion': { eyeColor: '#EBAA21', hoofStyle: 'flaredDraft' },
    't5-sakura-cloud': { eyeColor: '#D9668A', hoofStyle: 'royalTipped' },
  },
  'sapi-brahman-chubby': {
    tier1: { eyeColor: '#231C1A', hoofStyle: 'clovenClassic' },
    't2-caramel': { eyeColor: '#8C5226', hoofStyle: 'roundedChubby' },
    't2-belt': { eyeColor: '#2E323D', hoofStyle: 'clovenClassic' },
    't2-copper': { eyeColor: '#A83F1D', hoofStyle: 'chiselPoint' },
    't2-silver': { eyeColor: '#4B6B8F', hoofStyle: 'clovenClassic' },
    't3-tiger': { eyeColor: '#C4681E', hoofStyle: 'ridgeArmored' },
    't3-snow': { eyeColor: '#4C8AC4', hoofStyle: 'chiselPoint' },
    't4-shogun-bronze': { eyeColor: '#D4982C', hoofStyle: 'ridgeArmored' },
    't4-lotus': { eyeColor: '#B85A94', hoofStyle: 'royalTipped' },
    't5-indigo-lyre': { eyeColor: '#355CD6', hoofStyle: 'royalTipped' },
    't5-jade-kudu': { eyeColor: '#2E9E72', hoofStyle: 'splitStag' },
  },
  'sapi-belted-galloway': {
    tier1: { eyeColor: '#1E1D24', hoofStyle: 'roundedChubby', crestStyle: 'gallowayBase' },
    't2-bara': { eyeColor: '#9E3C1E', hoofStyle: 'clovenClassic', crestStyle: 'gallowayBase' },
    't2-arang': { eyeColor: '#3A404D', hoofStyle: 'flaredDraft', crestStyle: 'gallowayBase' },
    't2-karamel': { eyeColor: '#B56F26', hoofStyle: 'roundedChubby', crestStyle: 'gallowayBase' },
    't2-salju': { eyeColor: '#487AA8', hoofStyle: 'clovenClassic', crestStyle: 'gallowayBase' },
    't3-panglima': { eyeColor: '#C48832', hoofStyle: 'ridgeArmored', crestStyle: 'gallowayBase' },
    't3-susu': { eyeColor: '#6E4C3C', hoofStyle: 'roundedChubby', crestStyle: 'gallowayBase' },
    't4-shogun-sabuk': { eyeColor: '#D4982A', hoofStyle: 'ridgeArmored', crestStyle: 'gallowayMid' },
    't4-dewi-safir': { eyeColor: '#2E72C4', hoofStyle: 'royalTipped', crestStyle: 'gallowayMid' },
    't5-sabuk-gerhana': { eyeColor: '#E5A825', hoofStyle: 'splitStag', crestStyle: 'gallowayFull' },
    't5-sabuk-kecubung': { eyeColor: '#8B4BC9', hoofStyle: 'splitStag', crestStyle: 'gallowayFull' },
  },
  'sapi-hereford': {
    tier1: { eyeColor: '#4A2B18', hoofStyle: 'flaredDraft', crestStyle: 'herefordBase' },
    't2-bara': { eyeColor: '#9C321A', hoofStyle: 'clovenClassic', crestStyle: 'herefordBase' },
    't2-wagyu': { eyeColor: '#24262E', hoofStyle: 'ridgeArmored', crestStyle: 'herefordBase' },
    't2-sabuk': { eyeColor: '#75331E', hoofStyle: 'flaredDraft', crestStyle: 'herefordBase' },
    't2-madu': { eyeColor: '#C47C24', hoofStyle: 'roundedChubby', crestStyle: 'herefordBase' },
    't3-banteng': { eyeColor: '#B87228', hoofStyle: 'flaredDraft', crestStyle: 'herefordBase' },
    't3-stroberi': { eyeColor: '#C94E6D', hoofStyle: 'roundedChubby', crestStyle: 'herefordBase' },
    't4-shogun-merah': { eyeColor: '#C73224', hoofStyle: 'ridgeArmored', crestStyle: 'herefordMid' },
    't4-dewi-koral': { eyeColor: '#DE625B', hoofStyle: 'royalTipped', crestStyle: 'herefordMid' },
    't5-maharaja-karmila': { eyeColor: '#E5A324', hoofStyle: 'ridgeArmored', crestStyle: 'herefordFull' },
    't5-maharaja-fajar': { eyeColor: '#D9485F', hoofStyle: 'royalTipped', crestStyle: 'herefordFull' },
  },
  'sapi-jersey': {
    tier1: { eyeColor: '#5C361A', hoofStyle: 'triSprint', crestStyle: 'jerseyBase' },
    't2-latte': { eyeColor: '#4A2E1B', hoofStyle: 'triSprint', crestStyle: 'jerseyBase' },
    't2-oreo': { eyeColor: '#2B2226', hoofStyle: 'triSprint', crestStyle: 'jerseyBase' },
    't2-madu': { eyeColor: '#B87224', hoofStyle: 'triSprint', crestStyle: 'jerseyBase' },
    't2-cinnamon': { eyeColor: '#943B20', hoofStyle: 'triSprint', crestStyle: 'jerseyBase' },
    't3-milk-tea': { eyeColor: '#A86442', hoofStyle: 'triSprint', crestStyle: 'jerseyBase' },
    't3-rose-cream': { eyeColor: '#C95674', hoofStyle: 'triSprint', crestStyle: 'jerseyBase' },
    't4-golden-butter': { eyeColor: '#E5A823', hoofStyle: 'triSprint', crestStyle: 'jerseyMid' },
    't4-matcha': { eyeColor: '#3F9E6E', hoofStyle: 'triSprint', crestStyle: 'jerseyMid' },
    't5-pearl-sun': { eyeColor: '#F0B932', hoofStyle: 'triSprint', crestStyle: 'jerseyFull' },
    't5-pearl-fawn': { eyeColor: '#4CA8E6', hoofStyle: 'triSprint', crestStyle: 'jerseyFull' },
  },
  'sapi-wagyu': {
    tier1: { eyeColor: '#16161C', hoofStyle: 'sumoPlate', crestStyle: 'wagyuBase' },
    't2-akaushi': { eyeColor: '#B83B1E', hoofStyle: 'sumoPlate', crestStyle: 'wagyuBase' },
    't2-shimofuri': { eyeColor: '#6D7B8D', hoofStyle: 'sumoPlate', crestStyle: 'wagyuBase' },
    't2-sabuk': { eyeColor: '#19191B', hoofStyle: 'sumoPlate', crestStyle: 'wagyuBase' },
    't2-emas': { eyeColor: '#E5A823', hoofStyle: 'sumoPlate', crestStyle: 'wagyuBase' },
    't3-banteng-kobe': { eyeColor: '#C9382E', hoofStyle: 'sumoPlate', crestStyle: 'wagyuBase' },
    't3-kabuto-salju': { eyeColor: '#4DB8F0', hoofStyle: 'sumoPlate', crestStyle: 'wagyuBase' },
    't4-shogun-kuro': { eyeColor: '#E5A823', hoofStyle: 'sumoPlate', crestStyle: 'wagyuMid' },
    't4-dewi-sakura': { eyeColor: '#D9668A', hoofStyle: 'sumoPlate', crestStyle: 'wagyuMid' },
    't5-maharaja-kuro': { eyeColor: '#E5A823', hoofStyle: 'sumoPlate', crestStyle: 'wagyuFull' },
    't5-maharaja-fuyu': { eyeColor: '#355CD6', hoofStyle: 'sumoPlate', crestStyle: 'wagyuFull' },
  },
  'sapi-limousin': {
    tier1: { eyeColor: '#693B16', hoofStyle: 'cleatCharge', crestStyle: 'limousinBase' },
    't2-bara': { eyeColor: '#B83B1E', hoofStyle: 'cleatCharge', crestStyle: 'limousinBase' },
    't2-sabuk': { eyeColor: '#4A2B18', hoofStyle: 'cleatCharge', crestStyle: 'limousinBase' },
    't2-surya': { eyeColor: '#E5A823', hoofStyle: 'cleatCharge', crestStyle: 'limousinBase' },
    't2-salju': { eyeColor: '#7A4A24', hoofStyle: 'cleatCharge', crestStyle: 'limousinBase' },
    't3-banteng': { eyeColor: '#C9382E', hoofStyle: 'cleatCharge', crestStyle: 'limousinBase' },
    't3-singa': { eyeColor: '#E5A823', hoofStyle: 'cleatCharge', crestStyle: 'limousinBase' },
    't4-shogun-bara': { eyeColor: '#E5A823', hoofStyle: 'cleatCharge', crestStyle: 'limousinMid' },
    't4-ksatria-mawar': { eyeColor: '#D9668A', hoofStyle: 'cleatCharge', crestStyle: 'limousinMid' },
    't5-maharaja-surya': { eyeColor: '#E5A823', hoofStyle: 'cleatCharge', crestStyle: 'limousinFull' },
    't5-maharaja-perak': { eyeColor: '#4DB8F0', hoofStyle: 'cleatCharge', crestStyle: 'limousinFull' },
  },
};

function applyCowPartVariants(
  tree: AnimalNode,
  presetId: string,
  hybridId: string
): AnimalNode {
  const breedRules = COW_VARIANT_RULES[presetId];
  if (!breedRules) return tree;
  const key = hybridId && breedRules[hybridId] ? hybridId : breedRules.tier1 ? 'tier1' : 'default';
  const rule = breedRules[key];
  if (!rule) return tree;

  const visit = (node: AnimalNode): AnimalNode => {
    let next: AnimalNode = { ...node };
    if (node.shape === 'eye' && rule.eyeColor) {
      next.color = rule.eyeColor;
    } else if ((node.id === 'hoof-front' || node.id === 'hoof-back') && rule.hoofStyle) {
      next.hoofStyle = rule.hoofStyle;
    } else if (node.shape === 'hairCrest' && rule.crestStyle) {
      next.crestStyle = rule.crestStyle;
    }
    if (next.children.length > 0) {
      next.children = next.children.map(visit);
    }
    return next;
  };

  return visit(tree);
}

export function applyAnimalHybrid(
  baseTree: AnimalNode,
  hybridId: string,
  presetId: string,
  options?: { skipTier1PartRules?: boolean }
): AnimalNode {
  const cloned = cloneTree(baseTree);
  if (!hybridId || hybridId === 'tier1') {
    if (options?.skipTier1PartRules) return cloned;
    return applyCowPartVariants(cloned, presetId, 'tier1');
  }

  if (presetId === 'sapi-coklat-holstein') {
    return applyCowPartVariants(applyHolsteinHybrid(cloned, hybridId), presetId, hybridId);
  }

  if (presetId === 'sapi-texas-longhorn') {
    return applyCowPartVariants(applyLonghornHybrid(cloned, hybridId), presetId, hybridId);
  }

  if (presetId === 'sapi-highland-berbulu') {
    return applyCowPartVariants(applyHighlandHybrid(cloned, hybridId), presetId, hybridId);
  }

  if (presetId === 'sapi-brahman-chubby') {
    return applyCowPartVariants(applyBrahmanHybrid(cloned, hybridId), presetId, hybridId);
  }

  if (presetId === 'sapi-belted-galloway') {
    return applyCowPartVariants(applyGallowayHybrid(cloned, hybridId), presetId, hybridId);
  }

  if (presetId === 'sapi-hereford') {
    return applyCowPartVariants(applyHerefordHybrid(cloned, hybridId), presetId, hybridId);
  }

  if (presetId === 'sapi-jersey') {
    return applyCowPartVariants(applyJerseyHybrid(cloned, hybridId), presetId, hybridId);
  }

  if (presetId === 'sapi-wagyu') {
    return applyCowPartVariants(applyWagyuHybrid(cloned, hybridId), presetId, hybridId);
  }

  if (presetId === 'sapi-limousin') {
    return applyCowPartVariants(applyLimousinHybrid(cloned, hybridId), presetId, hybridId);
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

  return applyCowPartVariants(transformNode(cloned), presetId, hybridId);
}
