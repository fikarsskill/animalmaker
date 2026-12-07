import {
  cross3,
  dot3,
  mat4FromTRS,
  mat4Identity,
  mat4Invert,
  mat4Multiply,
  normalize3,
  transformDir,
  transformPoint,
} from './math';
import {
  BONE_BODY,
  BONE_EAR_L,
  BONE_EAR_R,
  BONE_EYE_L,
  BONE_EYE_R,
  BONE_FUR_COLLAR_0,
  BONE_HAPPY_L,
  BONE_HAPPY_R,
  BONE_HEAD,
  BONE_HUMP,
  BONE_LEG_BL,
  BONE_LEG_BR,
  BONE_LEG_FL,
  BONE_LEG_FR,
  BONE_NECK,
  BONE_REFUSE_L,
  BONE_REFUSE_R,
  BONE_TAIL,
  FUR_COLLAR_BONE_COUNT,
  evalPrimitive,
  evaluateSdfDistance,
  type CompiledScene,
  type CompiledSdfPrim,
} from './sdf';
import type { Vec3 } from '../types/animal';

export const MAX_BONES = 23;

export interface AnimalRig {
  pivots: Vec3[];
  scale: number;
  eyeInDirs: [Vec3, Vec3];
  collarCenter: Vec3;
  collarAxis: Vec3;
  collarRadius: number;
  collarRadialDirs: Vec3[];
}

export function getFacialTuckDepth(rigScale: number): number {
  return 0.24 * Math.max(0.50, Math.min(1.25, rigScale));
}

