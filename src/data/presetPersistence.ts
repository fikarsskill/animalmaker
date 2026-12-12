import type {
  AnimalNode,
  AnimalPresetFile,
  BodyCurveParams,
  FurParams,
  FurStrokeParams,
  PatternParams,
  PlacerConfig,
  Vec3,
} from '../types/animal';
import { NATIVE_GL_BASE_URL } from '../engine/nativeGlBridge';
import { applyAnimalHybrid } from './hybrids';
import {
  bumpPresetDataRevision,
  createPresetTree,
  hydratePresetsFromSnapshot,
  updateBasePresetInStore,
} from './presets';
import specialOverridesJson from './specialOverrides.json';
import { applyAnimalVariant, type AnimalVariantId } from './variants';

export type Vec3Patch = [number | null, number | null, number | null];

export interface PlacerPatch {
  enabled?: boolean;
  alignToNormal?: boolean;
  normalOffset?: number;
  anchorNormal?: Vec3Patch;
  targetMode?: PlacerConfig['targetMode'] | null;
  flushToSurface?: boolean | null;
}

export interface FurStrokeParamsPatch {
  zone?: FurStrokeParams['zone'];
  manual?: boolean | null;
  hang?: boolean | null;
  tuftStyle?: FurStrokeParams['tuftStyle'] | null;
  anchorPoint?: Vec3Patch | null;
  rayDir?: Vec3Patch;
  anchorOffset?: Vec3Patch | null;
  sweepDir?: Vec3Patch;
  endSweepDir?: Vec3Patch | null;
  length?: number;
  width?: number;
  thickness?: number;
  curve?: number;
  layerLift?: number;
  flare?: number | null;
  hangWeight?: number | null;
  forks?: FurStrokeParams['forks'];
  crestLift?: number | null;
  underbellyOnly?: boolean | null;
}

export interface FurParamsPatch {
  seed?: number | null;
  autoBaseFur?: boolean | null;
  density?: number | null;
  furStyle?: FurParams['furStyle'] | null;
  length?: number;
  gravity?: number;
  bangsLength?: number;
  bangsStyle?: FurParams['bangsStyle'] | null;
  skirtLength?: number;
  bibLength?: number | null;
  bibStyle?: FurParams['bibStyle'] | null;
  tipLightness?: number;
  swayAmount?: number;
  underbellyFur?: boolean;
  bibColor?: string | null;
  headColor?: string | null;
  skirtColor?: string | null;
  legColor?: string | null;
  manualAutoBib?: boolean | null;
  manualAutoSkirt?: boolean | null;
  manualBibLength?: number | null;
  manualBibGravity?: number | null;
  manualSkirtLength?: number | null;
  manualSkirtGravity?: number | null;
}

export interface NodeFieldPatch {
  name?: string;
  role?: AnimalNode['role'];
  shape?: AnimalNode['shape'];
  op?: AnimalNode['op'];
  enabled?: boolean;
  mirrorX?: boolean;
  blend?: number;
  color?: string;
  roughness?: number;
  position?: Vec3Patch;
  rotation?: Vec3Patch;
  scale?: Vec3Patch;
  taper?: number;
  bend?: number;
  hornStyle?: AnimalNode['hornStyle'] | null;
  hoofStyle?: AnimalNode['hoofStyle'] | null;
  crestStyle?: AnimalNode['crestStyle'] | null;
  earStyle?: AnimalNode['earStyle'] | null;
  nostrilStyle?: AnimalNode['nostrilStyle'] | null;
  tailStyle?: AnimalNode['tailStyle'] | null;
  antlerStyle?: AnimalNode['antlerStyle'] | null;
  placer?: PlacerPatch;
  patternParams?: Partial<PatternParams>;
  furParams?: FurParamsPatch;
  furStrokeParams?: FurStrokeParamsPatch;
  bodyCurve?: Partial<BodyCurveParams> | null;
  collapsedChildOffset?: Vec3Patch | null;
}

export interface AddedNodePatch {
  parentId: string;
  insertAfterId?: string;
  node: AnimalNode;
}

export interface TreeNodeOverridePatch {
  nodeOverrides: Record<string, NodeFieldPatch>;
  addedNodes: AddedNodePatch[];
  removedNodeIds: string[];
}

export type SpecialKind = 'tier' | 'variant' | 'custom';

export interface SpecialOverrideEntry {
  id: string;
  presetId: string;
  hybridId: string;
  variant: AnimalVariantId | 'all';
  name: string;
  kind: SpecialKind;
  patch: TreeNodeOverridePatch;
  updatedAt: string;
}

export interface PatchSummaryItem {
  nodeId: string;
  nodeName: string;
  fields: string[];
}

export interface PatchSummary {
  totalModifiedNodes: number;
  totalFieldOverrides: number;
  modifiedNodes: PatchSummaryItem[];
  addedNodes: Array<{ id: string; name: string; parentId: string }>;
  removedNodes: Array<{ id: string; name: string }>;
  isEmpty: boolean;
}

const LS_BASE_PRESETS_KEY = 'whimsysculpt_base_presets_fallback_v1';
const LS_SPECIALS_KEY = 'whimsysculpt_special_overrides_fallback_v1';

let specialEntries: SpecialOverrideEntry[] = Array.isArray(
  (specialOverridesJson as { entries?: unknown[] }).entries
)
  ? (JSON.parse(
      JSON.stringify((specialOverridesJson as { entries: SpecialOverrideEntry[] }).entries)
    ) as SpecialOverrideEntry[])
  : [];

function cloneNode(node: AnimalNode): AnimalNode {
  return JSON.parse(JSON.stringify(node)) as AnimalNode;
}

function clonePatch(patch: TreeNodeOverridePatch): TreeNodeOverridePatch {
  return JSON.parse(JSON.stringify(patch)) as TreeNodeOverridePatch;
}

function approxEq(a: number, b: number, eps = 1e-5): boolean {
  return Math.abs(a - b) <= eps;
}

function vec3ApproxEq(a: Vec3 | undefined, b: Vec3 | undefined): boolean {
  if (!a && !b) return true;
  if (!a || !b) return false;
  return approxEq(a[0], b[0]) && approxEq(a[1], b[1]) && approxEq(a[2], b[2]);
}

function diffVec3(base: Vec3, edited: Vec3): Vec3Patch | undefined {
  const d0 = approxEq(base[0], edited[0]) ? null : edited[0];
  const d1 = approxEq(base[1], edited[1]) ? null : edited[1];
  const d2 = approxEq(base[2], edited[2]) ? null : edited[2];
  if (d0 === null && d1 === null && d2 === null) return undefined;
  return [d0, d1, d2];
}

function applyVec3Patch(base: Vec3, patch: Vec3Patch): Vec3 {
  return [
    patch[0] !== null ? patch[0] : base[0],
    patch[1] !== null ? patch[1] : base[1],
    patch[2] !== null ? patch[2] : base[2],
  ];
}

function diffPlacer(base: PlacerConfig, edited: PlacerConfig): PlacerPatch | undefined {
  const out: PlacerPatch = {};
  let has = false;
  if (base.enabled !== edited.enabled) {
    out.enabled = edited.enabled;
    has = true;
  }
  if (base.alignToNormal !== edited.alignToNormal) {
    out.alignToNormal = edited.alignToNormal;
    has = true;
  }
  if (!approxEq(base.normalOffset, edited.normalOffset)) {
    out.normalOffset = edited.normalOffset;
    has = true;
  }
  const an = diffVec3(base.anchorNormal, edited.anchorNormal);
  if (an) {
    out.anchorNormal = an;
    has = true;
  }
  if ((base.targetMode ?? undefined) !== (edited.targetMode ?? undefined)) {
    out.targetMode = edited.targetMode ?? null;
    has = true;
  }
  if ((base.flushToSurface ?? undefined) !== (edited.flushToSurface ?? undefined)) {
    out.flushToSurface = edited.flushToSurface ?? null;
    has = true;
  }
  return has ? out : undefined;
}

