export type NodeRole =
  | 'root'
  | 'folder'
  | 'sdf'
  | 'accessory'
  | 'pattern'
  | 'fur'
  | 'furStroke';

export type SdfOp = 'smoothUnion' | 'union' | 'smoothSubtract';

export type SdfShape =
  | 'ellipsoid'
  | 'taperedCapsule'
  | 'pearBody'
  | 'roundBox'
  | 'smileArc';

export type AccessoryShape =
  | 'eye'
  | 'horn'
  | 'ear'
  | 'hoof'
  | 'bell'
  | 'ribbon'
  | 'tailTip'
  | 'furTuft'
  | 'smileCurve'
  | 'hairCrest'
  | 'udder'
  | 'nostril';

export type PatternShape = 'spot' | 'stripes';

export type FurShape = 'furCoat' | 'furStroke';

export type AnyShape = SdfShape | AccessoryShape | PatternShape | FurShape | 'group';

export type Vec3 = [number, number, number];

export type PlacerTargetMode = 'parent' | 'parentAndSiblings' | 'all';

export interface PlacerConfig {
  enabled: boolean;
  alignToNormal: boolean;
  normalOffset: number;
  anchorNormal: Vec3;
  targetMode?: PlacerTargetMode;
  flushToSurface?: boolean;
}

export interface PatternParams {
  softness: number;
  frequency: number;
  contrast: number;
  angle: number;
}

export type FurBibStyle = 'v' | 'u' | 'parted';
export type FurBangsStyle = 'swept' | 'curtain' | 'fluffy';
export type FurCoatStyle = 'shaggy' | 'curly' | 'wavy' | 'spiky' | 'plush';
export type FurTuftStyle = 'short' | 'long' | 'spiky' | 'curly' | 'fluffy';

export interface FurParams {
  seed?: number;
  autoBaseFur?: boolean;
  density?: number;
  furStyle?: FurCoatStyle;
  length: number;
  gravity: number;
  bangsLength: number;
  bangsStyle?: FurBangsStyle;
  skirtLength: number;
  bibLength?: number;
  bibStyle?: FurBibStyle;
  tipLightness: number;
  swayAmount: number;
  underbellyFur: boolean;
  bibColor?: string;
  headColor?: string;
  skirtColor?: string;
  legColor?: string;
  manualAutoBib?: boolean;
  manualAutoSkirt?: boolean;
  manualBibLength?: number;
  manualBibGravity?: number;
  manualSkirtLength?: number;
  manualSkirtGravity?: number;
}

export type FurZone =
  | 'bangs'
  | 'crown'
  | 'head'
  | 'neck'
  | 'body'
  | 'skirt'
  | 'hump'
  | 'dewlap'
  | 'legFront'
  | 'legBack';

export interface FurStrokeParams {
  zone: FurZone;
  manual?: boolean;
  hang?: boolean;
  tuftStyle?: FurTuftStyle;
  anchorPoint?: Vec3;
  rayDir: Vec3;
  anchorOffset?: Vec3;
  sweepDir: Vec3;
  endSweepDir?: Vec3;
  length: number;
  width: number;
  thickness: number;
  curve: number;
  layerLift: number;
  flare?: number;
  hangWeight?: number;
  forks: 1 | 2 | 3 | 4;
  crestLift?: number;
  underbellyOnly?: boolean;
}

export type HornStyle =
  | 'default'
  | 'ramSpiral'
  | 'lyreCrown'
  | 'helixTwist'
  | 'royalCrescent'
  | 'kuduFork'
  | 'bullForward';

export type HoofStyle =
  | 'default'
  | 'clovenClassic'
  | 'chiselPoint'
  | 'flaredDraft'
  | 'roundedChubby'
  | 'ridgeArmored'
  | 'royalTipped'
  | 'splitStag'
  | 'triSprint'
  | 'sumoPlate'
  | 'cleatCharge';

export type HairCrestStyle =
  | 'default'
  | 'holsteinBase'
  | 'holsteinMid'
  | 'holsteinFull'
  | 'longhornBase'
  | 'longhornMid'
  | 'longhornFull'
  | 'gallowayBase'
  | 'gallowayMid'
  | 'gallowayFull'
  | 'herefordBase'
  | 'herefordMid'
  | 'herefordFull'
  | 'jerseyBase'
  | 'jerseyMid'
  | 'jerseyFull'
  | 'wagyuBase'
  | 'wagyuMid'
  | 'wagyuFull'
  | 'limousinBase'
  | 'limousinMid'
  | 'limousinFull';

export type EarStyle =
  | 'default'
  | 'floppyBrahman'
  | 'teddyRound'
  | 'alertPerky'
  | 'tuftedLynx'
  | 'foldedLop';

export type NostrilStyle =
  | 'default'
  | 'roundCute'
  | 'crescent'
  | 'flaredBull'
  | 'commaDrop'
  | 'snubWide';

export type TailStyle =
  | 'default'
  | 'fluffyPlume'
  | 'curvedWhip'
  | 'shortBob'
  | 'braidedTassel'
  | 'curledPom';

export interface BodyCurveParams {
  midCurve: number;
  midPos: number;
  backCurve: number;
  backPos: number;
  bellyCurve: number;
  bellyPos: number;
}

export interface AnimalNode {
  id: string;
  name: string;
  role: NodeRole;
  shape: AnyShape;
  op: SdfOp;
  enabled: boolean;
  mirrorX: boolean;
  blend: number;
  color: string;
  roughness: number;
  position: Vec3;
  rotation: Vec3;
  scale: Vec3;
  taper: number;
  bend: number;
  hornStyle?: HornStyle;
  hoofStyle?: HoofStyle;
  crestStyle?: HairCrestStyle;
  earStyle?: EarStyle;
  nostrilStyle?: NostrilStyle;
  tailStyle?: TailStyle;
  antlerStyle?: 'ironStag' | 'crystalStag';
  bodyCurve?: BodyCurveParams;
  placer: PlacerConfig;
  patternParams?: PatternParams;
  furParams?: FurParams;
  furStrokeParams?: FurStrokeParams;
  /** Optional offset applied to children when this node (e.g. Neck) is disabled */
  collapsedChildOffset?: Vec3;
  children: AnimalNode[];
}

export type ShadingMode = 'clay' | 'wireframe' | 'clayWire';

export type AnimationMode =
  | 'off'
  | 'idle'
  | 'walk'
  | 'run'
  | 'jump'
  | 'eat'
  | 'moo'
  | 'sleep'
  | 'happy'
  | 'refuse'
  | 'attack'
  | 'hit'
  | 'faint';

export interface PresetMetadata {
  id: string;
  category: string;
  label: string;
  subtitle: string;
  defaultSelectedId: string;
  overrideTier1PartRules?: boolean;
}

export interface PresetCategoryGroup {
  category: string;
  label: string;
  presets: PresetMetadata[];
}

export interface AnimalPresetFile {
  id?: string;
  category?: string;
  label?: string;
  subtitle?: string;
  defaultSelectedId?: string;
  overrideTier1PartRules?: boolean;
  tree: AnimalNode;
}

