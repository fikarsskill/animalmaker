import {
  dot3,
  hexToRgb,
  mat4FromTRS,
  mat4Identity,
  mat4Invert,
  mat4Multiply,
  normalize3,
  quatRotationFromYTo,
  transformDir,
  transformPoint,
} from './math';
import type {
  AnimalNode,
  BodyCurveParams,
  EarStyle,
  FurParams,
  FurStrokeParams,
  HairCrestStyle,
  HoofStyle,
  HornStyle,
  NostrilStyle,
  PlacerTargetMode,
  SdfOp,
  SdfShape,
  TailStyle,
  Vec3,
} from '../types/animal';

export const BONE_BODY = 0;
export const BONE_NECK = 1;
export const BONE_HEAD = 2;
export const BONE_LEG_FL = 3;
export const BONE_LEG_FR = 4;
export const BONE_LEG_BL = 5;
export const BONE_LEG_BR = 6;
export const BONE_TAIL = 7;
export const BONE_EAR_L = 8;
export const BONE_EAR_R = 9;
export const BONE_HUMP = 10;
export const BONE_EYE_L = 11;
export const BONE_EYE_R = 12;
export const BONE_HAPPY_L = 13;
export const BONE_HAPPY_R = 14;
export const BONE_REFUSE_L = 15;
export const BONE_REFUSE_R = 16;

export interface CompiledSdfPrim {
  id: string;
  shape: SdfShape;
  op: SdfOp;
  blend: number;
  taper: number;
  bend: number;
  bodyCurve?: BodyCurveParams;
  scale: Vec3;
  color: Vec3;
  roughness: number;
  invMatrix: Float32Array;
  worldPos: Vec3;
  boundRadius: number;
  boneId: number;
}

export interface CompiledAccessory {
  id: string;
  shape: AnimalNode['shape'];
  worldMatrix: Float32Array;
  color: Vec3;
  roughness: number;
  taper: number;
  bend: number;
  flushToSurface: boolean;
  normalOffset: number;
  targetMode: PlacerTargetMode;
  boneId: number;
  mirrorSign?: 1 | -1;
  hornStyle?: HornStyle;
  hoofStyle?: HoofStyle;
  crestStyle?: HairCrestStyle;
  earStyle?: EarStyle;
  nostrilStyle?: NostrilStyle;
  tailStyle?: TailStyle;
  antlerStyle?: 'ironStag' | 'crystalStag';
}

export interface CompiledSpot {
  id: string;
  worldCenter: Vec3;
  invMatrix: Float32Array;
  color: Vec3;
  softness: number;
}

export interface CompiledStripes {
  enabled: boolean;
  color: Vec3;
  frequency: number;
  contrast: number;
  angle: number;
  invBodyMatrix: Float32Array;
}

export interface CompiledFurStroke {
  id: string;
  name: string;
  color: Vec3;
  roughness: number;
  params: FurStrokeParams;
  sideSign: 1 | -1;
}

export interface CompiledFurCoat {
  enabled: boolean;
  color: Vec3;
  roughness: number;
  params: FurParams;
  bibColor?: Vec3;
  headColor?: Vec3;
  skirtColor?: Vec3;
  legColor?: Vec3;
  strokes: CompiledFurStroke[];
  invHeadMatrix: Float32Array;
  invBodyMatrix: Float32Array;
  headWorldPos: Vec3 | null;
  headScale: Vec3;
  snoutWorldPos: Vec3 | null;
  snoutScale: Vec3;
  eyeWorldPositions: Vec3[];
}

export interface CompiledScene {
  sdfPrims: CompiledSdfPrim[];
  accessories: CompiledAccessory[];
  spots: CompiledSpot[];
  stripes: CompiledStripes;
  furCoat: CompiledFurCoat;
  worldMatrices: Map<string, Float32Array>;
  parentIds: Map<string, string | null>;
  geomParentIds: Map<string, string | null>;
  subtreeIds: Map<string, Set<string>>;
  anchorWorldPos: Map<string, { pos: Vec3; normal: Vec3 }>;
}