function applyPlacerPatch(base: PlacerConfig, patch: PlacerPatch): PlacerConfig {
  const next: PlacerConfig = { ...base, anchorNormal: [...base.anchorNormal] };
  if (patch.enabled !== undefined) next.enabled = patch.enabled;
  if (patch.alignToNormal !== undefined) next.alignToNormal = patch.alignToNormal;
  if (patch.normalOffset !== undefined) next.normalOffset = patch.normalOffset;
  if (patch.anchorNormal !== undefined) {
    next.anchorNormal = applyVec3Patch(base.anchorNormal, patch.anchorNormal);
  }
  if (patch.targetMode === null) {
    delete next.targetMode;
  } else if (patch.targetMode !== undefined) {
    next.targetMode = patch.targetMode;
  }
  if (patch.flushToSurface === null) {
    delete next.flushToSurface;
  } else if (patch.flushToSurface !== undefined) {
    next.flushToSurface = patch.flushToSurface;
  }
  return next;
}

function diffPatternParams(
  base: PatternParams | undefined,
  edited: PatternParams | undefined
): Partial<PatternParams> | undefined {
  if (!edited) return undefined;
  if (!base) return { ...edited };
  const out: Partial<PatternParams> = {};
  let has = false;
  if (!approxEq(base.softness, edited.softness)) {
    out.softness = edited.softness;
    has = true;
  }
  if (!approxEq(base.frequency, edited.frequency)) {
    out.frequency = edited.frequency;
    has = true;
  }
  if (!approxEq(base.contrast, edited.contrast)) {
    out.contrast = edited.contrast;
    has = true;
  }
  if (!approxEq(base.angle, edited.angle)) {
    out.angle = edited.angle;
    has = true;
  }
  return has ? out : undefined;
}

function diffFurParams(
  base: FurParams | undefined,
  edited: FurParams | undefined
): FurParamsPatch | undefined {
  if (!edited) return undefined;
  const ref: FurParams = base ?? {
    length: 0.24,
    gravity: 0.76,
    bangsLength: 1.65,
    skirtLength: 1.55,
    tipLightness: 0.26,
    swayAmount: 0.35,
    underbellyFur: true,
  };
  const out: FurParamsPatch = {};
  let has = false;

  const numKeys: Array<
    'length' | 'gravity' | 'bangsLength' | 'skirtLength' | 'tipLightness' | 'swayAmount'
  > = ['length', 'gravity', 'bangsLength', 'skirtLength', 'tipLightness', 'swayAmount'];
  for (const k of numKeys) {
    if (!base || !approxEq(ref[k], edited[k])) {
      out[k] = edited[k];
      has = true;
    }
  }
  const optNumKeys: Array<
    | 'seed'
    | 'density'
    | 'bibLength'
    | 'manualBibLength'
    | 'manualBibGravity'
    | 'manualSkirtLength'
    | 'manualSkirtGravity'
  > = [
    'seed',
    'density',
    'bibLength',
    'manualBibLength',
    'manualBibGravity',
    'manualSkirtLength',
    'manualSkirtGravity',
  ];
  for (const k of optNumKeys) {
    const bv = base?.[k];
    const ev = edited[k];
    if (ev === undefined && bv !== undefined) {
      out[k] = null;
      has = true;
    } else if (ev !== undefined && (bv === undefined || !approxEq(bv, ev))) {
      out[k] = ev;
      has = true;
    }
  }
  const optBoolKeys: Array<'autoBaseFur' | 'manualAutoBib' | 'manualAutoSkirt'> = [
    'autoBaseFur',
    'manualAutoBib',
    'manualAutoSkirt',
  ];
  for (const k of optBoolKeys) {
    const bv = base?.[k];
    const ev = edited[k];
    if (ev === undefined && bv !== undefined) {
      out[k] = null;
      has = true;
    } else if (ev !== undefined && bv !== ev) {
      out[k] = ev;
      has = true;
    }
  }
  const optStrKeys: Array<
    'furStyle' | 'bangsStyle' | 'bibStyle' | 'bibColor' | 'headColor' | 'skirtColor' | 'legColor'
  > = [
    'furStyle',
    'bangsStyle',
    'bibStyle',
    'bibColor',
    'headColor',
    'skirtColor',
    'legColor',
  ];
  for (const k of optStrKeys) {
    const bv = base?.[k];
    const ev = edited[k];
    if (ev === undefined && bv !== undefined) {
      (out as Record<string, unknown>)[k] = null;
      has = true;
    } else if (ev !== undefined && bv !== ev) {
      (out as Record<string, unknown>)[k] = ev;
      has = true;
    }
  }
  if (!base || base.underbellyFur !== edited.underbellyFur) {
    out.underbellyFur = edited.underbellyFur;
    has = true;
  }
  return has ? out : undefined;
}

function applyFurParamsPatch(
  base: FurParams | undefined,
  patch: FurParamsPatch
): FurParams {
  const next: FurParams = {
    ...(base ?? {
      length: 0.24,
      gravity: 0.76,
      bangsLength: 1.65,
      skirtLength: 1.55,
      tipLightness: 0.26,
      swayAmount: 0.35,
      underbellyFur: true,
    }),
  };
  for (const [k, v] of Object.entries(patch)) {
    if (v === null) {
      delete (next as unknown as Record<string, unknown>)[k];
    } else if (v !== undefined) {
      (next as unknown as Record<string, unknown>)[k] = v;
    }
  }
  return next;
}

function diffFurStrokeParams(
  base: FurStrokeParams | undefined,
  edited: FurStrokeParams | undefined
): FurStrokeParamsPatch | undefined {
  if (!edited) return undefined;
  const out: FurStrokeParamsPatch = {};
  let has = false;
  if (!base || base.zone !== edited.zone) {
    out.zone = edited.zone;
    has = true;
  }
  if (!base) {
    out.rayDir = [...edited.rayDir];
    out.sweepDir = [...edited.sweepDir];
    has = true;
  } else {
    const rd = diffVec3(base.rayDir, edited.rayDir);
    if (rd) {
      out.rayDir = rd;
      has = true;
    }
    const sd = diffVec3(base.sweepDir, edited.sweepDir);
    if (sd) {
      out.sweepDir = sd;
      has = true;
    }
  }

  if (edited.anchorOffset && (!base || !base.anchorOffset)) {
    out.anchorOffset = [...edited.anchorOffset];
    has = true;
  } else if (!edited.anchorOffset && base?.anchorOffset) {
    out.anchorOffset = null;
    has = true;
  } else if (edited.anchorOffset && base?.anchorOffset) {
    const d = diffVec3(base.anchorOffset, edited.anchorOffset);
    if (d) {
      out.anchorOffset = d;
      has = true;
    }
  }

  if (edited.endSweepDir && (!base || !base.endSweepDir)) {
    out.endSweepDir = [...edited.endSweepDir];
    has = true;
  } else if (!edited.endSweepDir && base?.endSweepDir) {
    out.endSweepDir = null;
    has = true;
  } else if (edited.endSweepDir && base?.endSweepDir) {
    const d = diffVec3(base.endSweepDir, edited.endSweepDir);
    if (d) {
      out.endSweepDir = d;
      has = true;
    }
  }

  const numKeys: Array<'length' | 'width' | 'thickness' | 'curve' | 'layerLift'> = [
    'length',
    'width',
    'thickness',
    'curve',
    'layerLift',
  ];
  for (const k of numKeys) {
    if (!base || !approxEq(base[k], edited[k])) {
      out[k] = edited[k];
      has = true;
    }
  }

  if (!base || base.forks !== edited.forks) {
    out.forks = edited.forks;
    has = true;
  }

  if (edited.crestLift === undefined && base?.crestLift !== undefined) {
    out.crestLift = null;
    has = true;
  } else if (
    edited.crestLift !== undefined &&
    (base?.crestLift === undefined || !approxEq(base.crestLift, edited.crestLift))
  ) {
    out.crestLift = edited.crestLift;
    has = true;
  }

  if (edited.manual === undefined && base?.manual !== undefined) {
    out.manual = null;
    has = true;
  } else if (edited.manual !== undefined && base?.manual !== edited.manual) {
    out.manual = edited.manual;
    has = true;
  }

  if (edited.hang === undefined && base?.hang !== undefined) {
    out.hang = null;
    has = true;
  } else if (edited.hang !== undefined && base?.hang !== edited.hang) {
    out.hang = edited.hang;
    has = true;
  }

  if (edited.tuftStyle === undefined && base?.tuftStyle !== undefined) {
    out.tuftStyle = null;
    has = true;
  } else if (edited.tuftStyle !== undefined && base?.tuftStyle !== edited.tuftStyle) {
    out.tuftStyle = edited.tuftStyle;
    has = true;
  }

  if (edited.anchorPoint && (!base || !base.anchorPoint)) {
    out.anchorPoint = [...edited.anchorPoint];
    has = true;
  } else if (!edited.anchorPoint && base?.anchorPoint) {
    out.anchorPoint = null;
    has = true;
  } else if (edited.anchorPoint && base?.anchorPoint) {
    const d = diffVec3(base.anchorPoint, edited.anchorPoint);
    if (d) {
      out.anchorPoint = d;
      has = true;
    }
  }

  if (edited.flare === undefined && base?.flare !== undefined) {
    out.flare = null;
    has = true;
  } else if (
    edited.flare !== undefined &&
    (base?.flare === undefined || !approxEq(base.flare, edited.flare))
  ) {
    out.flare = edited.flare;
    has = true;
  }

  if (edited.hangWeight === undefined && base?.hangWeight !== undefined) {
    out.hangWeight = null;
    has = true;
  } else if (
    edited.hangWeight !== undefined &&
    (base?.hangWeight === undefined || !approxEq(base.hangWeight, edited.hangWeight))
  ) {
    out.hangWeight = edited.hangWeight;
    has = true;
  }

  if (edited.underbellyOnly === undefined && base?.underbellyOnly !== undefined) {
    out.underbellyOnly = null;
    has = true;
  } else if (
    edited.underbellyOnly !== undefined &&
    base?.underbellyOnly !== edited.underbellyOnly
  ) {
    out.underbellyOnly = edited.underbellyOnly;
    has = true;
  }

  return has ? out : undefined;
}