export interface SkinWeightResult {
  idx: [number, number, number, number];
  wgt: [number, number, number, number];
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

/**
 * Extracts anatomical joint pivots from a compiled animal scene or SDF primitive list.
 */
export function extractAnimalRigFromPrims(
  prims: CompiledSdfPrim[],
  compiled?: CompiledScene
): AnimalRig {
  const pivots: Vec3[] = Array.from({ length: MAX_BONES }, () => [0, 0, 0] as Vec3);

  const findPrim = (boneId: number, preferId?: string) => {
    if (preferId) {
      const exact = prims.find((p) => p.boneId === boneId && p.id === preferId);
      if (exact) return exact;
    }
    return prims.find((p) => p.boneId === boneId && p.op !== 'smoothSubtract');
  };

  const bodyPrim = findPrim(BONE_BODY, 'body');
  const bodyPos: Vec3 = bodyPrim ? [...bodyPrim.worldPos] : [0, -0.08, -0.1];
  pivots[BONE_BODY] = bodyPos;

  const headPrim = findPrim(BONE_HEAD, 'head');
  const headCenter: Vec3 = compiled?.furCoat.headWorldPos
    ? [...compiled.furCoat.headWorldPos]
    : headPrim
      ? [...headPrim.worldPos]
      : [bodyPos[0], bodyPos[1] + 0.65, bodyPos[2] + 0.58];
  const headScaleY = headPrim ? headPrim.scale[1] : 0.45;
  const headScaleZ = headPrim ? headPrim.scale[2] : 0.45;
  pivots[BONE_HEAD] = [
    headCenter[0],
    headCenter[1] - headScaleY * 0.34,
    headCenter[2] - headScaleZ * 0.14,
  ];

  const neckPrim = findPrim(BONE_NECK, 'neck');
  if (neckPrim) {
    pivots[BONE_NECK] = [
      neckPrim.worldPos[0],
      neckPrim.worldPos[1] - neckPrim.scale[1] * 0.55,
      neckPrim.worldPos[2] - 0.04,
    ];
  } else {
    pivots[BONE_NECK] = [
      (bodyPos[0] + pivots[BONE_HEAD][0]) * 0.5,
      (bodyPos[1] + pivots[BONE_HEAD][1]) * 0.5 + 0.08,
      (bodyPos[2] + pivots[BONE_HEAD][2]) * 0.5 + 0.12,
    ];
  }

  const legPivotFor = (boneId: number, fallback: Vec3): Vec3 => {
    const legPrim = findPrim(boneId);
    if (!legPrim) return fallback;
    return [
      legPrim.worldPos[0],
      legPrim.worldPos[1] + legPrim.scale[1] * 0.85,
      legPrim.worldPos[2],
    ];
  };

  pivots[BONE_LEG_FL] = legPivotFor(BONE_LEG_FL, [0.22, bodyPos[1] - 0.22, bodyPos[2] + 0.44]);
  pivots[BONE_LEG_FR] = legPivotFor(BONE_LEG_FR, [-0.22, bodyPos[1] - 0.22, bodyPos[2] + 0.44]);
  pivots[BONE_LEG_BL] = legPivotFor(BONE_LEG_BL, [0.23, bodyPos[1] - 0.22, bodyPos[2] - 0.26]);
  pivots[BONE_LEG_BR] = legPivotFor(BONE_LEG_BR, [-0.23, bodyPos[1] - 0.22, bodyPos[2] - 0.26]);

  const tailAcc = compiled?.accessories.find((a) => a.boneId === BONE_TAIL);
  if (tailAcc) {
    pivots[BONE_TAIL] = transformPoint(tailAcc.worldMatrix, [0, 0, 0]);
  } else {
    pivots[BONE_TAIL] = [bodyPos[0], bodyPos[1] + 0.24, bodyPos[2] - 0.58];
  }

  const earLAcc = compiled?.accessories.find((a) => a.boneId === BONE_EAR_L);
  const earRAcc = compiled?.accessories.find((a) => a.boneId === BONE_EAR_R);
  pivots[BONE_EAR_L] = earLAcc
    ? transformPoint(earLAcc.worldMatrix, [0, 0, 0])
    : [headCenter[0] + 0.36, headCenter[1] + 0.16, headCenter[2]];
  pivots[BONE_EAR_R] = earRAcc
    ? transformPoint(earRAcc.worldMatrix, [0, 0, 0])
    : [headCenter[0] - 0.36, headCenter[1] + 0.16, headCenter[2]];

  const humpPrim = findPrim(BONE_HUMP, 'zebu-hump');
  pivots[BONE_HUMP] = humpPrim
    ? [
        humpPrim.worldPos[0],
        humpPrim.worldPos[1] - humpPrim.scale[1] * 0.65,
        humpPrim.worldPos[2] + 0.04,
      ]
    : [bodyPos[0], bodyPos[1] + 0.25, bodyPos[2] + 0.12];

  const eyeLAcc = compiled?.accessories.find(
    (a) => a.shape === 'eye' && a.boneId === BONE_EYE_L
  );
  const eyeRAcc = compiled?.accessories.find(
    (a) => a.shape === 'eye' && a.boneId === BONE_EYE_R
  );
  const eyeLPos: Vec3 = eyeLAcc
    ? transformPoint(eyeLAcc.worldMatrix, [0, 0, 0])
    : [headCenter[0] + 0.36, headCenter[1], headCenter[2] + 0.22];
  const eyeRPos: Vec3 = eyeRAcc
    ? transformPoint(eyeRAcc.worldMatrix, [0, 0, 0])
    : [headCenter[0] - 0.36, headCenter[1], headCenter[2] + 0.22];

  pivots[BONE_EYE_L] = eyeLPos;
  pivots[BONE_EYE_R] = eyeRPos;
  pivots[BONE_HAPPY_L] = [...eyeLPos];
  pivots[BONE_HAPPY_R] = [...eyeRPos];
  pivots[BONE_REFUSE_L] = [...eyeLPos];
  pivots[BONE_REFUSE_R] = [...eyeRPos];

  const inDirL = normalize3([
    headCenter[0] - eyeLPos[0],
    headCenter[1] - eyeLPos[1],
    headCenter[2] - eyeLPos[2],
  ]);
  const inDirR = normalize3([
    headCenter[0] - eyeRPos[0],
    headCenter[1] - eyeRPos[1],
    headCenter[2] - eyeRPos[2],
  ]);

  const bodyScaleRef = bodyPrim ? Math.max(0.18, bodyPrim.scale[1]) : 0.39;
  const frontLegPrim = findPrim(BONE_LEG_FL);
  const legScaleRef = frontLegPrim ? Math.max(0.08, frontLegPrim.scale[1]) : 0.18;
  const rawScale = (bodyScaleRef / 0.39 + legScaleRef / 0.18) * 0.5;
  const scale = rawScale >= 0.90 ? 1.0 : Math.max(0.50, rawScale);

  // Extract radial collar ring around neck for CollarFold (Furry animals wearing collar/ribbon)
  const collarAcc = compiled?.accessories.find(
    (a) => a.shape === 'ribbon' || a.shape === 'bell'
  );
  const neckRefPos: Vec3 = neckPrim ? [...neckPrim.worldPos] : [...pivots[BONE_NECK]];
  let collarAxis = normalize3([
    headCenter[0] - pivots[BONE_NECK][0],
    headCenter[1] - pivots[BONE_NECK][1],
    headCenter[2] - pivots[BONE_NECK][2],
  ]);
  let collarCenter: Vec3 = [
    neckRefPos[0] * 0.72 + pivots[BONE_HEAD][0] * 0.28,
    neckRefPos[1] * 0.72 + pivots[BONE_HEAD][1] * 0.28,
    neckRefPos[2] * 0.72 + pivots[BONE_HEAD][2] * 0.28,
  ];
  if (collarAcc) {
    collarCenter = transformPoint(collarAcc.worldMatrix, [0, 0, 0]);
    collarAxis = normalize3(transformDir(collarAcc.worldMatrix, [0, 1, 0]));
  }
  let uAxis = cross3([0, 1, 0], collarAxis);
  if (Math.hypot(uAxis[0], uAxis[1], uAxis[2]) < 1e-4) uAxis = [1, 0, 0];
  uAxis = normalize3(uAxis);
  const vAxis = normalize3(cross3(collarAxis, uAxis));

  let collarRadius = neckPrim
    ? Math.max(0.14 * scale, Math.max(neckPrim.scale[0], neckPrim.scale[2]) * 0.92)
    : 0.22 * scale;
  if (collarAcc && prims.length > 0) {
    // Measure actual SDF surface radius around collarCenter in the collar plane
    let rSum = 0;
    const sampleCount = 8;
    for (let k = 0; k < sampleCount; k++) {
      const ang = (k / sampleCount) * Math.PI * 2;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      const rDir = normalize3([
        uAxis[0] * ca + vAxis[0] * sa,
        uAxis[1] * ca + vAxis[1] * sa,
        uAxis[2] * ca + vAxis[2] * sa,
      ]);
      let rCur = collarRadius;
      for (let it = 0; it < 10; it++) {
        const px = collarCenter[0] + rDir[0] * rCur;
        const py = collarCenter[1] + rDir[1] * rCur;
        const pz = collarCenter[2] + rDir[2] * rCur;
        const minD = evaluateSdfDistance(prims, px, py, pz);
        if (Math.abs(minD) < 0.0008) break;
        rCur = Math.max(0.15 * scale, Math.min(0.68, rCur - minD));
      }
      rSum += rCur;
    }
    collarRadius = rSum / sampleCount;
  }

  const collarRadialDirs: Vec3[] = [];
  for (let k = 0; k < FUR_COLLAR_BONE_COUNT; k++) {
    const ang = (k / FUR_COLLAR_BONE_COUNT) * Math.PI * 2;
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    const rDir = normalize3([
      uAxis[0] * ca + vAxis[0] * sa,
      uAxis[1] * ca + vAxis[1] * sa,
      uAxis[2] * ca + vAxis[2] * sa,
    ]);
    collarRadialDirs.push(rDir);
    pivots[BONE_FUR_COLLAR_0 + k] = [
      collarCenter[0] + rDir[0] * collarRadius,
      collarCenter[1] + rDir[1] * collarRadius,
      collarCenter[2] + rDir[2] * collarRadius,
    ];
  }

  return {
    pivots,
    scale,
    eyeInDirs: [inDirL, inDirR],
    collarCenter,
    collarAxis,
    collarRadius,
    collarRadialDirs,
  };
}

/**
 * Computes smooth 4-bone linear-blend skinning weights for any 3D world point
 * based on SDF primitive proximity and leg-shaft ankle locking.
 */
export function computePointSkinWeights(
  px: number,
  py: number,
  pz: number,
  prims: CompiledSdfPrim[],
  rig: AnimalRig
): SkinWeightResult {
  const minDist = new Float64Array(MAX_BONES).fill(Infinity);
  const hasBone = new Uint8Array(MAX_BONES);

  for (let i = 0; i < prims.length; i++) {
    const p = prims[i];
    if (p.op === 'smoothSubtract') continue;
    const b = p.boneId;
    if (b < 0 || b >= MAX_BONES || (b >= 7 && b <= 9) || b >= BONE_EYE_L) continue;
    hasBone[b] = 1;
    const d = evalPrimitive(p, px, py, pz);
    if (d < minDist[b]) minDist[b] = d;
  }

  // Lower leg shaft lock: guarantees shins & ankles match 100% with rigid hooves
  const s = Math.max(0.50, Math.min(1.25, rig.scale));
  const legBones = [BONE_LEG_FL, BONE_LEG_FR, BONE_LEG_BL, BONE_LEG_BR];
  for (let i = 0; i < legBones.length; i++) {
    const lb = legBones[i];
    if (!hasBone[lb]) continue;
    if (minDist[lb] < 0.085 * s) {
      const pivotY = rig.pivots[lb][1];
      if (py < pivotY - 0.03 * s) {
        const lock = clamp01((pivotY - 0.03 * s - py) / (0.13 * s));
        if (lock >= 0.99) {
          return { idx: [lb, 0, 0, 0], wgt: [1, 0, 0, 0] };
        }
        // Softly pull remaining weights toward this leg bone
        const sigma = 0.055 * s;
        const raw = new Float64Array(MAX_BONES);
        let sum = 0;
        for (let b = 0; b < MAX_BONES; b++) {
          if (!hasBone[b]) continue;
          const w = Math.exp(-Math.max(0, minDist[b]) / sigma);
          raw[b] = w;
          sum += w;
        }
        if (sum > 1e-8) {
          for (let b = 0; b < MAX_BONES; b++) raw[b] /= sum;
          for (let b = 0; b < MAX_BONES; b++) raw[b] *= 1 - lock;
          raw[lb] += lock;
          return packTop4Weights(raw);
        }
      }
    }
  }

  const sigma = 0.055 * s;
  const raw = new Float64Array(MAX_BONES);
  let sum = 0;
  for (let b = 0; b < MAX_BONES; b++) {
    if (!hasBone[b]) continue;
    const w = Math.exp(-Math.max(0, minDist[b]) / sigma);
    raw[b] = w;
    sum += w;
  }

  if (sum <= 1e-8) {
    return { idx: [BONE_BODY, 0, 0, 0], wgt: [1, 0, 0, 0] };
  }

  for (let b = 0; b < MAX_BONES; b++) raw[b] /= sum;
  return packTop4Weights(raw);
}

function packTop4Weights(raw: Float64Array): SkinWeightResult {
  const pairs: { b: number; w: number }[] = [];
  for (let b = 0; b < raw.length; b++) {
    if (raw[b] > 0.001) pairs.push({ b, w: raw[b] });
  }
  pairs.sort((a, b) => b.w - a.w);

  const top = pairs.slice(0, 4);
  if (top.length === 0) {
    return { idx: [0, 0, 0, 0], wgt: [1, 0, 0, 0] };
  }

  // Drop tiny noise weights (< 3%) if top weight is dominant
  const filtered = top.filter((item, idx) => idx === 0 || item.w >= 0.03);
  let total = 0;
  for (let i = 0; i < filtered.length; i++) total += filtered[i].w;
  if (total <= 1e-8) total = 1;

  const idx: [number, number, number, number] = [0, 0, 0, 0];
  const wgt: [number, number, number, number] = [0, 0, 0, 0];
  for (let i = 0; i < filtered.length; i++) {
    idx[i] = filtered[i].b;
    wgt[i] = filtered[i].w / total;
  }
  return { idx, wgt };
}

function pivotTransform(pivot: Vec3, deltaPos: Vec3, rotDeg: Vec3): Float32Array {
  const toOrigin = mat4FromTRS([-pivot[0], -pivot[1], -pivot[2]], [0, 0, 0], [1, 1, 1]);
  const localMotion = mat4FromTRS(
    [pivot[0] + deltaPos[0], pivot[1] + deltaPos[1], pivot[2] + deltaPos[2]],
    rotDeg,
    [1, 1, 1]
  );
  return mat4Multiply(localMotion, toOrigin);
}

function pivotAxisAngleTransform(
  pivot: Vec3,
  deltaPos: Vec3,
  axis: Vec3,
  angleDeg: number
): Float32Array {
  const rad = (angleDeg * Math.PI) / 180;
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  const t = 1 - c;
  const [x, y, z] = normalize3(axis);
  const rotMat = mat4Identity();
  rotMat[0] = t * x * x + c;
  rotMat[1] = t * x * y + s * z;
  rotMat[2] = t * x * z - s * y;
  rotMat[4] = t * x * y - s * z;
  rotMat[5] = t * y * y + c;
  rotMat[6] = t * y * z + s * x;
  rotMat[8] = t * x * z + s * y;
  rotMat[9] = t * y * z - s * x;
  rotMat[10] = t * z * z + c;
  rotMat[12] = pivot[0] + deltaPos[0];
  rotMat[13] = pivot[1] + deltaPos[1];
  rotMat[14] = pivot[2] + deltaPos[2];
  const toOrigin = mat4FromTRS([-pivot[0], -pivot[1], -pivot[2]], [0, 0, 0], [1, 1, 1]);
  return mat4Multiply(rotMat, toOrigin);
}

function smoothstep(e0: number, e1: number, x: number): number {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
}

export interface BonePoseEvalParams {
  idleBlend: number;
  walkBlend: number;
  eatBlend?: number;
  happyBlend?: number;
  refuseBlend?: number;
  collarFoldBlend?: number;
  idleTime: number;
  walkTime: number;
  eatTime?: number;
  happyTime?: number;
  refuseTime?: number;
}

export interface AnimalAnimEvalResult {
  boneMatrices: Float32Array;
  mouthRound: number;
  mouthChew: number;
  mouthWavePhase: number;
}

/**
 * Evaluates all 23 world-space skinning matrices plus mouth morph weights
 * for the current Idle / Walk / Eat / Happy / Refuse / CollarFold blend state.
 */
export function evaluateAnimalAnimation(
  rig: AnimalRig,
  params: BonePoseEvalParams,
  out: Float32Array = new Float32Array(MAX_BONES * 16)
): AnimalAnimEvalResult {
  const iw = clamp01(params.idleBlend);
  const ww = clamp01(params.walkBlend);
  const ew = clamp01(params.eatBlend ?? 0);
  const hw = clamp01(params.happyBlend ?? 0);
  const rw = clamp01(params.refuseBlend ?? 0);
  const cfw = clamp01(params.collarFoldBlend ?? 0);

  if (
    iw < 0.0005 &&
    ww < 0.0005 &&
    ew < 0.0005 &&
    hw < 0.0005 &&
    rw < 0.0005 &&
    cfw < 0.0005
  ) {
    const id = mat4Identity();
    for (let b = 0; b < MAX_BONES; b++) {
      out.set(id, b * 16);
    }
    return {
      boneMatrices: out,
      mouthRound: 0,
      mouthChew: 0,
      mouthWavePhase: 0,
    };
  }

  const ms = Math.max(0.50, Math.min(1.25, rig.scale));
  const eatDipScale = ms < 0.9 ? 0.62 + 0.38 * ms : 1.0;

  const pos: Vec3[] = Array.from({ length: MAX_BONES }, () => [0, 0, 0] as Vec3);
  const rot: Vec3[] = Array.from({ length: MAX_BONES }, () => [0, 0, 0] as Vec3);

  // --- 1. IDLE ANIMATION (level breathing, 4 feet planted on floor, curious head look, tail swish, ear twitch) ---
  if (iw > 0.0005) {
    const t = params.idleTime;
    const breath = Math.sin(t * 2.4);
    const breathUp = (breath * 0.5 + 0.5) * 0.018 * ms; // 0 .. +0.018 * ms (rises gently, never sinks)
    const sway = Math.sin(t * 1.05);
    const look = Math.sin(t * 0.85);

    // Body: gentle upward chest breathing + subtle weight shift (zero pitch/roll so back legs never lift!)
    const bodyShiftX = sway * 0.008 * ms * iw;
    const bodyShiftY = breathUp * iw;
    pos[BONE_BODY][0] += bodyShiftX;
    pos[BONE_BODY][1] += bodyShiftY;

    // Cancel body translation on all 4 legs so hooves remain 100% planted on the floor
    pos[BONE_LEG_FL][0] -= bodyShiftX;
    pos[BONE_LEG_FL][1] -= bodyShiftY;
    pos[BONE_LEG_FR][0] -= bodyShiftX;
    pos[BONE_LEG_FR][1] -= bodyShiftY;
    pos[BONE_LEG_BL][0] -= bodyShiftX;
    pos[BONE_LEG_BL][1] -= bodyShiftY;
    pos[BONE_LEG_BR][0] -= bodyShiftX;
    pos[BONE_LEG_BR][1] -= bodyShiftY;

    // Neck & Head: balanced breathing poise + curious head turn & tilt
    rot[BONE_NECK][0] += Math.sin(t * 2.4 - 0.7) * 1.2 * iw;
    rot[BONE_NECK][1] += look * 2.2 * iw;

    rot[BONE_HEAD][0] += Math.sin(t * 2.4 - 1.1) * 1.8 * iw;
    rot[BONE_HEAD][1] += (look * 6.5 + Math.sin(t * 1.65) * 1.4) * iw;
    rot[BONE_HEAD][2] += Math.sin(t * 0.85 + 0.45) * 3.4 * iw;

    // Tail: cheerful rhythmic swish
    rot[BONE_TAIL][0] += Math.sin(t * 7.2) * 3.5 * iw;
    rot[BONE_TAIL][1] += Math.sin(t * 3.6) * 14.5 * iw;
    rot[BONE_TAIL][2] += Math.sin(t * 3.6) * 15.0 * iw;

    // Ears: subtle breathing bounce + occasional perky ear flick
    const flickL = Math.pow(Math.max(0, Math.sin(t * 1.35)), 10) * 10.0;
    const flickR = Math.pow(Math.max(0, Math.sin(t * 1.35 + 0.45)), 10) * 8.5;
    rot[BONE_EAR_L][2] += (Math.sin(t * 2.4 - 1.2) * 2.6 + flickL) * iw;
    rot[BONE_EAR_R][2] += (-Math.sin(t * 2.4 - 1.2) * 2.6 - flickR) * iw;

    // Brahman hump: gentle breathing rise
    rot[BONE_HUMP][0] += Math.sin(t * 2.4 - 0.9) * 1.6 * iw;
  }

  // --- 2. WALK ANIMATION (bouncy 4-beat diagonal quadruped walk cycle) ---
  if (ww > 0.0005) {
    const phase = params.walkTime * 5.2;

    // Double-frequency body bounce + side-to-side waddle roll & hip-shoulder yaw twist
    const bounce = (Math.abs(Math.sin(phase)) * 0.044 - 0.010) * ms;
    pos[BONE_BODY][1] += bounce * ww;
    rot[BONE_BODY][0] += Math.sin(phase * 2 - 0.55) * 2.2 * ww;
    rot[BONE_BODY][1] += Math.cos(phase) * 3.4 * ww;
    rot[BONE_BODY][2] += Math.sin(phase) * 3.0 * ww;

    // Neck & Head: cheerful rhythmic walk bob & counter-sway
    rot[BONE_NECK][0] += Math.sin(phase * 2 - 0.95) * 4.8 * ww;
    rot[BONE_NECK][1] += -Math.cos(phase) * 2.6 * ww;

    rot[BONE_HEAD][0] += Math.sin(phase * 2 - 1.45) * 6.2 * ww;
    rot[BONE_HEAD][1] += -Math.cos(phase - 0.25) * 3.2 * ww;
    rot[BONE_HEAD][2] += -Math.sin(phase - 0.35) * 2.6 * ww;

    // Diagonal quadruped leg phases (Front-Left paired with Back-Right, Front-Right with Back-Left)
    const applyLegStride = (boneId: number, legPhase: number, sideSign: 1 | -1) => {
      const swing = Math.sin(legPhase); // rx < 0 swings +Z forward
      const cosP = Math.cos(legPhase);
      const lift = Math.pow(Math.max(0, cosP), 0.85);
      const stancePlant = Math.max(0, -cosP);

      // Swing angle around shoulder/hip X axis (-22° forward .. +22° back)
      rot[boneId][0] += -swing * 22.0 * ww;
      rot[boneId][2] += sideSign * lift * 2.5 * ww;
      // Lift hoof cleanly in swing arc, press slightly down against floor during stance bounce
      pos[boneId][1] += (lift * 0.088 * ms - stancePlant * Math.max(0, bounce) * 0.45) * ww;
    };

    applyLegStride(BONE_LEG_FL, phase, 1);
    applyLegStride(BONE_LEG_BR, phase + 0.35, -1);
    applyLegStride(BONE_LEG_FR, phase + Math.PI, -1);
    applyLegStride(BONE_LEG_BL, phase + Math.PI + 0.35, 1);

    // Tail: energetic walk wag
    rot[BONE_TAIL][0] += Math.sin(phase * 2 - 1.1) * 8.0 * ww;
    rot[BONE_TAIL][1] += Math.sin(phase) * 20.0 * ww;
    rot[BONE_TAIL][2] += Math.sin(phase) * 18.0 * ww;

    // Ears: springy bounce on every step
    rot[BONE_EAR_L][0] += Math.cos(phase * 2 - 1.8) * 5.0 * ww;
    rot[BONE_EAR_L][2] += (Math.sin(phase * 2 - 2.0) * 9.5 + 3.0) * ww;
    rot[BONE_EAR_R][0] += Math.cos(phase * 2 - 1.8) * 5.0 * ww;
    rot[BONE_EAR_R][2] += (-Math.sin(phase * 2 - 2.0) * 9.5 - 3.0) * ww;

    // Brahman hump: natural fleshy secondary bounce while walking
    rot[BONE_HUMP][0] += Math.sin(phase * 2 - 1.2) * 3.5 * ww;
    rot[BONE_HUMP][2] += -Math.sin(phase - 0.5) * 2.5 * ww;
  }

  // --- 3. EAT ANIMATION (head dips down with small round "O" mouth to grab food, lifts up to chew with wavy mouth) ---
  let mouthRound = 0;
  let mouthChew = 0;
  let mouthWavePhase = 0;
  let eatDipPitch = 0;
  let eatBodyY = 0;
  let eatBodyZ = 0;

  if (ew > 0.0005) {
    const t = params.eatTime ?? 0;
    const cycleSec = 3.4;
    const p = (((t % cycleSec) + cycleSec) % cycleSec) / cycleSec;

    // Smooth head dip down (p: 0.02..0.17 -> down, 0.17..0.30 -> nibble at ground, 0.30..0.46 -> lift up)
    const dip = smoothstep(0.02, 0.17, p) * (1 - smoothstep(0.30, 0.46, p));
    const upWeight = 1 - dip;

    // Cute double nibble peck while head is at the bottom
    const peckWin = smoothstep(0.14, 0.19, p) * (1 - smoothstep(0.28, 0.33, p));
    const peck = Math.sin(((p - 0.14) / 0.19) * Math.PI * 3.0) * 3.8 * peckWin;

    // Mouth morph cycle: small round "O" while dipping/grabbing food, wavy chewing while head is up
    const grabMask = smoothstep(0.05, 0.15, p) * (1 - smoothstep(0.31, 0.44, p));
    mouthRound = ew * grabMask;
    mouthChew = ew * (1 - grabMask);
    mouthWavePhase = t * 12.0;

    // Spine, shoulders & hump lean gently forward/down toward food; legs will pin 100% to floor below
    eatBodyY = (-dip * 0.032 + upWeight * (Math.sin(t * 2.2) * 0.5 + 0.5) * 0.010) * ms * ew;
    eatBodyZ = dip * 0.030 * ms * ew;
    eatDipPitch = dip * 6.5 * eatDipScale * ew;
    pos[BONE_BODY][1] += eatBodyY;
    pos[BONE_BODY][2] += eatBodyZ;
    rot[BONE_BODY][0] += eatDipPitch;

    // Neck (plus dewlap/gelambir) & Head pitch down to graze, then lift upright to chew rhythmically
    const chewNod = Math.sin(mouthWavePhase) * 3.4 * upWeight;
    const chewYaw = Math.sin(mouthWavePhase * 0.5) * 4.2 * upWeight;
    const chewRoll = Math.cos(mouthWavePhase * 0.5) * 2.4 * upWeight;

    rot[BONE_NECK][0] += (dip * 40.0 * eatDipScale - upWeight * 2.0 + Math.sin(mouthWavePhase - 0.4) * 1.4 * upWeight) * ew;
    rot[BONE_NECK][1] += (Math.sin(t * 1.85) * 2.5 * upWeight + Math.sin(p * Math.PI * 2) * 1.4 * dip) * ew;

    rot[BONE_HEAD][0] += (dip * 31.0 * eatDipScale + peck * eatDipScale - upWeight * 4.0 + chewNod) * ew;
    rot[BONE_HEAD][1] += chewYaw * ew;
    rot[BONE_HEAD][2] += chewRoll * ew;

    // Brahman hump (punuk) leans forward naturally with the neck/shoulder pull & nibbles
    rot[BONE_HUMP][0] += (dip * 11.5 * eatDipScale + peck * 0.4 + Math.sin(mouthWavePhase - 0.6) * 1.4 * upWeight) * ew;

    // Ears tilt slightly forward while grabbing food, bounce happily while chewing
    rot[BONE_EAR_L][0] += (dip * 6.5 - Math.cos(mouthWavePhase) * 2.2 * upWeight) * ew;
    rot[BONE_EAR_R][0] += (dip * 6.5 - Math.cos(mouthWavePhase) * 2.2 * upWeight) * ew;
    rot[BONE_EAR_L][2] += (Math.sin(mouthWavePhase - 0.5) * 4.2 * upWeight + 2.0 * dip) * ew;
    rot[BONE_EAR_R][2] += (-Math.sin(mouthWavePhase - 0.5) * 4.2 * upWeight - 2.0 * dip) * ew;

    // Happy rhythmic tail wag while eating
    rot[BONE_TAIL][0] += Math.sin(t * 7.6) * 4.0 * ew;
    rot[BONE_TAIL][1] += Math.sin(t * 4.1) * 16.5 * ew;
    rot[BONE_TAIL][2] += Math.sin(t * 4.1) * 16.0 * ew;
  }

  // --- 4. HAPPY ANIMATION (double joyful hop, upbeat head tilt, rapid tail wag, ∩∩ eyes + pink blush) ---
  if (hw > 0.0005) {
    const t = params.happyTime ?? 0;
    const cycleSec = 1.8;
    const p = (((t % cycleSec) + cycleSec) % cycleSec) / cycleSec;

    const hop1 = Math.sin(clamp01((p - 0.06) / 0.36) * Math.PI);
    const hop2 = Math.sin(clamp01((p - 0.48) / 0.36) * Math.PI);
    const hop = Math.max(hop1, hop2);
    const sway = Math.sin(p * Math.PI * 2);

    pos[BONE_BODY][1] += (hop * 0.088 + Math.abs(sway) * 0.024) * ms * hw;
    rot[BONE_BODY][0] += -hop * 5.0 * hw;
    rot[BONE_BODY][2] += sway * 3.8 * hw;

    // Legs lift playfully during hops and land squarely on floor at hop == 0
    pos[BONE_LEG_FL][1] += hop * 0.015 * ms * hw;
    pos[BONE_LEG_FR][1] += hop * 0.015 * ms * hw;
    pos[BONE_LEG_BL][1] += hop * 0.010 * ms * hw;
    pos[BONE_LEG_BR][1] += hop * 0.010 * ms * hw;
    rot[BONE_LEG_FL][0] += (hop * 18.0 + hop * 5.0) * hw;
    rot[BONE_LEG_FR][0] += (hop * 14.0 + hop * 5.0) * hw;
    rot[BONE_LEG_BL][0] -= hop * 16.0 * hw;
    rot[BONE_LEG_BR][0] -= hop * 12.0 * hw;

    // Upbeat neck & adorable happy head tilt
    rot[BONE_NECK][0] -= (4.0 + hop * 5.0) * hw;
    rot[BONE_NECK][2] += sway * 2.5 * hw;
    rot[BONE_HEAD][0] -= (5.0 + hop * 6.5) * hw;
    rot[BONE_HEAD][1] += sway * 7.5 * hw;
    rot[BONE_HEAD][2] += sway * 11.0 * hw;

    // Perky ears bounce cheerfully
    const earBounce = Math.abs(Math.sin(p * Math.PI * 4)) * 11.0 + 7.0;
    rot[BONE_EAR_L][2] += earBounce * hw;
    rot[BONE_EAR_R][2] -= earBounce * hw;

    // Rapid celebratory tail wag
    rot[BONE_TAIL][0] += Math.sin(p * Math.PI * 8) * 6.0 * hw;
    rot[BONE_TAIL][1] += Math.sin(p * Math.PI * 8) * 24.0 * hw;
    rot[BONE_TAIL][2] += Math.sin(p * Math.PI * 8) * 20.0 * hw;

    rot[BONE_HUMP][0] -= hop * 3.5 * hw;
    mouthRound += 0.14 * hw * (0.4 + 0.6 * hop);
  }

  // --- 5. REFUSE ANIMATION (recoil step backward, firm left-right head shake, X X cross eyes) ---
  let refuseBackZ = 0;
  let refuseBackY = 0;
  let refusePitch = 0;
  if (rw > 0.0005) {
    const t = params.refuseTime ?? 0;
    const cycleSec = 2.2;
    const p = (((t % cycleSec) + cycleSec) % cycleSec) / cycleSec;

    const backStep = smoothstep(0.05, 0.24, p) * (1 - smoothstep(0.76, 0.95, p));
    const shakeWin = smoothstep(0.16, 0.25, p) * (1 - smoothstep(0.74, 0.84, p));
    const shake = Math.sin(((p - 0.16) / 0.68) * Math.PI * 6.0) * shakeWin;

    // Body steps/leans backward away from milker
    refuseBackZ = -0.14 * ms * backStep * rw;
    refuseBackY = 0.028 * ms * backStep * rw;
    refusePitch = -6.5 * backStep * rw;
    pos[BONE_BODY][2] += refuseBackZ;
    pos[BONE_BODY][1] += refuseBackY;
    rot[BONE_BODY][0] += refusePitch;

    // Quick back-step arcs while stepping back & returning, firm stance during head shake
    const stepArcF =
      (Math.sin(clamp01((p - 0.05) / 0.19) * Math.PI) +
        Math.sin(clamp01((p - 0.76) / 0.19) * Math.PI)) *
      0.55;
    const stepArcB =
      (Math.sin(clamp01((p - 0.08) / 0.19) * Math.PI) +
        Math.sin(clamp01((p - 0.73) / 0.19) * Math.PI)) *
      0.55;

    pos[BONE_LEG_FL][1] += stepArcF * 0.045 * ms * rw;
    pos[BONE_LEG_FR][1] += stepArcF * 0.045 * ms * rw;
    pos[BONE_LEG_BL][1] += stepArcB * 0.040 * ms * rw;
    pos[BONE_LEG_BR][1] += stepArcB * 0.040 * ms * rw;

    // Front legs brace forward slightly against body recoil; hind legs step back cleanly
    rot[BONE_LEG_FL][0] += (-11.0 * backStep - refusePitch) * rw;
    rot[BONE_LEG_FR][0] += (-11.0 * backStep - refusePitch) * rw;
    rot[BONE_LEG_BL][0] += (7.0 * backStep - refusePitch) * rw;
    rot[BONE_LEG_BR][0] += (7.0 * backStep - refusePitch) * rw;

    // Neck & head: stubborn chin tuck + firm 3x left-right NO head shake
    rot[BONE_NECK][0] += 5.0 * backStep * rw;
    rot[BONE_NECK][1] += shake * 11.0 * rw;
    rot[BONE_HEAD][0] += 8.0 * backStep * rw;
    rot[BONE_HEAD][1] += shake * 26.0 * rw;
    rot[BONE_HEAD][2] -= shake * 6.5 * rw;

    // Ears pinned down/back in refusal
    rot[BONE_EAR_L][0] -= 12.0 * backStep * rw;
    rot[BONE_EAR_R][0] -= 12.0 * backStep * rw;
    rot[BONE_EAR_L][2] -= 10.0 * backStep * rw;
    rot[BONE_EAR_R][2] += 10.0 * backStep * rw;

    // Annoyed tail flick
    rot[BONE_TAIL][1] += Math.sin(p * Math.PI * 10) * 12.0 * shakeWin * rw;
  }

  // --- 6. RIGID FACIAL EXPRESSION SWAP (Normal Eyes <-> Happy ∩∩ + Blush / Refuse X X) ---
  const happySwap = smoothstep(0.20, 0.36, hw);
  const refuseSwap = smoothstep(0.20, 0.36, rw);
  const eyeHide = Math.min(1, happySwap + refuseSwap);
  const tuck = getFacialTuckDepth(ms);

  if (eyeHide > 0.0001) {
    pos[BONE_EYE_L][0] += rig.eyeInDirs[0][0] * tuck * eyeHide;
    pos[BONE_EYE_L][1] += rig.eyeInDirs[0][1] * tuck * eyeHide;
    pos[BONE_EYE_L][2] += rig.eyeInDirs[0][2] * tuck * eyeHide;
    pos[BONE_EYE_R][0] += rig.eyeInDirs[1][0] * tuck * eyeHide;
    pos[BONE_EYE_R][1] += rig.eyeInDirs[1][1] * tuck * eyeHide;
    pos[BONE_EYE_R][2] += rig.eyeInDirs[1][2] * tuck * eyeHide;
  }
  if (happySwap > 0.0001) {
    pos[BONE_HAPPY_L][0] -= rig.eyeInDirs[0][0] * tuck * happySwap;
    pos[BONE_HAPPY_L][1] -= rig.eyeInDirs[0][1] * tuck * happySwap;
    pos[BONE_HAPPY_L][2] -= rig.eyeInDirs[0][2] * tuck * happySwap;
    pos[BONE_HAPPY_R][0] -= rig.eyeInDirs[1][0] * tuck * happySwap;
    pos[BONE_HAPPY_R][1] -= rig.eyeInDirs[1][1] * tuck * happySwap;
    pos[BONE_HAPPY_R][2] -= rig.eyeInDirs[1][2] * tuck * happySwap;
  }
  if (refuseSwap > 0.0001) {
    pos[BONE_REFUSE_L][0] -= rig.eyeInDirs[0][0] * tuck * refuseSwap;
    pos[BONE_REFUSE_L][1] -= rig.eyeInDirs[0][1] * tuck * refuseSwap;
    pos[BONE_REFUSE_L][2] -= rig.eyeInDirs[0][2] * tuck * refuseSwap;
    pos[BONE_REFUSE_R][0] -= rig.eyeInDirs[1][0] * tuck * refuseSwap;
    pos[BONE_REFUSE_R][1] -= rig.eyeInDirs[1][1] * tuck * refuseSwap;
    pos[BONE_REFUSE_R][2] -= rig.eyeInDirs[1][2] * tuck * refuseSwap;
  }

  // --- 7. BUILD HIERARCHICAL WORLD SKINNING MATRICES ---
  const mBody = pivotTransform(rig.pivots[BONE_BODY], pos[BONE_BODY], rot[BONE_BODY]);

  // Pin all 4 legs to the ground against the Eat torso pitch & shift (while blending cleanly with Walk)
  if (ew > 0.0005) {
    const bodyEatOnly = pivotTransform(
      rig.pivots[BONE_BODY],
      [0, eatBodyY, eatBodyZ],
      [eatDipPitch, 0, 0]
    );
    const invBodyEat = mat4Invert(bodyEatOnly);
    const legBones = [BONE_LEG_FL, BONE_LEG_FR, BONE_LEG_BL, BONE_LEG_BR];
    const groundPinWeight = ew * (1 - ww);
    for (let i = 0; i < legBones.length; i++) {
      const lb = legBones[i];
      const lp = rig.pivots[lb];
      const compensated = transformPoint(invBodyEat, lp);
      pos[lb][0] += (compensated[0] - lp[0]) * groundPinWeight;
      pos[lb][1] += (compensated[1] - lp[1]) * groundPinWeight;
      pos[lb][2] += (compensated[2] - lp[2]) * groundPinWeight;
      rot[lb][0] -= eatDipPitch * groundPinWeight;
    }
  }

  // Compensate vertical drop from body recoil pitch on Refuse so hooves never sink below floor
  if (rw > 0.0005 && (Math.abs(refusePitch) > 0.01 || Math.abs(refuseBackY) > 0.0001)) {
    const bodyRefuseOnly = pivotTransform(
      rig.pivots[BONE_BODY],
      [0, refuseBackY, 0],
      [refusePitch, 0, 0]
    );
    const invBodyRefuse = mat4Invert(bodyRefuseOnly);
    const legBones = [BONE_LEG_FL, BONE_LEG_FR, BONE_LEG_BL, BONE_LEG_BR];
    const pinW = rw * (1 - ww);
    for (let i = 0; i < legBones.length; i++) {
      const lb = legBones[i];
      const lp = rig.pivots[lb];
      const compensated = transformPoint(invBodyRefuse, lp);
      pos[lb][1] += (compensated[1] - lp[1]) * pinW;
    }
  }

  const mNeck = mat4Multiply(
    mBody,
    pivotTransform(rig.pivots[BONE_NECK], pos[BONE_NECK], rot[BONE_NECK])
  );
  const mHead = mat4Multiply(
    mNeck,
    pivotTransform(rig.pivots[BONE_HEAD], pos[BONE_HEAD], rot[BONE_HEAD])
  );
  const mLegFL = mat4Multiply(
    mBody,
    pivotTransform(rig.pivots[BONE_LEG_FL], pos[BONE_LEG_FL], rot[BONE_LEG_FL])
  );
  const mLegFR = mat4Multiply(
    mBody,
    pivotTransform(rig.pivots[BONE_LEG_FR], pos[BONE_LEG_FR], rot[BONE_LEG_FR])
  );
  const mLegBL = mat4Multiply(
    mBody,
    pivotTransform(rig.pivots[BONE_LEG_BL], pos[BONE_LEG_BL], rot[BONE_LEG_BL])
  );
  const mLegBR = mat4Multiply(
    mBody,
    pivotTransform(rig.pivots[BONE_LEG_BR], pos[BONE_LEG_BR], rot[BONE_LEG_BR])
  );
  const mTail = mat4Multiply(
    mBody,
    pivotTransform(rig.pivots[BONE_TAIL], pos[BONE_TAIL], rot[BONE_TAIL])
  );
  const mEarL = mat4Multiply(
    mHead,
    pivotTransform(rig.pivots[BONE_EAR_L], pos[BONE_EAR_L], rot[BONE_EAR_L])
  );
  const mEarR = mat4Multiply(
    mHead,
    pivotTransform(rig.pivots[BONE_EAR_R], pos[BONE_EAR_R], rot[BONE_EAR_R])
  );
  const mHump = mat4Multiply(
    mBody,
    pivotTransform(rig.pivots[BONE_HUMP], pos[BONE_HUMP], rot[BONE_HUMP])
  );
  const mEyeL = mat4Multiply(
    mHead,
    pivotTransform(rig.pivots[BONE_EYE_L], pos[BONE_EYE_L], rot[BONE_EYE_L])
  );
  const mEyeR = mat4Multiply(
    mHead,
    pivotTransform(rig.pivots[BONE_EYE_R], pos[BONE_EYE_R], rot[BONE_EYE_R])
  );
  const mHappyL = mat4Multiply(
    mHead,
    pivotTransform(rig.pivots[BONE_HAPPY_L], pos[BONE_HAPPY_L], rot[BONE_HAPPY_L])
  );
  const mHappyR = mat4Multiply(
    mHead,
    pivotTransform(rig.pivots[BONE_HAPPY_R], pos[BONE_HAPPY_R], rot[BONE_HAPPY_R])
  );
  const mRefuseL = mat4Multiply(
    mHead,
    pivotTransform(rig.pivots[BONE_REFUSE_L], pos[BONE_REFUSE_L], rot[BONE_REFUSE_L])
  );
  const mRefuseR = mat4Multiply(
    mHead,
    pivotTransform(rig.pivots[BONE_REFUSE_R], pos[BONE_REFUSE_R], rot[BONE_REFUSE_R])
  );

  const all: Float32Array[] = [
    mBody,
    mNeck,
    mHead,
    mLegFL,
    mLegFR,
    mLegBL,
    mLegBR,
    mTail,
    mEarL,
    mEarR,
    mHump,
    mEyeL,
    mEyeR,
    mHappyL,
    mHappyR,
    mRefuseL,
    mRefuseR,
  ];

  // Radial FurCollar bones (children of Neck): inward cinch + flat fold along neck skin (0 scale!)
  const cinchDepth = 0.078 * ms * cfw;
  const dropDepth = 0.016 * ms * cfw;
  const foldAngleDeg = 22.0 * cfw;
  for (let k = 0; k < FUR_COLLAR_BONE_COUNT; k++) {
    const bIdx = BONE_FUR_COLLAR_0 + k;
    if (cfw <= 0.0005) {
      all.push(mNeck);
    } else {
      const rDir = rig.collarRadialDirs[k];
      const foldAxis = cross3(rig.collarAxis, rDir);
      const dPos: Vec3 = [
        -rDir[0] * cinchDepth - rig.collarAxis[0] * dropDepth,
        -rDir[1] * cinchDepth - rig.collarAxis[1] * dropDepth,
        -rDir[2] * cinchDepth - rig.collarAxis[2] * dropDepth,
      ];
      all.push(
        mat4Multiply(
          mNeck,
          pivotAxisAngleTransform(rig.pivots[bIdx], dPos, foldAxis, foldAngleDeg)
        )
      );
    }
  }

  for (let b = 0; b < MAX_BONES; b++) {
    out.set(all[b], b * 16);
  }
  return {
    boneMatrices: out,
    mouthRound,
    mouthChew,
    mouthWavePhase,
  };
}

export function evaluateBoneMatrices(
  rig: AnimalRig,
  params: BonePoseEvalParams,
  out: Float32Array = new Float32Array(MAX_BONES * 16)
): Float32Array {
  return evaluateAnimalAnimation(rig, params, out).boneMatrices;
}