function buildNodeLocalMatrix(node: AnimalNode, mirrorSign: 1 | -1): Float32Array {
  const pos: Vec3 = [
    node.position[0] * mirrorSign,
    node.position[1],
    node.position[2],
  ];
  const rot: Vec3 = [
    node.rotation[0],
    mirrorSign === -1 ? -node.rotation[1] : node.rotation[1],
    mirrorSign === -1 ? -node.rotation[2] : node.rotation[2],
  ];

  if (node.placer.enabled && node.placer.alignToNormal) {
    const n: Vec3 = [
      node.placer.anchorNormal[0] * mirrorSign,
      node.placer.anchorNormal[1],
      node.placer.anchorNormal[2],
    ];
    const transMat = mat4FromTRS(pos, [0, 0, 0], [1, 1, 1]);
    const alignMat = quatRotationFromYTo(n);
    const localRotMat = mat4FromTRS([0, 0, 0], rot, [1, 1, 1]);
    return mat4Multiply(transMat, mat4Multiply(alignMat, localRotMat));
  }

  return mat4FromTRS(pos, rot, [1, 1, 1]);
}

export function compileAnimalScene(root: AnimalNode): CompiledScene {
  const sdfPrims: CompiledSdfPrim[] = [];
  const accessories: CompiledAccessory[] = [];
  const spots: CompiledSpot[] = [];
  const worldMatrices = new Map<string, Float32Array>();
  const parentIds = new Map<string, string | null>();
  const geomParentIds = new Map<string, string | null>();
  const subtreeIds = new Map<string, Set<string>>();
  const anchorWorldPos = new Map<string, { pos: Vec3; normal: Vec3 }>();

  let stripes: CompiledStripes = {
    enabled: false,
    color: [0.22, 0.14, 0.09],
    frequency: 6.5,
    contrast: 0.8,
    angle: 12,
    invBodyMatrix: mat4Identity(),
  };

  let bodyWorldMatrix = mat4Identity();
  let headWorldMatrix = mat4Identity();
  let headWorldPos: Vec3 | null = null;
  let headScale: Vec3 = [0.46, 0.44, 0.45];
  let snoutWorldPos: Vec3 | null = null;
  let snoutScale: Vec3 = [0.35, 0.24, 0.25];
  const eyeWorldPositions: Vec3[] = [];

  let furCoat: CompiledFurCoat = {
    enabled: false,
    color: [0.72, 0.36, 0.17],
    roughness: 0.86,
    params: {
      density: 320,
      length: 0.24,
      gravity: 0.76,
      bangsLength: 1.65,
      skirtLength: 1.55,
      tipLightness: 0.26,
      swayAmount: 0.35,
      underbellyFur: true,
    },
    strokes: [],
    invHeadMatrix: mat4Identity(),
    invBodyMatrix: mat4Identity(),
    headWorldPos: null,
    headScale,
    snoutWorldPos: null,
    snoutScale,
    eyeWorldPositions,
  };

  function collectSubtreeIds(node: AnimalNode): Set<string> {
    const set = new Set<string>([node.id]);
    for (const ch of node.children) {
      for (const id of collectSubtreeIds(ch)) {
        set.add(id);
      }
    }
    subtreeIds.set(node.id, set);
    return set;
  }
  collectSubtreeIds(root);

  function resolveNodeBoneId(
    node: AnimalNode,
    inheritedBone: number,
    worldPosX: number
  ): number {
    if (node.id === 'body') return BONE_BODY;
    if (node.id === 'neck') return BONE_NECK;
    if (node.id === 'head') return BONE_HEAD;
    if (node.id === 'legs-front') return worldPosX >= 0 ? BONE_LEG_FL : BONE_LEG_FR;
    if (node.id === 'legs-back') return worldPosX >= 0 ? BONE_LEG_BL : BONE_LEG_BR;
    if (node.id === 'tail' || node.shape === 'tailTip') return BONE_TAIL;
    if (node.shape === 'ear' || node.id === 'ears') {
      return worldPosX >= 0 ? BONE_EAR_L : BONE_EAR_R;
    }
    if (node.shape === 'eye') {
      return worldPosX >= 0 ? BONE_EYE_L : BONE_EYE_R;
    }
    if (node.id === 'mane-top' || node.id === 'mane-side') return BONE_HEAD;
    if (node.id === 'dewlap') return BONE_NECK;
    if (node.id === 'zebu-hump') return BONE_HUMP;
    return inheritedBone;
  }

  function traverse(
    node: AnimalNode,
    parentWorld: Float32Array,
    parentId: string | null,
    geomParentId: string | null,
    parentEnabled: boolean,
    inheritedBone: number
  ) {
    parentIds.set(node.id, parentId);
    geomParentIds.set(node.id, geomParentId);
    const isActive = parentEnabled && node.enabled;

    // If a node like Neck is disabled but has collapsedChildOffset, still shift children
    let effectiveLocal: Float32Array;
    if (!node.enabled && node.collapsedChildOffset) {
      effectiveLocal = mat4FromTRS(node.collapsedChildOffset, [0, 0, 0], [1, 1, 1]);
    } else {
      effectiveLocal = buildNodeLocalMatrix(node, 1);
    }

    const world = mat4Multiply(parentWorld, effectiveLocal);
    worldMatrices.set(node.id, world);

    if (node.id === 'body') {
      bodyWorldMatrix = world;
    } else if (node.id === 'head') {
      headWorldMatrix = world;
      headWorldPos = transformPoint(world, [0, 0, 0]);
      headScale = node.scale;
    } else if (node.id === 'snout') {
      snoutWorldPos = transformPoint(world, [0, 0, 0]);
      snoutScale = node.scale;
    }

    if (node.placer.enabled) {
      const worldPos = transformPoint(world, [0, 0, 0]);
      const worldNormal = normalize3(
        transformDir(parentWorld, node.placer.anchorNormal)
      );
      anchorWorldPos.set(node.id, { pos: worldPos, normal: worldNormal });
    }

    const sides: (1 | -1)[] = node.mirrorX ? [1, -1] : [1];
    // Children inherit transform (for Neck disabled with collapsedChildOffset, head still renders; folders respect node.enabled)
    const childrenActive =
      node.id === 'neck' ? parentEnabled : isActive;

    for (const side of sides) {
      const sideLocal =
        side === 1 ? effectiveLocal : buildNodeLocalMatrix(node, -1);
      const sideWorld = mat4Multiply(parentWorld, sideLocal);
      const sidePos = transformPoint(sideWorld, [0, 0, 0]);
      const sideBoneId = resolveNodeBoneId(node, inheritedBone, sidePos[0]);

      if (isActive) {
        if (node.role === 'sdf') {
          const rx = Math.abs(node.scale[0]);
          const ry = Math.abs(node.scale[1]);
          const rz = Math.abs(node.scale[2]);
          let shapeExtent =
            Math.max(rx, ry, rz) * (1 + Math.abs(node.taper) * 0.22) +
            computeBodyCurveExtent(rx, ry, node.bodyCurve);
          if (node.shape === 'taperedCapsule') {
            const rAvg = (rx + rz) * 0.5;
            shapeExtent =
              ry +
              rAvg * (1 + Math.abs(node.taper) * 0.48) +
              computeBodyCurveExtent(rx, rz, node.bodyCurve);
          }
          const worldMatWithScale = mat4Multiply(
            sideWorld,
            mat4FromTRS([0, 0, 0], [0, 0, 0], [1, 1, 1])
          );
          sdfPrims.push({
            id: node.id,
            shape: node.shape as SdfShape,
            op: node.op,
            blend: node.blend,
            taper: node.taper,
            bend: node.bend,
            bodyCurve: node.bodyCurve,
            scale: node.scale,
            color: hexToRgb(node.color),
            roughness: node.roughness,
            invMatrix: mat4Invert(worldMatWithScale),
            worldPos: sidePos,
            boundRadius: shapeExtent + node.blend + 0.08,
            boneId: sideBoneId,
          });
        } else if (node.role === 'accessory') {
          const scaledWorld = mat4Multiply(
            sideWorld,
            mat4FromTRS([0, 0, 0], [0, 0, 0], node.scale)
          );
          accessories.push({
            id: node.id,
            shape: node.shape,
            worldMatrix: scaledWorld,
            color: hexToRgb(node.color),
            roughness: node.roughness,
            taper: node.taper,
            bend: node.bend,
            flushToSurface:
              node.placer.enabled && (node.placer.flushToSurface ?? false),
            normalOffset: node.placer.normalOffset,
            targetMode: node.placer.targetMode ?? 'parentAndSiblings',
            boneId: sideBoneId,
            mirrorSign: side,
            hornStyle: node.hornStyle,
            hoofStyle: node.hoofStyle,
            crestStyle: node.crestStyle,
            earStyle: node.earStyle,
            nostrilStyle: node.nostrilStyle,
            tailStyle: node.tailStyle,
            antlerStyle: node.antlerStyle,
          });
          if (node.shape === 'eye') {
            eyeWorldPositions.push(sidePos);
          }
        } else if (node.role === 'fur') {
          const fp = node.furParams;
          furCoat = {
            ...furCoat,
            enabled: true,
            color: hexToRgb(node.color),
            roughness: node.roughness,
            bibColor: fp?.bibColor ? hexToRgb(fp.bibColor) : undefined,
            headColor: fp?.headColor ? hexToRgb(fp.headColor) : undefined,
            skirtColor: fp?.skirtColor ? hexToRgb(fp.skirtColor) : undefined,
            legColor: fp?.legColor ? hexToRgb(fp.legColor) : undefined,
            params: {
              seed: fp?.seed ?? 91,
              autoBaseFur: fp?.autoBaseFur ?? true,
              density: fp?.density ?? 320,
              furStyle: fp?.furStyle,
              length: fp?.length ?? 0.24,
              gravity: fp?.gravity ?? 0.76,
              bangsLength: fp?.bangsLength ?? 1.65,
              bangsStyle: fp?.bangsStyle,
              skirtLength: fp?.skirtLength ?? 1.55,
              bibLength: fp?.bibLength,
              bibStyle: fp?.bibStyle,
              tipLightness: fp?.tipLightness ?? 0.26,
              swayAmount: fp?.swayAmount ?? 0.35,
              underbellyFur: fp?.underbellyFur ?? true,
              manualAutoBib: fp?.manualAutoBib,
              manualAutoSkirt: fp?.manualAutoSkirt,
              manualBibLength: fp?.manualBibLength,
              manualBibGravity: fp?.manualBibGravity,
              manualSkirtLength: fp?.manualSkirtLength,
              manualSkirtGravity: fp?.manualSkirtGravity,
              bibColor: fp?.bibColor,
              headColor: fp?.headColor,
              skirtColor: fp?.skirtColor,
              legColor: fp?.legColor,
            },
          };
        } else if (node.role === 'furStroke') {
          const sp = node.furStrokeParams;
          if (sp) {
            furCoat.strokes.push({
              id: node.id,
              name: node.name,
              color: hexToRgb(node.color),
              roughness: node.roughness,
              sideSign: side,
              params: {
                ...sp,
                anchorPoint: sp.anchorPoint
                  ? [sp.anchorPoint[0] * side, sp.anchorPoint[1], sp.anchorPoint[2]]
                  : undefined,
                rayDir: [sp.rayDir[0] * side, sp.rayDir[1], sp.rayDir[2]],
                anchorOffset: sp.anchorOffset
                  ? [sp.anchorOffset[0] * side, sp.anchorOffset[1], sp.anchorOffset[2]]
                  : undefined,
                sweepDir: [sp.sweepDir[0] * side, sp.sweepDir[1], sp.sweepDir[2]],
                endSweepDir: sp.endSweepDir
                  ? [sp.endSweepDir[0] * side, sp.endSweepDir[1], sp.endSweepDir[2]]
                  : undefined,
                curve: sp.curve * side,
              },
            });
          }
        } else if (node.role === 'pattern') {
          if (node.shape === 'spot') {
            const spotWorld = mat4Multiply(
              sideWorld,
              mat4FromTRS([0, 0, 0], [0, 0, 0], node.scale)
            );
            spots.push({
              id: node.id,
              worldCenter: transformPoint(spotWorld, [0, 0, 0]),
              invMatrix: mat4Invert(spotWorld),
              color: hexToRgb(node.color),
              softness: node.patternParams?.softness ?? 0.14,
            });
          } else if (node.shape === 'stripes') {
            stripes = {
              enabled: true,
              color: hexToRgb(node.color),
              frequency: node.patternParams?.frequency ?? 6.5,
              contrast: node.patternParams?.contrast ?? 0.8,
              angle: node.patternParams?.angle ?? 12,
              invBodyMatrix: mat4Invert(bodyWorldMatrix),
            };
          }
        }
      }

      const nextGeomParent =
        node.role === 'folder' ? geomParentId : node.id;

      for (const child of node.children) {
        traverse(child, sideWorld, node.id, nextGeomParent, childrenActive, sideBoneId);
      }
    }
  }

  traverse(root, mat4Identity(), null, null, true, BONE_BODY);
  const invBody = mat4Invert(bodyWorldMatrix);
  stripes.invBodyMatrix = invBody;
  furCoat.invBodyMatrix = invBody;
  furCoat.invHeadMatrix = mat4Invert(headWorldMatrix);
  furCoat.headWorldPos = headWorldPos;
  furCoat.headScale = headScale;
  furCoat.snoutWorldPos = snoutWorldPos;
  furCoat.snoutScale = snoutScale;
  furCoat.eyeWorldPositions = eyeWorldPositions;

  return {
    sdfPrims,
    accessories,
    spots,
    stripes,
    furCoat,
    worldMatrices,
    parentIds,
    geomParentIds,
    subtreeIds,
    anchorWorldPos,
  };
}