function applyFurStrokeParamsPatch(
  base: FurStrokeParams | undefined,
  patch: FurStrokeParamsPatch
): FurStrokeParams {
  const next: FurStrokeParams = base
    ? {
        ...base,
        rayDir: [...base.rayDir],
        sweepDir: [...base.sweepDir],
        anchorOffset: base.anchorOffset ? [...base.anchorOffset] : undefined,
        endSweepDir: base.endSweepDir ? [...base.endSweepDir] : undefined,
      }
    : {
        zone: patch.zone ?? 'body',
        rayDir: [0.85, 0.2, 0],
        sweepDir: [0.15, -0.88, -0.42],
        length: 1.25,
        width: 1.0,
        thickness: 1.0,
        curve: 0.08,
        layerLift: 0.008,
        forks: 3,
      };

  if (patch.zone !== undefined) next.zone = patch.zone;
  if (patch.rayDir !== undefined) next.rayDir = applyVec3Patch(next.rayDir, patch.rayDir);
  if (patch.sweepDir !== undefined)
    next.sweepDir = applyVec3Patch(next.sweepDir, patch.sweepDir);
  if (patch.anchorOffset === null) {
    delete next.anchorOffset;
  } else if (patch.anchorOffset !== undefined) {
    next.anchorOffset = applyVec3Patch(
      next.anchorOffset ?? [0, 0, 0],
      patch.anchorOffset
    );
  }
  if (patch.endSweepDir === null) {
    delete next.endSweepDir;
  } else if (patch.endSweepDir !== undefined) {
    next.endSweepDir = applyVec3Patch(
      next.endSweepDir ?? [0, -1, 0],
      patch.endSweepDir
    );
  }
  if (patch.length !== undefined) next.length = patch.length;
  if (patch.width !== undefined) next.width = patch.width;
  if (patch.thickness !== undefined) next.thickness = patch.thickness;
  if (patch.curve !== undefined) next.curve = patch.curve;
  if (patch.layerLift !== undefined) next.layerLift = patch.layerLift;
  if (patch.forks !== undefined) next.forks = patch.forks;
  if (patch.crestLift === null) {
    delete next.crestLift;
  } else if (patch.crestLift !== undefined) {
    next.crestLift = patch.crestLift;
  }
  if (patch.manual === null) {
    delete next.manual;
  } else if (patch.manual !== undefined) {
    next.manual = patch.manual;
  }
  if (patch.hang === null) {
    delete next.hang;
  } else if (patch.hang !== undefined) {
    next.hang = patch.hang;
  }
  if (patch.tuftStyle === null) {
    delete next.tuftStyle;
  } else if (patch.tuftStyle !== undefined) {
    next.tuftStyle = patch.tuftStyle;
  }
  if (patch.anchorPoint === null) {
    delete next.anchorPoint;
  } else if (patch.anchorPoint !== undefined) {
    next.anchorPoint = applyVec3Patch(
      next.anchorPoint ?? [0, 0, 0],
      patch.anchorPoint
    );
  }
  if (patch.flare === null) {
    delete next.flare;
  } else if (patch.flare !== undefined) {
    next.flare = patch.flare;
  }
  if (patch.hangWeight === null) {
    delete next.hangWeight;
  } else if (patch.hangWeight !== undefined) {
    next.hangWeight = patch.hangWeight;
  }
  if (patch.underbellyOnly === null) {
    delete next.underbellyOnly;
  } else if (patch.underbellyOnly !== undefined) {
    next.underbellyOnly = patch.underbellyOnly;
  }
  return next;
}

const DEFAULT_BODY_CURVE: BodyCurveParams = {
  midCurve: 0,
  midPos: 0.5,
  backCurve: 0,
  backPos: 0.5,
  bellyCurve: 0,
  bellyPos: 0.5,
};

function isDefaultBodyCurve(bc: BodyCurveParams | undefined): boolean {
  if (!bc) return true;
  return (
    Math.abs(bc.midCurve) <= 1e-4 &&
    Math.abs(bc.backCurve) <= 1e-4 &&
    Math.abs(bc.bellyCurve) <= 1e-4 &&
    Math.abs((bc.midPos ?? 0.5) - 0.5) <= 1e-4 &&
    Math.abs((bc.backPos ?? 0.5) - 0.5) <= 1e-4 &&
    Math.abs((bc.bellyPos ?? 0.5) - 0.5) <= 1e-4
  );
}

function diffBodyCurve(
  base: BodyCurveParams | undefined,
  edited: BodyCurveParams | undefined
): Partial<BodyCurveParams> | null | undefined {
  const bNorm = isDefaultBodyCurve(base) ? DEFAULT_BODY_CURVE : base!;
  const eNorm = isDefaultBodyCurve(edited) ? DEFAULT_BODY_CURVE : edited!;
  if (isDefaultBodyCurve(edited)) {
    return base && !isDefaultBodyCurve(base) ? null : undefined;
  }
  const out: Partial<BodyCurveParams> = {};
  let has = false;
  const keys: Array<keyof BodyCurveParams> = [
    'midCurve',
    'midPos',
    'backCurve',
    'backPos',
    'bellyCurve',
    'bellyPos',
  ];
  for (const k of keys) {
    if (!approxEq(bNorm[k], eNorm[k])) {
      out[k] = eNorm[k];
      has = true;
    }
  }
  return has ? out : undefined;
}

function applyBodyCurvePatch(
  base: BodyCurveParams | undefined,
  patch: Partial<BodyCurveParams>
): BodyCurveParams {
  return {
    ...DEFAULT_BODY_CURVE,
    ...(base ?? {}),
    ...patch,
  };
}

