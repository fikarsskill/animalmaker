import {
  computePointSkinWeights,
  extractAnimalRigFromPrims,
} from './animation';
import {
  cross3,
  dot3,
  normalize3,
  transformPoint,
} from './math';
import type { GeneratedMesh } from './marchingCubes';
import {
  BONE_FUR_COLLAR_0,
  FUR_COLLAR_BONE_COUNT,
  type CompiledScene,
} from './sdf';
import type { Vec3 } from '../types/animal';

export interface FurPrototypeGeometry {
  positions: Float32Array;
  normals: Float32Array;
  uvT: Float32Array;
  indices: Uint16Array;
  wireIndices: Uint16Array;
  quadCountPerInstance: number;
  triCountPerInstance: number;
}

export interface FurInstanceBuffers {
  instanceCount: number;
  /** Packed 16 floats per instance (mat4 column-major) */
  modelMatrices: Float32Array;
  /** Packed 3 floats per instance (RGB linear-ready sRGB 0..1) */
  colors: Float32Array;
  /** Packed 4 floats per instance: roughness, tipLightness, swayPhase, droopAmount */
  meta: Float32Array;
  /** Packed 4 floats per instance: bone indices */
  boneIndices: Float32Array;
  /** Packed 4 floats per instance: bone weights */
  boneWeights: Float32Array;
  totalQuads: number;
  totalTris: number;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * 3-segment solid 4-sided fur tuft prototype (12 quads = 24 tris per tuft):
 * - Root tucked slightly inward (-0.12) so tufts never float
 * - Swells softly at mid-lower segment, curves gently inward toward coat, tapers to crisp point
 * - Stores uUvT (0 at root -> 1 at tip) for root-dark AO gradient and vertex wind sway
 */
export function buildFurClumpPrototype(): FurPrototypeGeometry {
  const segs = 4;
  const rings = [
    { y: -0.10, rx: 1.00, rz: 0.62, zOff: 0.00, t: 0.0 },
    { y: 0.34, rx: 0.90, rz: 0.62, zOff: 0.13, t: 0.34 },
    { y: 0.70, rx: 0.48, rz: 0.38, zOff: 0.05, t: 0.70 },
    { y: 1.00, rx: 0.04, rz: 0.04, zOff: -0.10, t: 1.0 },
  ];

  const ringPts: { p: Vec3; n: Vec3; t: number }[][] = [];
  for (let i = 0; i < rings.length; i++) {
    const cur = rings[i];
    const prev = rings[Math.max(0, i - 1)];
    const next = rings[Math.min(rings.length - 1, i + 1)];
    const dy = next.y - prev.y || 0.1;
    const dz = next.zOff - prev.zOff;
    const dr = (next.rx - prev.rx) * 0.5;
    const tang = normalize3([0, dy, dz]);
    const row: { p: Vec3; n: Vec3; t: number }[] = [];

    for (let j = 0; j < segs; j++) {
      const th = (j / segs) * Math.PI * 2;
      const ct = Math.cos(th);
      const st = Math.sin(th);
      const px = ct * cur.rx;
      const py = cur.y;
      const pz = cur.zOff + st * cur.rz;
      const nx = (ct / Math.max(0.05, cur.rx)) * dy;
      const nz = (st / Math.max(0.05, cur.rz)) * dy;
      const n = normalize3([nx - tang[0] * dr, -tang[1] * dr * 0.5, nz - tang[2] * dr]);
      row.push({ p: [px, py, pz], n, t: cur.t });
    }
    ringPts.push(row);
  }

  const pos: number[] = [];
  const norm: number[] = [];
  const uvT: number[] = [];
  const indices: number[] = [];
  const wireIndices: number[] = [];

  for (let i = 0; i < rings.length; i++) {
    for (let j = 0; j < segs; j++) {
      const v = ringPts[i][j];
      pos.push(v.p[0], v.p[1], v.p[2]);
      norm.push(v.n[0], v.n[1], v.n[2]);
      uvT.push(v.t);
    }
  }

  for (let i = 0; i < rings.length - 1; i++) {
    for (let j = 0; j < segs; j++) {
      const jn = (j + 1) % segs;
      const a = i * segs + j;
      const b = (i + 1) * segs + j;
      const d = (i + 1) * segs + jn;
      const e = i * segs + jn;
      // Outward CCW winding
      indices.push(a, b, d, a, d, e);
      // Quad-only wireframe edges
      wireIndices.push(a, b, b, d, a, e);
    }
  }

  return {
    positions: new Float32Array(pos),
    normals: new Float32Array(norm),
    uvT: new Float32Array(uvT),
    indices: new Uint16Array(indices),
    wireIndices: new Uint16Array(wireIndices),
    quadCountPerInstance: (rings.length - 1) * segs, // 12 quads
    triCountPerInstance: (rings.length - 1) * segs * 2, // 24 tris
  };
}

interface RawTuftInstance {
  pos: Vec3;
  normal: Vec3;
  dirY: Vec3;
  dirZ: Vec3;
  dirX: Vec3;
  length: number;
  thickness: number;
  rollAngle: number;
  color: Vec3;
  droopAmount: number;
  swayPhase: number;
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export function generateFurInstances(
  sdfMesh: GeneratedMesh,
  compiled: CompiledScene
): FurInstanceBuffers {
  const fur = compiled.furCoat;
  if (!fur.enabled || sdfMesh.vertexCount < 3) {
    return {
      instanceCount: 0,
      modelMatrices: new Float32Array(0),
      colors: new Float32Array(0),
      meta: new Float32Array(0),
      boneIndices: new Float32Array(0),
      boneWeights: new Float32Array(0),
      totalQuads: 0,
      totalTris: 0,
    };
  }

  const params = fur.params;
  const rand = mulberry32(params.seed || 42);
  const triCount = Math.floor(sdfMesh.vertexCount / 3);
  const pos = sdfMesh.positions;
  const norm = sdfMesh.normals;

  // Compute area-weighted CDF and overall vertical bounds of SDF surface
  const cdf = new Float64Array(triCount);
  let totalArea = 0;
  let minY = Infinity;
  let maxY = -Infinity;

  for (let t = 0; t < triCount; t++) {
    const i0 = t * 9;
    const ax = pos[i0], ay = pos[i0 + 1], az = pos[i0 + 2];
    const bx = pos[i0 + 3], by = pos[i0 + 4], bz = pos[i0 + 5];
    const cx = pos[i0 + 6], cy = pos[i0 + 7], cz = pos[i0 + 8];
    if (ay < minY) minY = ay;
    if (by < minY) minY = by;
    if (cy < minY) minY = cy;
    if (ay > maxY) maxY = ay;
    if (by > maxY) maxY = by;
    if (cy > maxY) maxY = cy;

    const abx = bx - ax, aby = by - ay, abz = bz - az;
    const acx = cx - ax, acy = cy - ay, acz = cz - az;
    const cxp = aby * acz - abz * acy;
    const cyp = abz * acx - abx * acz;
    const czp = abx * acy - aby * acx;
    const area = 0.5 * Math.hypot(cxp, cyp, czp);
    totalArea += area;
    cdf[t] = totalArea;
  }

  if (totalArea <= 1e-6) {
    return {
      instanceCount: 0,
      modelMatrices: new Float32Array(0),
      colors: new Float32Array(0),
      meta: new Float32Array(0),
      boneIndices: new Float32Array(0),
      boneWeights: new Float32Array(0),
      totalQuads: 0,
      totalTris: 0,
    };
  }

  const pickTriangle = (): number => {
    const r = rand() * totalArea;
    let lo = 0;
    let hi = triCount - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (cdf[mid] < r) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  };

  // Spatial hash for fast 3D Poisson disk minimum-distance checks
  const targetCount = Math.max(80, Math.min(700, Math.round(params.density)));
  const baseMinDist = Math.max(
    0.052,
    Math.min(0.17, Math.sqrt(totalArea / (targetCount * 1.6)))
  );
  const cellSize = baseMinDist;
  const grid = new Map<string, Vec3[]>();

  const checkAndInsert = (pt: Vec3, minDist: number): boolean => {
    const r2 = minDist * minDist;
    const gx = Math.floor(pt[0] / cellSize);
    const gy = Math.floor(pt[1] / cellSize);
    const gz = Math.floor(pt[2] / cellSize);
    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dz = -1; dz <= 1; dz++) {
          const bucket = grid.get(`${gx + dx},${gy + dy},${gz + dz}`);
          if (!bucket) continue;
          for (let k = 0; k < bucket.length; k++) {
            const q = bucket[k];
            const d2 =
              (pt[0] - q[0]) ** 2 + (pt[1] - q[1]) ** 2 + (pt[2] - q[2]) ** 2;
            if (d2 < r2) return false;
          }
        }
      }
    }
    const key = `${gx},${gy},${gz}`;
    const list = grid.get(key);
    if (list) list.push(pt);
    else grid.set(key, [pt]);
    return true;
  };

  const instances: RawTuftInstance[] = [];

  const evaluateCandidate = (pt: Vec3, nrm: Vec3, bangsOnly: boolean): boolean => {
    // 1. Exclude hoof / sole zone at the bottom of legs
    if (pt[1] < minY + 0.088) return false;

    // 2. Exclude muzzle (snout) so nostrils & smile remain completely crisp
    if (fur.snoutWorldPos) {
      const sx = (pt[0] - fur.snoutWorldPos[0]) / Math.max(0.08, fur.snoutScale[0] * 1.12);
      const sy = (pt[1] - fur.snoutWorldPos[1]) / Math.max(0.08, fur.snoutScale[1] * 1.15);
      const sz = (pt[2] - fur.snoutWorldPos[2]) / Math.max(0.08, fur.snoutScale[2] * 1.25);
      if (sx * sx + sy * sy + sz * sz < 1.0) return false;
    }

    const headLocal = transformPoint(fur.invHeadMatrix, pt);
    const bodyLocal = transformPoint(fur.invBodyMatrix, pt);
    const headR = Math.hypot(
      headLocal[0] / Math.max(0.1, fur.headScale[0]),
      headLocal[1] / Math.max(0.1, fur.headScale[1]),
      headLocal[2] / Math.max(0.1, fur.headScale[2])
    );
    const isOnHead = fur.headWorldPos !== null && headR < 1.22;

    // Highland forehead bangs region (brow above eyes sweeping forward-down)
    const isBangsZone =
      isOnHead &&
      headLocal[1] > 0.08 &&
      headLocal[2] > -0.08 &&
      Math.abs(headLocal[0]) < fur.headScale[0] * 0.86;

    if (bangsOnly && !isBangsZone) return false;
    if (!bangsOnly && isBangsZone) return false;

    // 3. Exclude immediate eye socket area (bangs above still drape over brow!)
    if (!isBangsZone) {
      for (const eyeP of fur.eyeWorldPositions) {
        const dEye = Math.hypot(pt[0] - eyeP[0], pt[1] - eyeP[1], pt[2] - eyeP[2]);
        if (dEye < 0.11) return false;
      }
    }

    // 4. Region-specific length, thickness & spacing
    let lenMult = 0.96;
    let thickMult = 1.0;
    let localMinDist = baseMinDist;
    let customBias: Vec3 | null = null;
    let outwardPush = 0;

    if (isBangsZone) {
      const centerWeight = 1.0 - smoothstep(0.0, fur.headScale[0] * 0.86, Math.abs(headLocal[0]));
      lenMult = params.bangsLength * (0.78 + 0.38 * centerWeight);
      thickMult = 1.06;
      localMinDist = baseMinDist * 0.62;
      // Sweep bangs forward and down over the brow & eyes
      customBias = normalize3([headLocal[0] * 0.35, -0.58, 0.82]);
      outwardPush = 0.012;
    } else if (isOnHead) {
      if (headLocal[1] < 0.04 && headLocal[2] > 0.08) {
        // Short soft cheek fur near face
        lenMult = 0.48;
        thickMult = 0.82;
      } else {
        // Crown & back of head
        lenMult = 0.92;
        thickMult = 0.95;
      }
    } else {
      // Body & neck regions
      const skirtBlend = 1.0 - smoothstep(-0.34, 0.04, bodyLocal[1]);
      const chestBlend = smoothstep(0.18, 0.48, bodyLocal[2]) * (1.0 - smoothstep(0.05, 0.35, bodyLocal[1]));
      lenMult = 0.94 + (params.skirtLength - 0.94) * skirtBlend + chestBlend * 0.22;
      thickMult = 1.0 + skirtBlend * 0.12;
    }

    if (lenMult < 0.08) return false;

    const jitterScale = 0.8 + rand() * 0.4; // +/-20% organic size variation
    let finalLen = params.length * lenMult * jitterScale;
    const finalThick = params.thickness * thickMult * (0.85 + rand() * 0.3);

    if (!checkAndInsert(pt, localMinDist)) return false;

    // 5. Shingled orientation: blend outward normal + downhill surface tangent (never cancels on top!)
    let tangentDown: Vec3;
    if (customBias) {
      tangentDown = customBias;
    } else {
      const down: Vec3 = [0, -1, 0];
      const dDot = dot3(down, nrm);
      const proj: Vec3 = [
        down[0] - nrm[0] * dDot,
        down[1] - nrm[1] * dDot,
        down[2] - nrm[2] * dDot,
      ];
      const projLen = Math.hypot(proj[0], proj[1], proj[2]);
      if (projLen < 0.12) {
        // Spine/crown parting: flow softly outward to left & right flanks
        const sideSign = pt[0] >= 0 ? 1 : -1;
        tangentDown = normalize3([sideSign * 0.85, -0.35, 0.15]);
      } else {
        tangentDown = [proj[0] / projLen, proj[1] / projLen, proj[2] / projLen];
      }
    }

    const grav = clamp01(params.gravity);
    const dirY = normalize3([
      nrm[0] * (1.0 - grav * 0.68) + tangentDown[0] * (grav * 0.88),
      nrm[1] * (1.0 - grav * 0.68) + tangentDown[1] * (grav * 0.88),
      nrm[2] * (1.0 - grav * 0.68) + tangentDown[2] * (grav * 0.88),
    ]);

    // Prevent belly/leg skirt tips (including gravity droop) from dipping below hoof soles
    const droopFactor = 0.14 + 0.12 * grav;
    const downSlope = Math.max(0, -dirY[1]) + droopFactor;
    if (!isBangsZone && bodyLocal[1] < 0.05 && downSlope > 0.08) {
      const safeFloorY = minY - 0.015;
      const maxLenForFloor = Math.max(0.05, (pt[1] - safeFloorY) / downSlope);
      finalLen = Math.min(finalLen, maxLenForFloor);
    }

    // Outward Z axis perpendicular to dirY
    const dYZ = dot3(nrm, dirY);
    let dirZ = [
      nrm[0] - dirY[0] * dDotSafe(dYZ),
      nrm[1] - dirY[1] * dDotSafe(dYZ),
      nrm[2] - dirY[2] * dDotSafe(dYZ),
    ] as Vec3;
    if (Math.hypot(dirZ[0], dirZ[1], dirZ[2]) < 1e-4) {
      dirZ = [0, 0, 1];
    } else {
      dirZ = normalize3(dirZ);
    }
    const dirX = normalize3(cross3(dirY, dirZ));

    // Organic per-clump color jitter (+/-9% brightness & subtle warm shift)
    const cShift = (rand() - 0.5) * 0.16;
    const warmShift = (rand() - 0.5) * 0.05;
    const col: Vec3 = [
      clamp01(fur.color[0] * (1 + cShift + warmShift)),
      clamp01(fur.color[1] * (1 + cShift)),
      clamp01(fur.color[2] * (1 + cShift - warmShift)),
    ];

    // Shingling micro-lift: higher tufts sit slightly prouder to overlap lower tufts like roof tiles
    const heightNorm = clamp01((pt[1] - minY) / Math.max(0.2, maxY - minY));
    const shingleLift = 0.004 * heightNorm + outwardPush;
    const rootedPos: Vec3 = [
      pt[0] + nrm[0] * shingleLift,
      pt[1] + nrm[1] * shingleLift,
      pt[2] + nrm[2] * shingleLift,
    ];

    instances.push({
      pos: rootedPos,
      normal: nrm,
      dirY,
      dirZ,
      dirX,
      length: finalLen,
      thickness: finalThick,
      rollAngle: (rand() - 0.5) * 0.55,
      color: col,
      droopAmount: finalLen * (0.14 + 0.12 * grav),
      swayPhase: pt[0] * 4.2 + pt[2] * 3.1 + rand() * 1.8,
    });

    return true;
  };

  function dDotSafe(v: number): number {
    return Math.max(-0.98, Math.min(0.98, v));
  }

  // Pass 1: Dense Highland forehead bangs
  if (params.bangsLength > 0.15) {
    const bangAttempts = 1200;
    const maxBangs = Math.min(68, Math.round(targetCount * 0.16));
    let bangCount = 0;
    for (let a = 0; a < bangAttempts && bangCount < maxBangs; a++) {
      const t = pickTriangle();
      let u = rand(), v = rand();
      if (u + v > 1) { u = 1 - u; v = 1 - v; }
      const w = 1 - u - v;
      const i0 = t * 9;
      const pt: Vec3 = [
        pos[i0] * w + pos[i0 + 3] * u + pos[i0 + 6] * v,
        pos[i0 + 1] * w + pos[i0 + 4] * u + pos[i0 + 7] * v,
        pos[i0 + 2] * w + pos[i0 + 5] * u + pos[i0 + 8] * v,
      ];
      const nrm = normalize3([
        norm[i0] * w + norm[i0 + 3] * u + norm[i0 + 6] * v,
        norm[i0 + 1] * w + norm[i0 + 4] * u + norm[i0 + 7] * v,
        norm[i0 + 2] * w + norm[i0 + 5] * u + norm[i0 + 8] * v,
      ]);
      if (evaluateCandidate(pt, nrm, true)) bangCount++;
    }
  }

  // Pass 2: Main body, neck, cheeks & Yak/Highland skirt fur
  const maxAttempts = targetCount * 36;
  for (let a = 0; a < maxAttempts && instances.length < targetCount; a++) {
    const t = pickTriangle();
    let u = rand(), v = rand();
    if (u + v > 1) { u = 1 - u; v = 1 - v; }
    const w = 1 - u - v;
    const i0 = t * 9;
    const pt: Vec3 = [
      pos[i0] * w + pos[i0 + 3] * u + pos[i0 + 6] * v,
      pos[i0 + 1] * w + pos[i0 + 4] * u + pos[i0 + 7] * v,
      pos[i0 + 2] * w + pos[i0 + 5] * u + pos[i0 + 8] * v,
    ];
    const nrm = normalize3([
      norm[i0] * w + norm[i0 + 3] * u + norm[i0 + 6] * v,
      norm[i0 + 1] * w + norm[i0 + 4] * u + norm[i0 + 7] * v,
      norm[i0 + 2] * w + norm[i0 + 5] * u + norm[i0 + 8] * v,
    ]);
    evaluateCandidate(pt, nrm, false);
  }

  // Sort bottom-to-top for clean shingle ordering
  instances.sort((a, b) => a.pos[1] - b.pos[1]);

  const count = instances.length;
  const modelMatrices = new Float32Array(count * 16);
  const colors = new Float32Array(count * 3);
  const meta = new Float32Array(count * 4);
  const boneIndices = new Float32Array(count * 4);
  const boneWeights = new Float32Array(count * 4);
  const rig = extractAnimalRigFromPrims(compiled.sdfPrims, compiled);

  for (let i = 0; i < count; i++) {
    const inst = instances[i];
    const cr = Math.cos(inst.rollAngle);
    const sr = Math.sin(inst.rollAngle);
    // Rotate X/Z subtly around dirY for organic non-uniform alignment
    const rx: Vec3 = [
      inst.dirX[0] * cr + inst.dirZ[0] * sr,
      inst.dirX[1] * cr + inst.dirZ[1] * sr,
      inst.dirX[2] * cr + inst.dirZ[2] * sr,
    ];
    const rz: Vec3 = [
      -inst.dirX[0] * sr + inst.dirZ[0] * cr,
      -inst.dirX[1] * sr + inst.dirZ[1] * cr,
      -inst.dirX[2] * sr + inst.dirZ[2] * cr,
    ];

    const mOff = i * 16;
    // Column 0: X * thickness
    modelMatrices[mOff + 0] = rx[0] * inst.thickness;
    modelMatrices[mOff + 1] = rx[1] * inst.thickness;
    modelMatrices[mOff + 2] = rx[2] * inst.thickness;
    modelMatrices[mOff + 3] = 0;
    // Column 1: Y * length
    modelMatrices[mOff + 4] = inst.dirY[0] * inst.length;
    modelMatrices[mOff + 5] = inst.dirY[1] * inst.length;
    modelMatrices[mOff + 6] = inst.dirY[2] * inst.length;
    modelMatrices[mOff + 7] = 0;
    // Column 2: Z * thickness
    modelMatrices[mOff + 8] = rz[0] * inst.thickness;
    modelMatrices[mOff + 9] = rz[1] * inst.thickness;
    modelMatrices[mOff + 10] = rz[2] * inst.thickness;
    modelMatrices[mOff + 11] = 0;
    // Column 3: translation
    modelMatrices[mOff + 12] = inst.pos[0];
    modelMatrices[mOff + 13] = inst.pos[1];
    modelMatrices[mOff + 14] = inst.pos[2];
    modelMatrices[mOff + 15] = 1;

    const cOff = i * 3;
    colors[cOff] = inst.color[0];
    colors[cOff + 1] = inst.color[1];
    colors[cOff + 2] = inst.color[2];

    const tOff = i * 4;
    meta[tOff] = fur.roughness;
    meta[tOff + 1] = params.tipLightness;
    meta[tOff + 2] = inst.swayPhase;
    meta[tOff + 3] = inst.droopAmount;

    const skin = computePointSkinWeights(
      inst.pos[0],
      inst.pos[1],
      inst.pos[2],
      compiled.sdfPrims,
      rig
    );

    // Blend fur tufts in the neck collar band onto the 6 radial FurCollar bones
    const dx = inst.pos[0] - rig.collarCenter[0];
    const dy = inst.pos[1] - rig.collarCenter[1];
    const dz = inst.pos[2] - rig.collarCenter[2];
    const axial = dx * rig.collarAxis[0] + dy * rig.collarAxis[1] + dz * rig.collarAxis[2];
    const rxVec = dx - rig.collarAxis[0] * axial;
    const ryVec = dy - rig.collarAxis[1] * axial;
    const rzVec = dz - rig.collarAxis[2] * axial;
    const radLen = Math.hypot(rxVec, ryVec, rzVec);
    const midAx =
      axial +
      (inst.dirY[0] * rig.collarAxis[0] +
        inst.dirY[1] * rig.collarAxis[1] +
        inst.dirY[2] * rig.collarAxis[2]) *
        (inst.length * 0.42);
    const bandHalf = Math.max(0.16 * rig.scale, rig.collarRadius * 0.48);
    const effAxial =
      Math.abs(axial) > bandHalf * 1.15
        ? Math.abs(axial)
        : axial * midAx <= 0
          ? 0
          : Math.min(Math.abs(axial), Math.abs(midAx));
    const axialMask = 1 - smoothstep(bandHalf * 0.42, bandHalf, effAxial);
    const radialMask =
      1 - smoothstep(rig.collarRadius * 1.45, rig.collarRadius * 1.88, radLen);
    let collarW = clamp01(axialMask * radialMask);
    if (collarW > 0.88) collarW = 1.0;

    if (collarW > 0.02 && radLen > 1e-4 && rig.collarRadialDirs.length === FUR_COLLAR_BONE_COUNT) {
      const uAxis = rig.collarRadialDirs[0];
      const vAxis = normalize3(cross3(rig.collarAxis, uAxis));
      const cu = rxVec * uAxis[0] + ryVec * uAxis[1] + rzVec * uAxis[2];
      const cv = rxVec * vAxis[0] + ryVec * vAxis[1] + rzVec * vAxis[2];
      let ang = Math.atan2(cv, cu);
      if (ang < 0) ang += Math.PI * 2;
      const sectorF = (ang / (Math.PI * 2)) * FUR_COLLAR_BONE_COUNT;
      const k0 = Math.floor(sectorF) % FUR_COLLAR_BONE_COUNT;
      const k1 = (k0 + 1) % FUR_COLLAR_BONE_COUNT;
      const frac = sectorF - Math.floor(sectorF);
      const w0 = collarW * (1 - frac);
      const w1 = collarW * frac;
      const rem = 1 - collarW;
      if (rem <= 1e-4) {
        boneIndices[tOff] = BONE_FUR_COLLAR_0 + k0;
        boneIndices[tOff + 1] = BONE_FUR_COLLAR_0 + k1;
        boneIndices[tOff + 2] = 0;
        boneIndices[tOff + 3] = 0;
        boneWeights[tOff] = 1 - frac;
        boneWeights[tOff + 1] = frac;
        boneWeights[tOff + 2] = 0;
        boneWeights[tOff + 3] = 0;
      } else {
        boneIndices[tOff] = BONE_FUR_COLLAR_0 + k0;
        boneIndices[tOff + 1] = BONE_FUR_COLLAR_0 + k1;
        boneIndices[tOff + 2] = skin.idx[0];
        boneIndices[tOff + 3] = 0;
        boneWeights[tOff] = w0;
        boneWeights[tOff + 1] = w1;
        boneWeights[tOff + 2] = rem;
        boneWeights[tOff + 3] = 0;
      }
    } else {
      boneIndices[tOff] = skin.idx[0];
      boneIndices[tOff + 1] = skin.idx[1];
      boneIndices[tOff + 2] = skin.idx[2];
      boneIndices[tOff + 3] = skin.idx[3];
      boneWeights[tOff] = skin.wgt[0];
      boneWeights[tOff + 1] = skin.wgt[1];
      boneWeights[tOff + 2] = skin.wgt[2];
      boneWeights[tOff + 3] = skin.wgt[3];
    }
  }

  return {
    instanceCount: count,
    modelMatrices,
    colors,
    meta,
    boneIndices,
    boneWeights,
    totalQuads: count * 12,
    totalTris: count * 24,
  };
}