export function getTargetSdfPrimsForNode(
  compiled: CompiledScene,
  nodeId: string,
  mode: PlacerTargetMode = 'parentAndSiblings'
): CompiledSdfPrim[] {
  const exclude = compiled.subtreeIds.get(nodeId) ?? new Set<string>([nodeId]);

  if (mode === 'all') {
    return compiled.sdfPrims.filter((p) => !exclude.has(p.id));
  }

  // Walk up geometric ancestors until we find one with active SDF geometry
  let gPid = compiled.geomParentIds.get(nodeId) ?? null;
  if (mode === 'parent') {
    while (gPid) {
      const parentOnly = compiled.sdfPrims.filter(
        (p) => p.id === gPid && !exclude.has(p.id)
      );
      if (parentOnly.length > 0) return parentOnly;
      gPid = compiled.geomParentIds.get(gPid) ?? null;
    }
    return compiled.sdfPrims.filter((p) => !exclude.has(p.id));
  }

  // parentAndSiblings: parent SDF + all sibling/subtree SDFs under parent, excluding self subtree
  while (gPid) {
    const allowed = compiled.subtreeIds.get(gPid);
    if (allowed) {
      const scoped = compiled.sdfPrims.filter(
        (p) => allowed.has(p.id) && !exclude.has(p.id)
      );
      if (scoped.length > 0) return scoped;
    }
    gPid = compiled.geomParentIds.get(gPid) ?? null;
  }

  return compiled.sdfPrims.filter((p) => !exclude.has(p.id));
}