function diffSingleNodeFields(base: AnimalNode, edited: AnimalNode): NodeFieldPatch | null {
  const patch: NodeFieldPatch = {};
  let has = false;

  if (base.name !== edited.name) {
    patch.name = edited.name;
    has = true;
  }
  if (base.role !== edited.role) {
    patch.role = edited.role;
    has = true;
  }
  if (base.shape !== edited.shape) {
    patch.shape = edited.shape;
    has = true;
  }
  if (base.op !== edited.op) {
    patch.op = edited.op;
    has = true;
  }
  if (base.enabled !== edited.enabled) {
    patch.enabled = edited.enabled;
    has = true;
  }
  if (base.mirrorX !== edited.mirrorX) {
    patch.mirrorX = edited.mirrorX;
    has = true;
  }
  if (!approxEq(base.blend, edited.blend)) {
    patch.blend = edited.blend;
    has = true;
  }
  if (base.color.toUpperCase() !== edited.color.toUpperCase()) {
    patch.color = edited.color;
    has = true;
  }
  if (!approxEq(base.roughness, edited.roughness)) {
    patch.roughness = edited.roughness;
    has = true;
  }
  const posDiff = diffVec3(base.position, edited.position);
  if (posDiff) {
    patch.position = posDiff;
    has = true;
  }
  const rotDiff = diffVec3(base.rotation, edited.rotation);
  if (rotDiff) {
    patch.rotation = rotDiff;
    has = true;
  }
  const sclDiff = diffVec3(base.scale, edited.scale);
  if (sclDiff) {
    patch.scale = sclDiff;
    has = true;
  }
  if (!approxEq(base.taper, edited.taper)) {
    patch.taper = edited.taper;
    has = true;
  }
  if (!approxEq(base.bend, edited.bend)) {
    patch.bend = edited.bend;
    has = true;
  }

  const styleKeys: Array<
    'hornStyle' | 'hoofStyle' | 'crestStyle' | 'earStyle' | 'nostrilStyle' | 'tailStyle' | 'antlerStyle'
  > = ['hornStyle', 'hoofStyle', 'crestStyle', 'earStyle', 'nostrilStyle', 'tailStyle', 'antlerStyle'];
  for (const k of styleKeys) {
    const bv = base[k];
    const ev = edited[k];
    if (ev === undefined && bv !== undefined) {
      (patch as Record<string, unknown>)[k] = null;
      has = true;
    } else if (ev !== undefined && bv !== ev) {
      (patch as Record<string, unknown>)[k] = ev;
      has = true;
    }
  }

  const placerDiff = diffPlacer(base.placer, edited.placer);
  if (placerDiff) {
    patch.placer = placerDiff;
    has = true;
  }

  const patDiff = diffPatternParams(base.patternParams, edited.patternParams);
  if (patDiff) {
    patch.patternParams = patDiff;
    has = true;
  }

  const furDiff = diffFurParams(base.furParams, edited.furParams);
  if (furDiff) {
    patch.furParams = furDiff;
    has = true;
  }

  const strokeDiff = diffFurStrokeParams(base.furStrokeParams, edited.furStrokeParams);
  if (strokeDiff) {
    patch.furStrokeParams = strokeDiff;
    has = true;
  }

  const curveDiff = diffBodyCurve(base.bodyCurve, edited.bodyCurve);
  if (curveDiff !== undefined) {
    patch.bodyCurve = curveDiff;
    has = true;
  }

  if (edited.collapsedChildOffset && !base.collapsedChildOffset) {
    patch.collapsedChildOffset = [...edited.collapsedChildOffset];
    has = true;
  } else if (!edited.collapsedChildOffset && base.collapsedChildOffset) {
    patch.collapsedChildOffset = null;
    has = true;
  } else if (edited.collapsedChildOffset && base.collapsedChildOffset) {
    const d = diffVec3(base.collapsedChildOffset, edited.collapsedChildOffset);
    if (d) {
      patch.collapsedChildOffset = d;
      has = true;
    }
  }

  return has ? patch : null;
}

function collectNodeMap(node: AnimalNode, map = new Map<string, AnimalNode>()): Map<string, AnimalNode> {
  map.set(node.id, node);
  for (const ch of node.children) {
    collectNodeMap(ch, map);
  }
  return map;
}

export function computeSparseTreePatch(
  refTree: AnimalNode,
  editedTree: AnimalNode
): TreeNodeOverridePatch {
  const refMap = collectNodeMap(refTree);
  const editedMap = collectNodeMap(editedTree);
  const nodeOverrides: Record<string, NodeFieldPatch> = {};
  const addedNodes: AddedNodePatch[] = [];
  const removedNodeIds: string[] = [];

  for (const id of refMap.keys()) {
    if (!editedMap.has(id)) {
      removedNodeIds.push(id);
    }
  }

  const walkEdited = (node: AnimalNode, parentId: string | null, prevSiblingId?: string) => {
    const refNode = refMap.get(node.id);
    if (!refNode) {
      if (parentId) {
        addedNodes.push({
          parentId,
          insertAfterId: prevSiblingId,
          node: cloneNode(node),
        });
      }
      // Do not walk children of a brand-new subtree separately; entire subtree is in addedNodes
      return;
    }

    const fieldPatch = diffSingleNodeFields(refNode, node);
    if (fieldPatch) {
      nodeOverrides[node.id] = fieldPatch;
    }

    let prevId: string | undefined;
    for (const ch of node.children) {
      walkEdited(ch, node.id, prevId);
      prevId = ch.id;
    }
  };

  walkEdited(editedTree, null);

  return {
    nodeOverrides,
    addedNodes,
    removedNodeIds,
  };
}

export function applySparseTreePatch(
  baseTree: AnimalNode,
  patch: TreeNodeOverridePatch
): AnimalNode {
  const removedSet = new Set(patch.removedNodeIds ?? []);
  const addedByParent = new Map<string, AddedNodePatch[]>();
  for (const item of patch.addedNodes ?? []) {
    const list = addedByParent.get(item.parentId);
    if (list) list.push(item);
    else addedByParent.set(item.parentId, [item]);
  }

  const applyToNode = (node: AnimalNode): AnimalNode => {
    const ov = patch.nodeOverrides?.[node.id];
    let next: AnimalNode = {
      ...node,
      position: [...node.position],
      rotation: [...node.rotation],
      scale: [...node.scale],
      placer: {
        ...node.placer,
        anchorNormal: [...node.placer.anchorNormal],
      },
      patternParams: node.patternParams ? { ...node.patternParams } : undefined,
      furParams: node.furParams ? { ...node.furParams } : undefined,
      furStrokeParams: node.furStrokeParams
        ? {
            ...node.furStrokeParams,
            rayDir: [...node.furStrokeParams.rayDir],
            sweepDir: [...node.furStrokeParams.sweepDir],
            anchorOffset: node.furStrokeParams.anchorOffset
              ? [...node.furStrokeParams.anchorOffset]
              : undefined,
            endSweepDir: node.furStrokeParams.endSweepDir
              ? [...node.furStrokeParams.endSweepDir]
              : undefined,
          }
        : undefined,
      collapsedChildOffset: node.collapsedChildOffset
        ? [...node.collapsedChildOffset]
        : undefined,
      children: node.children
        .filter((ch) => !removedSet.has(ch.id))
        .map(applyToNode),
    };

    if (ov) {
      if (ov.name !== undefined) next.name = ov.name;
      if (ov.role !== undefined) next.role = ov.role;
      if (ov.shape !== undefined) next.shape = ov.shape;
      if (ov.op !== undefined) next.op = ov.op;
      if (ov.enabled !== undefined) next.enabled = ov.enabled;
      if (ov.mirrorX !== undefined) next.mirrorX = ov.mirrorX;
      if (ov.blend !== undefined) next.blend = ov.blend;
      if (ov.color !== undefined) next.color = ov.color;
      if (ov.roughness !== undefined) next.roughness = ov.roughness;
      if (ov.position !== undefined) next.position = applyVec3Patch(next.position, ov.position);
      if (ov.rotation !== undefined) next.rotation = applyVec3Patch(next.rotation, ov.rotation);
      if (ov.scale !== undefined) next.scale = applyVec3Patch(next.scale, ov.scale);
      if (ov.taper !== undefined) next.taper = ov.taper;
      if (ov.bend !== undefined) next.bend = ov.bend;

      const styleKeys: Array<
        'hornStyle' | 'hoofStyle' | 'crestStyle' | 'earStyle' | 'nostrilStyle' | 'tailStyle' | 'antlerStyle'
      > = ['hornStyle', 'hoofStyle', 'crestStyle', 'earStyle', 'nostrilStyle', 'tailStyle', 'antlerStyle'];
      for (const k of styleKeys) {
        const val = ov[k];
        if (val === null) {
          delete (next as unknown as Record<string, unknown>)[k];
        } else if (val !== undefined) {
          (next as unknown as Record<string, unknown>)[k] = val;
        }
      }

      if (ov.placer) {
        next.placer = applyPlacerPatch(next.placer, ov.placer);
      }
      if (ov.patternParams) {
        next.patternParams = {
          softness: 0.04,
          frequency: 6,
          contrast: 0.8,
          angle: 0,
          ...(next.patternParams ?? {}),
          ...ov.patternParams,
        };
      }
      if (ov.furParams) {
        next.furParams = applyFurParamsPatch(next.furParams, ov.furParams);
      }
      if (ov.furStrokeParams) {
        next.furStrokeParams = applyFurStrokeParamsPatch(
          next.furStrokeParams,
          ov.furStrokeParams
        );
      }
      if (ov.bodyCurve === null) {
        delete next.bodyCurve;
      } else if (ov.bodyCurve !== undefined) {
        next.bodyCurve = applyBodyCurvePatch(next.bodyCurve, ov.bodyCurve);
      }
      if (ov.collapsedChildOffset === null) {
        delete next.collapsedChildOffset;
      } else if (ov.collapsedChildOffset !== undefined) {
        next.collapsedChildOffset = applyVec3Patch(
          next.collapsedChildOffset ?? [0, 0, 0],
          ov.collapsedChildOffset
        );
      }
    }

    const toAdd = addedByParent.get(node.id);
    if (toAdd && toAdd.length > 0) {
      const existingIds = new Set(next.children.map((c) => c.id));
      for (const item of toAdd) {
        if (existingIds.has(item.node.id)) continue;
        const inserted = applyToNode(cloneNode(item.node));
        if (item.insertAfterId) {
          const idx = next.children.findIndex((c) => c.id === item.insertAfterId);
          if (idx >= 0) {
            next.children.splice(idx + 1, 0, inserted);
            existingIds.add(item.node.id);
            continue;
          }
        }
        next.children.push(inserted);
        existingIds.add(item.node.id);
      }
    }

    return next;
  };

  return applyToNode(baseTree);
}