/**
 * Bakes instanced 3D quad-prism fur tufts into standard quad OBJ lines for export.
 */
export function appendBakedFurObjLines(
  proto: FurPrototypeGeometry,
  fur: FurInstanceBuffers,
  startVertexOffset: number,
  lines: string[]
): number {
  if (fur.instanceCount === 0) return startVertexOffset;
  lines.push('g Stylized_Fur_Coat');
  let vOffset = startVertexOffset;
  const vCount = proto.positions.length / 3;
  const p = proto.positions;
  const n = proto.normals;
  const mats = fur.modelMatrices;
  const cols = fur.colors;
  const idx = proto.indices;

  for (let inst = 0; inst < fur.instanceCount; inst++) {
    const mOff = inst * 16;
    const cOff = inst * 3;
    const droop = fur.meta[inst * 4 + 3];
    const r = cols[cOff], g = cols[cOff + 1], b = cols[cOff + 2];

    for (let v = 0; v < vCount; v++) {
      const lx = p[v * 3], ly = p[v * 3 + 1], lz = p[v * 3 + 2];
      const t = proto.uvT[v];
      const wx = mats[mOff] * lx + mats[mOff + 4] * ly + mats[mOff + 8] * lz + mats[mOff + 12];
      const wy = mats[mOff + 1] * lx + mats[mOff + 5] * ly + mats[mOff + 9] * lz + mats[mOff + 13] - t * t * droop;
      const wz = mats[mOff + 2] * lx + mats[mOff + 6] * ly + mats[mOff + 10] * lz + mats[mOff + 14];

      const nlx = n[v * 3], nly = n[v * 3 + 1], nlz = n[v * 3 + 2];
      const wnx = mats[mOff] * nlx + mats[mOff + 4] * nly + mats[mOff + 8] * nlz;
      const wny = mats[mOff + 1] * nlx + mats[mOff + 5] * nly + mats[mOff + 9] * nlz;
      const wnz = mats[mOff + 2] * nlx + mats[mOff + 6] * nly + mats[mOff + 10] * nlz;
      const nLen = Math.hypot(wnx, wny, wnz) || 1;

      lines.push(
        `v ${wx.toFixed(5)} ${wy.toFixed(5)} ${wz.toFixed(5)} ${r.toFixed(4)} ${g.toFixed(4)} ${b.toFixed(4)}`
      );
      lines.push(
        `vn ${(wnx / nLen).toFixed(5)} ${(wny / nLen).toFixed(5)} ${(wnz / nLen).toFixed(5)}`
      );
    }

    // Output true quads (two triangles per quad in proto.indices: every 6 indices = 1 quad [a,b,d, a,d,e])
    for (let k = 0; k < idx.length; k += 6) {
      const a = vOffset + idx[k];
      const b = vOffset + idx[k + 1];
      const d = vOffset + idx[k + 2];
      const e = vOffset + idx[k + 5];
      lines.push(`f ${a}//${a} ${b}//${b} ${d}//${d} ${e}//${e}`);
    }

    vOffset += vCount;
  }

  return vOffset;
}