export function computeBodyCurveExtent(
  rx: number,
  ry: number,
  bc?: BodyCurveParams
): number {
  if (!bc) return 0;
  const midExtra = Math.max(0, bc.midCurve) * 0.62 * rx;
  const vertExtra =
    (Math.max(0, bc.backCurve) +
      Math.max(0, bc.bellyCurve) +
      Math.max(0, bc.midCurve) * 0.25) *
    0.65 *
    ry;
  return Math.max(midExtra, vertExtra);
}

function bodyCurveBell(u: number, pos: number, halfWidth = 0.45): number {
  const dist = Math.abs(u - pos) / halfWidth;
  if (dist >= 1) return 0;
  const c = Math.cos(dist * Math.PI * 0.5);
  return c * c;
}

function applyBodyCurveToSlice(
  u: number,
  baseRx: number,
  baseRy: number,
  bc?: BodyCurveParams
): { wx: number; midY: number; halfY: number } {
  if (
    !bc ||
    (Math.abs(bc.midCurve) <= 1e-4 &&
      Math.abs(bc.backCurve) <= 1e-4 &&
      Math.abs(bc.bellyCurve) <= 1e-4)
  ) {
    return { wx: baseRx, midY: 0, halfY: baseRy };
  }

  const wMid =
    Math.abs(bc.midCurve) > 1e-4 ? bodyCurveBell(u, bc.midPos ?? 0.5, 0.45) : 0;
  const wBack =
    Math.abs(bc.backCurve) > 1e-4 ? bodyCurveBell(u, bc.backPos ?? 0.5, 0.45) : 0;
  const wBelly =
    Math.abs(bc.bellyCurve) > 1e-4 ? bodyCurveBell(u, bc.bellyPos ?? 0.5, 0.45) : 0;

  const wx = Math.max(0.04, baseRx * Math.max(0.28, 1 + bc.midCurve * 0.58 * wMid));
  const wyMid = Math.max(
    0.04,
    baseRy * Math.max(0.35, 1 + bc.midCurve * 0.22 * wMid)
  );
  const backOff = bc.backCurve * baseRy * 0.62 * wBack;
  const bellyOff = bc.bellyCurve * baseRy * 0.62 * wBelly;
  const topY = wyMid + backOff;
  const botY = -wyMid - bellyOff;
  const midY = 0.5 * (topY + botY);
  const halfY = Math.max(0.04, 0.5 * (topY - botY));
  return { wx, midY, halfY };
}