// ============================================================================
// Exact Variant Inversion (Variant Tree -> Pre-Variant Space)
// ============================================================================

function getBaseUniformScale(variant: AnimalVariantId): number {
  if (variant === 'male') return 1.04;
  if (variant === 'female') return 1.0;
  if (variant === 'babyMale') return 0.68;
  return 0.66;
}

function getHeadScaleMult(variant: AnimalVariantId): Vec3 {
  if (variant === 'male') return [1.05, 1.03, 1.02];
  if (variant === 'female') return [0.98, 0.99, 0.99];
  if (variant === 'babyMale') return [1.26, 1.24, 1.22];
  return [1.24, 1.24, 1.2];
}

function invertScalar(
  editedVal: number,
  rvVal: number | undefined,
  rhVal: number | undefined,
  fallbackScale: number
): number {
  if (rvVal !== undefined && rhVal !== undefined) {
    if (approxEq(editedVal, rvVal)) return rhVal;
    if (Math.abs(rhVal) > 1e-6 && Math.abs(rvVal) > 1e-6) {
      return editedVal / (rvVal / rhVal);
    }
  }
  const safeScale = Math.abs(fallbackScale) > 1e-6 ? fallbackScale : 1;
  return editedVal / safeScale;
}

function invertVec3(
  edited: Vec3,
  rv: Vec3 | undefined,
  rh: Vec3 | undefined,
  fallbackScale: Vec3
): Vec3 {
  return [
    invertScalar(edited[0], rv?.[0], rh?.[0], fallbackScale[0]),
    invertScalar(edited[1], rv?.[1], rh?.[1], fallbackScale[1]),
    invertScalar(edited[2], rv?.[2], rh?.[2], fallbackScale[2]),
  ];
}

function areNodesEquivalent(a: AnimalNode, b: AnimalNode): boolean {
  return (
    diffSingleNodeFields(a, b) === null &&
    a.children.length === b.children.length &&
    a.children.every((ch, idx) => areNodesEquivalent(ch, b.children[idx]))
  );
}

export function reconstructPreVariantTree(
  editedVariantTree: AnimalNode,
  refVariantTree: AnimalNode,
  refHybridTree: AnimalNode,
  variant: AnimalVariantId
): AnimalNode {
  const rvMap = collectNodeMap(refVariantTree);
  const rhMap = collectNodeMap(refHybridTree);
  const baseScale = getBaseUniformScale(variant);
  const headMult = getHeadScaleMult(variant);

  const walk = (node: AnimalNode, inHead: boolean, inSnout: boolean): AnimalNode => {
    const rv = rvMap.get(node.id);
    const rh = rhMap.get(node.id);

    const isHead = node.id === 'head';
    const isSnout = node.id === 'snout';
    const isRoot = node.role === 'root';

    let fallbackPosScale: Vec3 = isRoot
      ? [1, 1, 1]
      : inHead
        ? [
            baseScale * headMult[0],
            baseScale * headMult[1],
            baseScale * headMult[2],
          ]
        : [baseScale, baseScale, baseScale];
    let fallbackGeomScale: Vec3 = isRoot
      ? [1, 1, 1]
      : isHead || inHead
        ? [
            baseScale * headMult[0],
            baseScale * headMult[1],
            baseScale * headMult[2],
          ]
        : [baseScale, baseScale, baseScale];

    if (inSnout && (variant === 'babyMale' || variant === 'babyFemale')) {
      fallbackPosScale = [
        fallbackPosScale[0] * 0.96,
        fallbackPosScale[1] * 0.94,
        fallbackPosScale[2] * 0.88,
      ];
      fallbackGeomScale = [
        fallbackGeomScale[0] * 0.96,
        fallbackGeomScale[1] * 0.94,
        fallbackGeomScale[2] * 0.88,
      ];
    }

    const avgFallbackGeom =
      (fallbackGeomScale[0] + fallbackGeomScale[1] + fallbackGeomScale[2]) / 3;

    const position = invertVec3(node.position, rv?.position, rh?.position, fallbackPosScale);
    const scale = invertVec3(node.scale, rv?.scale, rh?.scale, fallbackGeomScale);
    const blend = invertScalar(
      node.blend,
      rv?.blend,
      rh?.blend,
      isRoot ? 1 : avgFallbackGeom
    );
    const normalOffset = invertScalar(
      node.placer.normalOffset,
      rv?.placer.normalOffset,
      rh?.placer.normalOffset,
      isRoot ? 1 : baseScale
    );

    let taper = node.taper;
    if (rv && rh) {
      if (approxEq(node.taper, rv.taper)) {
        taper = rh.taper;
      } else if (node.id === 'body' && variant === 'male') {
        taper = node.taper - (rv.taper - rh.taper);
      } else if (Math.abs(rh.taper) > 1e-6 && Math.abs(rv.taper) > 1e-6) {
        taper = node.taper / (rv.taper / rh.taper);
      }
    }

    let enabled = node.enabled;
    if (node.id === 'udder' && rv && rh && node.enabled === rv.enabled) {
      enabled = rh.enabled;
    }

    let collapsedChildOffset = node.collapsedChildOffset
      ? invertVec3(
          node.collapsedChildOffset,
          rv?.collapsedChildOffset,
          rh?.collapsedChildOffset,
          [baseScale, baseScale, baseScale]
        )
      : undefined;

    let furParams = node.furParams ? { ...node.furParams } : undefined;
    if (furParams) {
      furParams.length = invertScalar(
        furParams.length,
        rv?.furParams?.length,
        rh?.furParams?.length,
        baseScale
      );
      if (rv?.furParams && rh?.furParams) {
        furParams.bangsLength = invertScalar(
          furParams.bangsLength,
          rv.furParams.bangsLength,
          rh.furParams.bangsLength,
          1
        );
        furParams.skirtLength = invertScalar(
          furParams.skirtLength,
          rv.furParams.skirtLength,
          rh.furParams.skirtLength,
          1
        );
      }
    }

    const nextChildren: AnimalNode[] = [];
    for (const ch of node.children) {
      // Skip auto-generated udder if it wasn't in pre-variant tree and user didn't edit it
      if (ch.id === 'udder' && !rhMap.has('udder')) {
        const rvUdder = rvMap.get('udder');
        if (rvUdder && areNodesEquivalent(ch, rvUdder)) {
          continue;
        }
      }
      nextChildren.push(walk(ch, inHead || isHead, inSnout || isSnout));
    }

    return {
      ...cloneNode(node),
      enabled,
      position,
      scale,
      blend,
      taper,
      collapsedChildOffset,
      placer: {
        ...node.placer,
        normalOffset,
        anchorNormal: [...node.placer.anchorNormal],
      },
      furParams,
      children: nextChildren,
    };
  };

  return walk(editedVariantTree, false, false);
}

// ============================================================================
// Special Overrides Registry & Tree Resolution
// ============================================================================

export function makeTierSpecialId(presetId: string, hybridId: string): string {
  return `${presetId}::tier::${hybridId || 'tier1'}`;
}

export function makeVariantSpecialId(
  presetId: string,
  hybridId: string,
  variant: AnimalVariantId
): string {
  return `${presetId}::variant::${hybridId || 'tier1'}::${variant}`;
}

export function makeCustomSpecialId(presetId: string, name: string): string {
  const slug =
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 28) || 'special';
  return `${presetId}::custom::${slug}-${Date.now().toString(36)}`;
}

export function getAllSpecialOverrides(): SpecialOverrideEntry[] {
  return specialEntries;
}

export function getSpecialOverridesForPreset(presetId: string): SpecialOverrideEntry[] {
  return specialEntries.filter((e) => e.presetId === presetId);
}

export function getCustomSpecialsForPreset(presetId: string): SpecialOverrideEntry[] {
  return specialEntries.filter((e) => e.presetId === presetId && e.kind === 'custom');
}

export function getSpecialOverrideById(id: string | undefined): SpecialOverrideEntry | null {
  if (!id) return null;
  return specialEntries.find((e) => e.id === id) ?? null;
}

export function getActiveAutoSpecialsForSelection(
  presetId: string,
  hybridId: string,
  variant: AnimalVariantId
): {
  tierSpecial: SpecialOverrideEntry | null;
  variantSpecial: SpecialOverrideEntry | null;
} {
  const tierSpecial =
    specialEntries.find(
      (e) => e.id === makeTierSpecialId(presetId, hybridId) && e.kind === 'tier'
    ) ?? null;
  const variantSpecial =
    specialEntries.find(
      (e) =>
        e.id === makeVariantSpecialId(presetId, hybridId, variant) &&
        e.kind === 'variant'
    ) ?? null;
  return { tierSpecial, variantSpecial };
}

export function buildResolvedAnimalTree(params: {
  presetId: string;
  hybridId: string;
  variant: AnimalVariantId;
  specialId?: string;
  excludeSpecialId?: string;
}): AnimalNode {
  const { presetId, hybridId, variant, specialId, excludeSpecialId } = params;
  const { meta, tree: baseTree } = createPresetTree(presetId);

  let tree = applyAnimalHybrid(baseTree, hybridId, presetId, {
    skipTier1PartRules: meta.overrideTier1PartRules,
  });

  const { tierSpecial, variantSpecial } = getActiveAutoSpecialsForSelection(
    presetId,
    hybridId,
    variant
  );
  const customSpecial =
    specialId && specialId !== excludeSpecialId
      ? getSpecialOverrideById(specialId)
      : null;

  if (tierSpecial && tierSpecial.id !== excludeSpecialId) {
    tree = applySparseTreePatch(tree, tierSpecial.patch);
  }
  if (
    customSpecial &&
    customSpecial.presetId === presetId &&
    customSpecial.variant === 'all'
  ) {
    tree = applySparseTreePatch(tree, customSpecial.patch);
  }

  tree = applyAnimalVariant(tree, variant, presetId);

  if (variantSpecial && variantSpecial.id !== excludeSpecialId) {
    tree = applySparseTreePatch(tree, variantSpecial.patch);
  }
  if (
    customSpecial &&
    customSpecial.presetId === presetId &&
    customSpecial.variant !== 'all'
  ) {
    tree = applySparseTreePatch(tree, customSpecial.patch);
  }

  return tree;
}

export function computeBasePresetUpdateTree(params: {
  presetId: string;
  hybridId: string;
  variant: AnimalVariantId;
  specialId?: string;
  editedVariantTree: AnimalNode;
}): {
  nextBaseTree: AnimalNode;
  overrideTier1PartRules: boolean;
} {
  const { presetId, hybridId, variant, specialId, editedVariantTree } = params;
  const { meta, tree: oldBaseTree } = createPresetTree(presetId);

  const refHybridTree = applyAnimalHybrid(oldBaseTree, hybridId, presetId, {
    skipTier1PartRules: meta.overrideTier1PartRules,
  });

  // Reference tree representing what was on screen before user's current edits
  const refVariantTree = buildResolvedAnimalTree({
    presetId,
    hybridId,
    variant,
    specialId,
  });

  // Also compute the pre-variant reference including any tier/custom-all specials
  let refPreVariantTree = cloneNode(refHybridTree);
  const { tierSpecial } = getActiveAutoSpecialsForSelection(
    presetId,
    hybridId,
    variant
  );
  const customSpecial = specialId ? getSpecialOverrideById(specialId) : null;
  if (tierSpecial) refPreVariantTree = applySparseTreePatch(refPreVariantTree, tierSpecial.patch);
  if (customSpecial && customSpecial.presetId === presetId && customSpecial.variant === 'all') {
    refPreVariantTree = applySparseTreePatch(refPreVariantTree, customSpecial.patch);
  }

  const reconstructedPreVariant = reconstructPreVariantTree(
    editedVariantTree,
    refVariantTree,
    refPreVariantTree,
    variant
  );

  // If editing clean Tier 1 (no specials/hybrid layers), the reconstructed tree IS the full new base tree!
  if (
    (!hybridId || hybridId === 'tier1') &&
    !tierSpecial &&
    !customSpecial &&
    !specialEntries.some(
      (e) => e.id === makeVariantSpecialId(presetId, hybridId, variant)
    )
  ) {
    return {
      nextBaseTree: reconstructedPreVariant,
      overrideTier1PartRules: true,
    };
  }

  // Otherwise, extract ONLY the user's changes relative to refPreVariantTree and apply them onto oldBaseTree
  const userDeltaPatch = computeSparseTreePatch(
    refPreVariantTree,
    reconstructedPreVariant
  );
  const isTier1 = !hybridId || hybridId === 'tier1';
  const baseForDelta =
    isTier1 && !meta.overrideTier1PartRules
      ? applyAnimalHybrid(oldBaseTree, 'tier1', presetId)
      : oldBaseTree;
  const nextBaseTree = applySparseTreePatch(baseForDelta, userDeltaPatch);
  return {
    nextBaseTree,
    overrideTier1PartRules: isTier1 ? true : Boolean(meta.overrideTier1PartRules),
  };
}

export function computeSpecialOverridePatch(params: {
  presetId: string;
  hybridId: string;
  variant: AnimalVariantId;
  activeSpecialId?: string;
  targetKind: SpecialKind;
  targetSpecialId: string;
  editedVariantTree: AnimalNode;
}): {
  patch: TreeNodeOverridePatch;
  refTree: AnimalNode;
  targetTree: AnimalNode;
} {
  const {
    presetId,
    hybridId,
    variant,
    activeSpecialId,
    targetKind,
    targetSpecialId,
    editedVariantTree,
  } = params;
  const { meta, tree: baseTree } = createPresetTree(presetId);

  if (targetKind === 'tier') {
    // Target operates in pre-variant space (auto-adapts to Betina/Jantan/Anak)
    const refPreVariant = applyAnimalHybrid(baseTree, hybridId, presetId, {
      skipTier1PartRules: meta.overrideTier1PartRules,
    });
    const refVariantWithoutTarget = buildResolvedAnimalTree({
      presetId,
      hybridId,
      variant,
      specialId: activeSpecialId,
      excludeSpecialId: targetSpecialId,
    });
    const reconstructedPreVariant = reconstructPreVariantTree(
      editedVariantTree,
      refVariantWithoutTarget,
      refPreVariant,
      variant
    );
    const patch = computeSparseTreePatch(refPreVariant, reconstructedPreVariant);
    return { patch, refTree: refPreVariant, targetTree: reconstructedPreVariant };
  }

  // Variant-specific or exact custom override operates in post-variant space
  const refVariantWithoutTarget = buildResolvedAnimalTree({
    presetId,
    hybridId,
    variant,
    specialId: activeSpecialId,
    excludeSpecialId: targetSpecialId,
  });
  const patch = computeSparseTreePatch(refVariantWithoutTarget, editedVariantTree);
  return { patch, refTree: refVariantWithoutTarget, targetTree: editedVariantTree };
}