function sdEllipsoid(
  px: number,
  py: number,
  pz: number,
  rx: number,
  ry: number,
  rz: number,
  taper = 0,
  bodyCurve?: BodyCurveParams
): number {
  let sx = rx;
  let sz = rz;
  if (Math.abs(taper) > 1e-4) {
    const ty = Math.max(-1, Math.min(1, py / Math.max(0.02, ry)));
    sx = Math.max(0.02, rx * (1 - taper * 0.15 * ty));
    sz = Math.max(0.02, rz * (1 - taper * 0.10 * ty));
  }
  const u = Math.max(0, Math.min(1, 0.5 + 0.5 * (pz / Math.max(0.04, sz))));
  const slice = applyBodyCurveToSlice(u, sx, ry, bodyCurve);
  const irx = 1 / Math.max(slice.wx, 0.02);
  const iry = 1 / Math.max(slice.halfY, 0.02);
  const irz = 1 / Math.max(sz, 0.02);
  const cy = py - slice.midY;
  const k0x = px * irx, k0y = cy * iry, k0z = pz * irz;
  const k0 = Math.hypot(k0x, k0y, k0z);
  if (k0 < 1e-6) return -Math.min(slice.wx, slice.halfY, sz);
  const k1x = k0x * irx, k1y = k0y * iry, k1z = k0z * irz;
  const k1 = Math.hypot(k1x, k1y, k1z);
  return (k0 * (k0 - 1.0)) / k1;
}

function sdPearBody(
  px: number,
  py: number,
  pz: number,
  rx: number,
  ry: number,
  rz: number,
  taper: number,
  bodyCurve?: BodyCurveParams
): number {
  // Horizontal capsule-like torso along Z with plumper hind hips (-Z) and sleeker chest (+Z)
  const rCap = Math.max(0.04, (rx + ry) * 0.5);
  const h = Math.max(0.04, rz - rCap * 0.72);
  const clampedZ = Math.max(-h, Math.min(h, pz));
  const tz = clampedZ / h; // -1 back rump, +1 front chest

  const baseWx = Math.max(0.04, rx * (1.0 - taper * 0.22 * tz));
  const baseWy = Math.max(0.04, ry * (1.0 - taper * 0.10 * tz));
  const wz = Math.max(0.04, rCap * 0.72);

  const u = 0.5 + 0.5 * tz;
  const { wx, midY, halfY } = applyBodyCurveToSlice(u, baseWx, baseWy, bodyCurve);

  const nx = px / wx;
  const ny = (py - midY) / halfY;
  const nz = (pz - clampedZ) / wz;
  return (Math.hypot(nx, ny, nz) - 1.0) * Math.min(wx, halfY, wz);
}

function sdTaperedCapsule(
  px: number,
  py: number,
  pz: number,
  rx: number,
  halfH: number,
  rz: number,
  taper: number,
  bend: number,
  bodyCurve?: BodyCurveParams
): number {
  // Apply gentle forward/side bend along Y
  const bx = px - bend * py * py * 0.45;
  const h = Math.max(0.02, halfH);
  const ty = Math.max(-1, Math.min(1, py / h));
  const clampedY = Math.max(-h, Math.min(h, py));

  // Taper: positive makes bottom wider, negative makes top wider
  const baseScale = Math.max(0.15, 1.0 - taper * 0.45 * ty);
  const baseRx = Math.max(0.03, rx * baseScale);
  const baseRz = Math.max(0.03, rz * baseScale);

  const u = 0.5 + 0.5 * ty; // 0 = bottom (-h), 0.5 = middle (knee), 1 = top (+h)
  const { wx, midY: midZ, halfY: halfZ } = applyBodyCurveToSlice(
    u,
    baseRx,
    baseRz,
    bodyCurve
  );

  const rEff = Math.max(0.03, (wx + halfZ) * 0.5);
  const nx = bx * (rEff / wx);
  const nz = (pz - midZ) * (rEff / halfZ);
  const dy = py - clampedY;
  return Math.hypot(nx, dy, nz) - rEff;
}

function sdRoundBox(
  px: number,
  py: number,
  pz: number,
  bx: number,
  by: number,
  bz: number,
  r: number,
  bodyCurve?: BodyCurveParams
): number {
  const u = Math.max(0, Math.min(1, 0.5 + 0.5 * (pz / Math.max(0.04, bz))));
  const slice = applyBodyCurveToSlice(u, bx, by, bodyCurve);
  const rad = Math.min(r, Math.min(slice.wx, slice.halfY, bz) * 0.65);
  const qx = Math.abs(px) - Math.max(0.01, slice.wx - rad);
  const qy = Math.abs(py - slice.midY) - Math.max(0.01, slice.halfY - rad);
  const qz = Math.abs(pz) - Math.max(0.01, bz - rad);
  const ox = Math.max(qx, 0);
  const oy = Math.max(qy, 0);
  const oz = Math.max(qz, 0);
  return Math.hypot(ox, oy, oz) + Math.min(Math.max(qx, Math.max(qy, qz)), 0) - rad;
}