export function computeCustomSpecialPatch(params: {
  presetId: string;
  hybridId: string;
  variant: AnimalVariantId;
  applyToAllGenders: boolean;
  activeSpecialId?: string;
  targetSpecialId: string;
  editedVariantTree: AnimalNode;
}): {
  patch: TreeNodeOverridePatch;
  refTree: AnimalNode;
  targetTree: AnimalNode;
} {
  const {
    presetId,
    hybridId,
    variant,
    applyToAllGenders,
    activeSpecialId,
    targetSpecialId,
    editedVariantTree,
  } = params;
  const { meta, tree: baseTree } = createPresetTree(presetId);

  if (applyToAllGenders) {
    let refPreVariant = applyAnimalHybrid(baseTree, hybridId, presetId, {
      skipTier1PartRules: meta.overrideTier1PartRules,
    });
    const { tierSpecial } = getActiveAutoSpecialsForSelection(
      presetId,
      hybridId,
      variant
    );
    if (tierSpecial && tierSpecial.id !== targetSpecialId) {
      refPreVariant = applySparseTreePatch(refPreVariant, tierSpecial.patch);
    }
    const refVariantWithoutTarget = buildResolvedAnimalTree({
      presetId,
      hybridId,
      variant,
      specialId: activeSpecialId,
      excludeSpecialId: targetSpecialId,
    });
    const reconstructedPreVariant = reconstructPreVariantTree(
      editedVariantTree,
      refVariantWithoutTarget,
      refPreVariant,
      variant
    );
    const patch = computeSparseTreePatch(refPreVariant, reconstructedPreVariant);
    return { patch, refTree: refPreVariant, targetTree: reconstructedPreVariant };
  }

  const refVariantWithoutTarget = buildResolvedAnimalTree({
    presetId,
    hybridId,
    variant,
    specialId: activeSpecialId,
    excludeSpecialId: targetSpecialId,
  });
  const patch = computeSparseTreePatch(refVariantWithoutTarget, editedVariantTree);
  return { patch, refTree: refVariantWithoutTarget, targetTree: editedVariantTree };
}

const FIELD_LABELS: Record<string, string> = {
  name: 'Nama',
  role: 'Role',
  shape: 'Bentuk',
  op: 'Operasi SDF',
  enabled: 'Tampil/Sembunyi',
  mirrorX: 'Mirror X',
  blend: 'Blend',
  color: 'Warna',
  roughness: 'Kekasaran',
  position: 'Posisi',
  rotation: 'Rotasi',
  scale: 'Ukuran',
  taper: 'Taper',
  bend: 'Kelengkungan',
  hornStyle: 'Gaya Tanduk',
  hoofStyle: 'Gaya Kuku',
  crestStyle: 'Gaya Jambul',
  earStyle: 'Gaya Telinga',
  nostrilStyle: 'Gaya Hidung',
  tailStyle: 'Bentuk Ekor',
  antlerStyle: 'Gaya Rusa',
  placer: 'Placer',
  patternParams: 'Pola Totol/Belang',
  furParams: 'Parameter Bulu',
  furStrokeParams: 'Goresan Bulu',
  bodyCurve: 'Lengkungan Badan',
  collapsedChildOffset: 'Offset Leher Ringkas',
};

export function summarizePatch(
  patch: TreeNodeOverridePatch,
  refTree: AnimalNode,
  editedTree: AnimalNode
): PatchSummary {
  const refMap = collectNodeMap(refTree);
  const editedMap = collectNodeMap(editedTree);

  const modifiedNodes: PatchSummaryItem[] = [];
  let totalFieldOverrides = 0;

  for (const [nodeId, fieldPatch] of Object.entries(patch.nodeOverrides)) {
    const node = editedMap.get(nodeId) ?? refMap.get(nodeId);
    const fields = Object.keys(fieldPatch).map((k) => FIELD_LABELS[k] ?? k);
    totalFieldOverrides += fields.length;
    modifiedNodes.push({
      nodeId,
      nodeName: node?.name ?? nodeId,
      fields,
    });
  }

  const addedNodes = patch.addedNodes.map((a) => ({
    id: a.node.id,
    name: a.node.name,
    parentId: a.parentId,
  }));

  const removedNodes = patch.removedNodeIds.map((id) => ({
    id,
    name: refMap.get(id)?.name ?? id,
  }));

  return {
    totalModifiedNodes: modifiedNodes.length,
    totalFieldOverrides,
    modifiedNodes,
    addedNodes,
    removedNodes,
    isEmpty:
      modifiedNodes.length === 0 &&
      addedNodes.length === 0 &&
      removedNodes.length === 0,
  };
}

// ============================================================================
// Disk & Fallback Persistence
// ============================================================================

function writeLocalBaseFallback(
  presetId: string,
  tree: AnimalNode,
  overrideTier1PartRules: boolean
) {
  try {
    const raw = localStorage.getItem(LS_BASE_PRESETS_KEY);
    const map = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
    map[presetId] = { tree, overrideTier1PartRules };
    localStorage.setItem(LS_BASE_PRESETS_KEY, JSON.stringify(map));
  } catch {
    // ignore storage quota errors
  }
}

function clearLocalBaseFallback(presetId: string) {
  try {
    const raw = localStorage.getItem(LS_BASE_PRESETS_KEY);
    if (!raw) return;
    const map = JSON.parse(raw) as Record<string, unknown>;
    if (presetId in map) {
      delete map[presetId];
      localStorage.setItem(LS_BASE_PRESETS_KEY, JSON.stringify(map));
    }
  } catch {
    // ignore
  }
}

function writeLocalSpecialsFallback(entries: SpecialOverrideEntry[]) {
  try {
    localStorage.setItem(LS_SPECIALS_KEY, JSON.stringify(entries));
  } catch {
    // ignore
  }
}

function clearLocalSpecialsFallback() {
  try {
    localStorage.removeItem(LS_SPECIALS_KEY);
  } catch {
    // ignore
  }
}

function readLocalFallbackIntoStore(): boolean {
  let updated = false;
  try {
    const rawBase = localStorage.getItem(LS_BASE_PRESETS_KEY);
    if (rawBase) {
      const map = JSON.parse(rawBase) as Record<string, unknown>;
      if (hydratePresetsFromSnapshot(map)) updated = true;
    }
    const rawSpecials = localStorage.getItem(LS_SPECIALS_KEY);
    if (rawSpecials) {
      const parsed = JSON.parse(rawSpecials) as SpecialOverrideEntry[];
      if (Array.isArray(parsed)) {
        specialEntries = parsed;
        bumpPresetDataRevision();
        updated = true;
      }
    }
  } catch {
    // ignore
  }
  return updated;
}

export function buildPresetFileObject(
  presetId: string,
  tree?: AnimalNode,
  overrideTier1PartRules?: boolean
): AnimalPresetFile {
  const base = createPresetTree(presetId);
  const resolvedTree = tree ?? base.tree;
  const resolvedOverride =
    overrideTier1PartRules !== undefined
      ? overrideTier1PartRules
      : Boolean(base.meta.overrideTier1PartRules);
  const out: AnimalPresetFile = {
    id: base.meta.id,
    category: base.meta.category,
    label: base.meta.label,
    subtitle: base.meta.subtitle,
    defaultSelectedId: base.meta.defaultSelectedId,
    tree: resolvedTree,
  };
  if (resolvedOverride) {
    out.overrideTier1PartRules = true;
  }
  return out;
}

export function serializePresetJson(
  presetId: string,
  tree?: AnimalNode,
  overrideTier1PartRules?: boolean
): string {
  return JSON.stringify(
    buildPresetFileObject(presetId, tree, overrideTier1PartRules),
    null,
    2
  ) + '\n';
}

export function serializeSpecialOverridesJson(): string {
  return JSON.stringify({ version: 1, entries: specialEntries }, null, 2) + '\n';
}

export async function hydrateFromNativeStorage(): Promise<{
  hydrated: boolean;
  storageDir?: string;
}> {
  try {
    const res = await fetch(`${NATIVE_GL_BASE_URL}/storage/snapshot`, {
      cache: 'no-store',
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as {
      ok?: boolean;
      storageDir?: string;
      presets?: Record<string, unknown>;
      specialFile?: { entries?: SpecialOverrideEntry[] } | null;
    };
    if (!data.ok) return { hydrated: false };
    let updated = false;
    if (data.presets && hydratePresetsFromSnapshot(data.presets)) {
      updated = true;
    }
    if (data.specialFile && Array.isArray(data.specialFile.entries)) {
      specialEntries = data.specialFile.entries;
      bumpPresetDataRevision();
      updated = true;
    }
    return { hydrated: updated, storageDir: data.storageDir };
  } catch {
    return { hydrated: false };
  }
}

export async function hydratePersistedPresetsFromServer(): Promise<boolean> {
  // 1. Try Vite/Express dev server
  try {
    const res = await fetch('/api/presets/snapshot', { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as {
      presets?: Record<string, unknown>;
      specials?: SpecialOverrideEntry[];
    };
    let updated = false;
    if (data.presets && hydratePresetsFromSnapshot(data.presets)) {
      updated = true;
    }
    if (Array.isArray(data.specials)) {
      specialEntries = data.specials;
      bumpPresetDataRevision();
      updated = true;
    }
    return updated;
  } catch {
    // 2. Try native C++ .exe sidecar disk storage (Documents\WhimsySculpt\json)
    const nativeRes = await hydrateFromNativeStorage();
    if (nativeRes.hydrated) {
      return true;
    }
    // 3. Fallback to localStorage if neither backend nor native disk storage exists yet
    return readLocalFallbackIntoStore();
  }
}

async function savePresetToNativeSidecar(params: {
  presetId: string;
  tree: AnimalNode;
  overrideTier1PartRules: boolean;
}): Promise<{ ok: boolean; filePath?: string }> {
  try {
    const payloadObj = buildPresetFileObject(
      params.presetId,
      params.tree,
      params.overrideTier1PartRules
    );
    const category = encodeURIComponent(payloadObj.category || 'lainnya');
    const id = encodeURIComponent(payloadObj.id || params.presetId);
    const res = await fetch(
      `${NATIVE_GL_BASE_URL}/storage/save-preset?category=${category}&id=${id}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payloadObj, null, 2) + '\n',
      }
    );
    if (!res.ok) return { ok: false };
    const data = (await res.json()) as { ok?: boolean; filePath?: string };
    return { ok: Boolean(data.ok), filePath: data.filePath };
  } catch {
    return { ok: false };
  }
}

async function saveSpecialsToNativeSidecar(): Promise<{
  ok: boolean;
  filePath?: string;
}> {
  try {
    const res = await fetch(`${NATIVE_GL_BASE_URL}/storage/save-specials`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: serializeSpecialOverridesJson(),
    });
    if (!res.ok) return { ok: false };
    const data = (await res.json()) as { ok?: boolean; filePath?: string };
    return { ok: Boolean(data.ok), filePath: data.filePath };
  } catch {
    return { ok: false };
  }
}

export async function saveBasePresetPermanent(params: {
  presetId: string;
  tree: AnimalNode;
  overrideTier1PartRules: boolean;
}): Promise<{ persistedToDisk: boolean; filePath?: string }> {
  const { presetId, tree, overrideTier1PartRules } = params;
  updateBasePresetInStore(presetId, tree, overrideTier1PartRules);

  try {
    const res = await fetch('/api/presets/update-base', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ presetId, tree, overrideTier1PartRules }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as { ok?: boolean; filePath?: string };
    clearLocalBaseFallback(presetId);
    return { persistedToDisk: true, filePath: data.filePath };
  } catch {
    const nativeSave = await savePresetToNativeSidecar({
      presetId,
      tree,
      overrideTier1PartRules,
    });
    if (nativeSave.ok) {
      clearLocalBaseFallback(presetId);
      return { persistedToDisk: true, filePath: nativeSave.filePath };
    }
    writeLocalBaseFallback(presetId, tree, overrideTier1PartRules);
    return { persistedToDisk: false };
  }
}

export async function saveSpecialOverridePermanent(
  entry: SpecialOverrideEntry
): Promise<{ persistedToDisk: boolean; filePath?: string }> {
  const idx = specialEntries.findIndex((e) => e.id === entry.id);
  const cloned = JSON.parse(JSON.stringify(entry)) as SpecialOverrideEntry;
  if (idx >= 0) {
    specialEntries[idx] = cloned;
  } else {
    specialEntries.push(cloned);
  }
  bumpPresetDataRevision();

  try {
    const res = await fetch('/api/specials/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entry: cloned }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as { entries?: SpecialOverrideEntry[] };
    if (Array.isArray(data.entries)) {
      specialEntries = data.entries;
      bumpPresetDataRevision();
    }
    clearLocalSpecialsFallback();
    return { persistedToDisk: true, filePath: 'src/data/specialOverrides.json' };
  } catch {
    const nativeSave = await saveSpecialsToNativeSidecar();
    if (nativeSave.ok) {
      clearLocalSpecialsFallback();
      return { persistedToDisk: true, filePath: nativeSave.filePath };
    }
    writeLocalSpecialsFallback(specialEntries);
    return { persistedToDisk: false };
  }
}

export async function deleteSpecialOverridePermanent(
  id: string
): Promise<{ persistedToDisk: boolean; filePath?: string }> {
  specialEntries = specialEntries.filter((e) => e.id !== id);
  bumpPresetDataRevision();

  try {
    const res = await fetch('/api/specials/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = (await res.json()) as { entries?: SpecialOverrideEntry[] };
    if (Array.isArray(data.entries)) {
      specialEntries = data.entries;
      bumpPresetDataRevision();
    }
    clearLocalSpecialsFallback();
    return { persistedToDisk: true, filePath: 'src/data/specialOverrides.json' };
  } catch {
    const nativeSave = await saveSpecialsToNativeSidecar();
    if (nativeSave.ok) {
      clearLocalSpecialsFallback();
      return { persistedToDisk: true, filePath: nativeSave.filePath };
    }
    writeLocalSpecialsFallback(specialEntries);
    return { persistedToDisk: false };
  }
}

export async function importPresetOrSpecialJson(
  rawText: string,
  fallbackPresetId: string
): Promise<
  | { kind: 'preset'; presetId: string; persistedToDisk: boolean; filePath?: string }
  | { kind: 'specials'; count: number; persistedToDisk: boolean; filePath?: string }
> {
  const parsed = JSON.parse(rawText) as Record<string, unknown>;
  if (Array.isArray(parsed.entries)) {
    const incoming = parsed.entries as SpecialOverrideEntry[];
    specialEntries = JSON.parse(JSON.stringify(incoming)) as SpecialOverrideEntry[];
    bumpPresetDataRevision();
    let persisted = false;
    let filePath: string | undefined;
    // Try Express server entry-by-entry if available
    try {
      for (const entry of specialEntries) {
        const res = await fetch('/api/specials/save', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ entry }),
        });
        if (!res.ok) throw new Error('HTTP');
      }
      persisted = true;
      filePath = 'src/data/specialOverrides.json';
      clearLocalSpecialsFallback();
    } catch {
      const nativeSave = await saveSpecialsToNativeSidecar();
      if (nativeSave.ok) {
        persisted = true;
        filePath = nativeSave.filePath;
        clearLocalSpecialsFallback();
      } else {
        writeLocalSpecialsFallback(specialEntries);
      }
    }
    return {
      kind: 'specials',
      count: specialEntries.length,
      persistedToDisk: persisted,
      filePath,
    };
  }

  const targetPresetId =
    typeof parsed.id === 'string' && parsed.id.trim()
      ? parsed.id.trim()
      : fallbackPresetId;
  const candidateTree =
    parsed.tree && typeof parsed.tree === 'object'
      ? (parsed.tree as AnimalNode)
      : typeof parsed.id === 'string' && Array.isArray(parsed.children)
      ? (parsed as unknown as AnimalNode)
      : null;

  if (!candidateTree || !Array.isArray(candidateTree.children)) {
    throw new Error('File JSON tidak cocok dengan format preset hewan atau specialOverrides.json.');
  }

  const res = await saveBasePresetPermanent({
    presetId: targetPresetId,
    tree: candidateTree,
    overrideTier1PartRules: Boolean(parsed.overrideTier1PartRules),
  });
  return {
    kind: 'preset',
    presetId: targetPresetId,
    persistedToDisk: res.persistedToDisk,
    filePath: res.filePath,
  };
}