function sdSmileArc(
  px: number,
  py: number,
  pz: number,
  width: number,
  thickness: number,
  depth: number,
  bend: number
): number {
  // Curved smile arc in local XY plane
  const w = Math.max(0.05, width);
  const clampedX = Math.max(-w, Math.min(w, px));
  const curveY = (clampedX * clampedX) / Math.max(0.08, w * w) * (0.14 * (bend + 1.0));
  const dy = py - curveY;
  const dz = pz / Math.max(0.25, depth / Math.max(0.02, thickness));
  return Math.hypot(px - clampedX, dy, dz) - thickness;
}

export function evalPrimitive(prim: CompiledSdfPrim, wx: number, wy: number, wz: number): number {
  const m = prim.invMatrix;
  const lx = m[0] * wx + m[4] * wy + m[8] * wz + m[12];
  const ly = m[1] * wx + m[5] * wy + m[9] * wz + m[13];
  const lz = m[2] * wx + m[6] * wy + m[10] * wz + m[14];

  const [sx, sy, sz] = prim.scale;
  switch (prim.shape) {
    case 'ellipsoid':
      return sdEllipsoid(lx, ly, lz, sx, sy, sz, prim.taper, prim.bodyCurve);
    case 'pearBody':
      return sdPearBody(lx, ly, lz, sx, sy, sz, prim.taper, prim.bodyCurve);
    case 'taperedCapsule':
      return sdTaperedCapsule(lx, ly, lz, sx, sy, sz, prim.taper, prim.bend, prim.bodyCurve);
    case 'roundBox':
      return sdRoundBox(lx, ly, lz, sx, sy, sz, 0.14 + prim.taper * 0.1, prim.bodyCurve);
    case 'smileArc':
      return sdSmileArc(lx, ly, lz, sx, sy, sz, prim.bend);
    default:
      return sdEllipsoid(lx, ly, lz, sx, sy, sz, prim.taper, prim.bodyCurve);
  }
}

export interface SdfSample {
  dist: number;
  r: number;
  g: number;
  b: number;
  roughness: number;
}

export function evaluateSdfDistance(
  prims: CompiledSdfPrim[],
  x: number,
  y: number,
  z: number,
  excludeId?: string
): number {
  let d = 1e4;
  let hasBase = false;

  for (let i = 0; i < prims.length; i++) {
    const p = prims[i];
    if (excludeId && p.id === excludeId) continue;

    // Quick bounding sphere cull when safely far outside
    const dx = x - p.worldPos[0];
    const dy = y - p.worldPos[1];
    const dz = z - p.worldPos[2];
    const approx = Math.hypot(dx, dy, dz) - p.boundRadius;
    if (hasBase && p.op !== 'smoothSubtract' && approx > d + p.blend) {
      continue;
    }

    const dp = evalPrimitive(p, x, y, z);

    if (!hasBase && p.op !== 'smoothSubtract') {
      d = dp;
      hasBase = true;
      continue;
    }

    if (p.op === 'union') {
      if (dp < d) d = dp;
    } else if (p.op === 'smoothUnion') {
      const k = Math.max(0.001, p.blend);
      const h = Math.max(0, Math.min(1, 0.5 + (0.5 * (dp - d)) / k));
      d = dp * (1 - h) + d * h - k * h * (1 - h);
    } else if (p.op === 'smoothSubtract') {
      if (!hasBase) continue;
      const k = Math.max(0.001, p.blend);
      const ndp = -dp;
      const h = Math.max(0, Math.min(1, 0.5 - (0.5 * (d - ndp)) / k));
      d = d * (1 - h) + ndp * h + k * h * (1 - h);
    }
  }

  return d;
}

export function evaluateSdfFull(
  prims: CompiledSdfPrim[],
  x: number,
  y: number,
  z: number
): SdfSample {
  let d = 1e4;
  let r = 0.96;
  let g = 0.93;
  let b = 0.88;
  let rough = 0.78;
  let hasBase = false;

  for (let i = 0; i < prims.length; i++) {
    const p = prims[i];
    const dp = evalPrimitive(p, x, y, z);

    if (!hasBase && p.op !== 'smoothSubtract') {
      d = dp;
      r = p.color[0];
      g = p.color[1];
      b = p.color[2];
      rough = p.roughness;
      hasBase = true;
      continue;
    }

    if (p.op === 'union') {
      if (dp < d) {
        d = dp;
        r = p.color[0];
        g = p.color[1];
        b = p.color[2];
        rough = p.roughness;
      }
    } else if (p.op === 'smoothUnion') {
      const k = Math.max(0.001, p.blend);
      const h = Math.max(0, Math.min(1, 0.5 + (0.5 * (dp - d)) / k));
      d = dp * (1 - h) + d * h - k * h * (1 - h);
      r = p.color[0] * (1 - h) + r * h;
      g = p.color[1] * (1 - h) + g * h;
      b = p.color[2] * (1 - h) + b * h;
      rough = p.roughness * (1 - h) + rough * h;
    } else if (p.op === 'smoothSubtract') {
      if (!hasBase) continue;
      const k = Math.max(0.001, p.blend);
      const ndp = -dp;
      const h = Math.max(0, Math.min(1, 0.5 - (0.5 * (d - ndp)) / k));
      d = d * (1 - h) + ndp * h + k * h * (1 - h);
      // Tint inner cavity toward cutter color (e.g. deeper warm cavity tone)
      const cutTint = Math.max(0, Math.min(1, 1 - Math.abs(dp) / (k * 1.4)));
      const mixFactor = cutTint * 0.85;
      r = r * (1 - mixFactor) + p.color[0] * mixFactor;
      g = g * (1 - mixFactor) + p.color[1] * mixFactor;
      b = b * (1 - mixFactor) + p.color[2] * mixFactor;
    }
  }

  return { dist: d, r, g, b, roughness: rough };
}

export function evaluateSdfNormal(
  prims: CompiledSdfPrim[],
  x: number,
  y: number,
  z: number,
  eps = 0.008,
  excludeId?: string
): Vec3 {
  const dx =
    evaluateSdfDistance(prims, x + eps, y, z, excludeId) -
    evaluateSdfDistance(prims, x - eps, y, z, excludeId);
  const dy =
    evaluateSdfDistance(prims, x, y + eps, z, excludeId) -
    evaluateSdfDistance(prims, x, y - eps, z, excludeId);
  const dz =
    evaluateSdfDistance(prims, x, y, z + eps, excludeId) -
    evaluateSdfDistance(prims, x, y, z - eps, excludeId);
  return normalize3([dx, dy, dz]);
}

export function raymarchSdfSurface(
  prims: CompiledSdfPrim[],
  rayOrigin: Vec3,
  rayDir: Vec3,
  excludeId?: string
): { hit: boolean; point: Vec3; normal: Vec3 } {
  let t = 0.1;
  const maxDist = 18.0;

  for (let step = 0; step < 84; step++) {
    const px = rayOrigin[0] + rayDir[0] * t;
    const py = rayOrigin[1] + rayDir[1] * t;
    const pz = rayOrigin[2] + rayDir[2] * t;
    const d = evaluateSdfDistance(prims, px, py, pz, excludeId);

    if (d < 0.0025) {
      const point: Vec3 = [px, py, pz];
      const normal = evaluateSdfNormal(prims, px, py, pz, 0.01, excludeId);
      return { hit: true, point, normal };
    }

    t += Math.max(d * 0.85, 0.012);
    if (t > maxDist) break;
  }

  return { hit: false, point: [0, 0, 0], normal: [0, 1, 0] };
}

export function screenPointToWorldRay(
  clientX: number,
  clientY: number,
  rect: DOMRect,
  invViewProj: Float32Array
): { origin: Vec3; dir: Vec3 } {
  const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
  const ndcY = 1 - ((clientY - rect.top) / rect.height) * 2;
  const nearPt = transformPoint(invViewProj, [ndcX, ndcY, -1]);
  const farPt = transformPoint(invViewProj, [ndcX, ndcY, 1]);
  const dir = normalize3([
    farPt[0] - nearPt[0],
    farPt[1] - nearPt[1],
    farPt[2] - nearPt[2],
  ]);
  return { origin: nearPt, dir };
}

export function worldHitToParentLocal(
  worldPoint: Vec3,
  worldNormal: Vec3,
  parentWorld: Float32Array,
  normalOffset: number
): { localPos: Vec3; localNormal: Vec3 } {
  const invParent = mat4Invert(parentWorld);
  const offsetPt: Vec3 = [
    worldPoint[0] + worldNormal[0] * normalOffset,
    worldPoint[1] + worldNormal[1] * normalOffset,
    worldPoint[2] + worldNormal[2] * normalOffset,
  ];
  const localPos = transformPoint(invParent, offsetPt);
  const localNormal = normalize3(transformDir(invParent, worldNormal));
  return { localPos, localNormal };
}

export function computeAxisDot(a: Vec3, b: Vec3): number {
  return dot3(a, b);
}
