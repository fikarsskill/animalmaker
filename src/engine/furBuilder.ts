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
  evaluateSdfDistance,
  FUR_COLLAR_BONE_COUNT,
  type CompiledScene,
} from './sdf';
import type { Vec3 } from '../types/animal';

const FUR_COVER = 1.15;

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
 * 4-segment watertight 4-sided fur tuft prototype (16 quads = 32 tris per tuft):
 * - Sealed root tip (-0.14) and tapered root collar (-0.05) tucked inward (-Z) so roots stay buried in skin
 * - Swells softly at mid-lower segment, curves gently toward coat, tapers to crisp point
 * - Stores uUvT (0 at root -> 1 at tip) for root-dark AO gradient and vertex wind sway
 */
export function buildFurClumpPrototype(): FurPrototypeGeometry {
  const segs = 4;
  const rings = [
    { y: -0.14, rx: 0.015, rz: 0.015, zOff: -0.24, t: 0.0 },
    { y: -0.05, rx: 0.82,  rz: 0.42,  zOff: -0.22, t: 0.0 },
    { y: 0.16,  rx: 1.18,  rz: 0.64,  zOff: -0.04, t: 0.18 },
    { y: 0.60,  rx: 0.62,  rz: 0.44,  zOff: 0.06,  t: 0.64 },
    { y: 1.00,  rx: 0.03,  rz: 0.03,  zOff: -0.10, t: 1.0 },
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
    quadCountPerInstance: (rings.length - 1) * segs, // 16 quads
    triCountPerInstance: (rings.length - 1) * segs * 2, // 32 tris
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
  const rand = mulberry32(1337);
  const triCount = Math.floor(sdfMesh.vertexCount / 3);
  const pos = sdfMesh.positions;
  const norm = sdfMesh.normals;

  // Compute triangle areas, max edge lengths, and overall vertical bounds of SDF surface
  const triArea = new Float64Array(triCount);
  const triMaxEdge = new Float32Array(triCount);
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
    const bcx = cx - bx, bcy = cy - by, bcz = cz - bz;
    const cxp = aby * acz - abz * acy;
    const cyp = abz * acx - abx * acz;
    const czp = abx * acy - aby * acx;
    const area = 0.5 * Math.hypot(cxp, cyp, czp);
    triArea[t] = area;
    triMaxEdge[t] = Math.max(
      Math.hypot(abx, aby, abz),
      Math.hypot(bcx, bcy, bcz),
      Math.hypot(acx, acy, acz)
    );
    totalArea += area;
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

  const targetCount = Math.max(80, Math.min(700, Math.round(params.density)));
  const instances: RawTuftInstance[] = [];
  const legPrims = compiled.sdfPrims.filter((p) => p.id.startsWith('legs-'));

  interface FurCandidate {
    pt: Vec3;
    nrm: Vec3;
    isOnHead: boolean;
    isBangsZone: boolean;
    headLocal: Vec3;
    bodyLocal: Vec3;
    lenMult: number;
    thickMult: number;
    customBias: Vec3 | null;
    prioritySq: number;
  }

  const classifyCandidate = (pt: Vec3, nrm: Vec3): FurCandidate | null => {
    // 1. Exclude hoof / sole zone at the bottom of legs
    if (pt[1] < minY + 0.088) return null;

    // 2. Exclude muzzle (snout) so nostrils & smile remain completely crisp
    if (fur.snoutWorldPos) {
      const sx = (pt[0] - fur.snoutWorldPos[0]) / Math.max(0.08, fur.snoutScale[0] * 1.12);
      const sy = (pt[1] - fur.snoutWorldPos[1]) / Math.max(0.08, fur.snoutScale[1] * 1.15);
      const sz = (pt[2] - fur.snoutWorldPos[2]) / Math.max(0.08, fur.snoutScale[2] * 1.25);
      if (sx * sx + sy * sy + sz * sz < 1.0) return null;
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

    // 3. Exclude immediate eye socket area (bangs above still drape over brow!)
    if (!isBangsZone) {
      for (const eyeP of fur.eyeWorldPositions) {
        const dEye = Math.hypot(pt[0] - eyeP[0], pt[1] - eyeP[1], pt[2] - eyeP[2]);
        if (dEye < 0.082) return null;
      }
    }

    // 3b. Optional underbelly exclusion (when Bulu Perut Bawah is OFF): only torso underside (never head/chin or any part of legs)
    if (!params.underbellyFur && !isOnHead && nrm[1] < -0.45) {
      let isOnLeg = false;
      for (let li = 0; li < legPrims.length; li++) {
        const lp = legPrims[li];
        const dx = pt[0] - lp.worldPos[0];
        const dz = pt[2] - lp.worldPos[2];
        const rx = lp.scale[0] * 1.48;
        if (dx * dx + dz * dz < rx * rx && pt[1] < lp.worldPos[1] + lp.scale[1] * 0.65) {
          isOnLeg = true;
          break;
        }
      }
      if (!isOnLeg) return null;
    }

    // 4. Region-specific length & thickness multipliers (uniform priority = 1 across all valid areas)
    let lenMult = 0.96;
    let thickMult = 1.0;
    let customBias: Vec3 | null = null;
    const isTopHead =
      isOnHead &&
      headLocal[1] > 0.06 &&
      Math.abs(headLocal[0]) < fur.headScale[0] * 0.88;

    if (isTopHead) {
      const centerWeight = 1.0 - smoothstep(0.0, fur.headScale[0] * 0.86, Math.abs(headLocal[0]));
      const fwdZoneMix = smoothstep(-0.22, 0.06, headLocal[2]);
      const bangsTargetLen = params.bangsLength * (0.78 + 0.38 * centerWeight);
      lenMult = 0.98 + (bangsTargetLen - 0.98) * fwdZoneMix;
      thickMult = 1.32 - 0.06 * fwdZoneMix;
      customBias = normalize3([headLocal[0] * 0.35, -0.58, 0.82]);
    } else if (isOnHead) {
      if (headLocal[1] < 0.04 && headLocal[2] > 0.08) {
        // Short soft cheek fur near face
        lenMult = 0.56;
        thickMult = 1.04;
      } else {
        // Back & sides of head
        lenMult = 0.98;
        thickMult = 1.28;
      }
    } else {
      // Body, neck, belly & flanks
      const skirtBlend = 1.0 - smoothstep(-0.34, 0.04, bodyLocal[1]);
      const chestBlend = smoothstep(0.18, 0.48, bodyLocal[2]) * (1.0 - smoothstep(0.05, 0.35, bodyLocal[1]));
      const dorsalBlend = smoothstep(0.15, 0.78, nrm[1]);
      lenMult = 0.98 + (params.skirtLength - 0.98) * skirtBlend + chestBlend * 0.22;
      thickMult = 1.08 + skirtBlend * 0.12 + dorsalBlend * 0.30;
    }

    return {
      pt,
      nrm,
      isOnHead,
      isBangsZone,
      headLocal,
      bodyLocal,
      lenMult,
      thickMult,
      customBias,
      prioritySq: 1.0,
    };
  };

  const emitInstance = (cand: FurCandidate, cellRadius: number) => {
    const { pt, nrm, isBangsZone, headLocal, bodyLocal, lenMult, thickMult, customBias } = cand;
    const jitterScale = 0.92 + rand() * 0.16;
    let finalLen = Math.max(params.length * lenMult * jitterScale, cellRadius * 2.2);
    const baseThick = Math.max(0.03, Math.min(0.22, (cellRadius * FUR_COVER) / 1.18)) * thickMult;
    let finalThick = baseThick;

    // 5. Shingled orientation: project flow direction onto surface tangent plane so tufts always grow outward from skin
    let tangentDown: Vec3;
    const midT = Math.max(-1, Math.min(1, pt[0] / 0.24));
    const sideFlow = Math.sin(midT * Math.PI * 0.5) * 0.72;
    const backFlow = -0.68 * (1.0 - 0.50 * Math.abs(midT));
    const partDir: Vec3 = [sideFlow, -0.18, backFlow];
    const pDot = dot3(partDir, nrm);
    const crestTangent = normalize3([
      partDir[0] - nrm[0] * pDot,
      partDir[1] - nrm[1] * pDot,
      partDir[2] - nrm[2] * pDot,
    ]);

    if (customBias) {
      const bDot = dot3(customBias, nrm);
      const proj: Vec3 = [
        customBias[0] - nrm[0] * bDot,
        customBias[1] - nrm[1] * bDot,
        customBias[2] - nrm[2] * bDot,
      ];
      const projLen = Math.hypot(proj[0], proj[1], proj[2]);
      let bangTangent: Vec3;
      if (projLen < 0.08) {
        const sideSign = headLocal[0] >= 0 ? 1 : -1;
        const fb: Vec3 = [sideSign * 0.35, -0.35, 0.85];
        const fDot = dot3(fb, nrm);
        bangTangent = normalize3([
          fb[0] - nrm[0] * fDot,
          fb[1] - nrm[1] * fDot,
          fb[2] - nrm[2] * fDot,
        ]);
      } else {
        bangTangent = [proj[0] / projLen, proj[1] / projLen, proj[2] / projLen];
      }
      // Smooth continuous blend from back-of-head crest (-Z) across inter-horn crown into forward brow bangs (+Z)
      const bangFwdMix = smoothstep(-0.22, 0.06, headLocal[2]);
      tangentDown = normalize3([
        crestTangent[0] * (1.0 - bangFwdMix) + bangTangent[0] * bangFwdMix,
        crestTangent[1] * (1.0 - bangFwdMix) + bangTangent[1] * bangFwdMix,
        crestTangent[2] * (1.0 - bangFwdMix) + bangTangent[2] * bangFwdMix,
      ]);
    } else {
      const down: Vec3 = [0, -1, 0];
      const dDot = dot3(down, nrm);
      const proj: Vec3 = [
        down[0] - nrm[0] * dDot,
        down[1] - nrm[1] * dDot,
        down[2] - nrm[2] * dDot,
      ];
      const projLen = Math.hypot(proj[0], proj[1], proj[2]);

      if (projLen < 0.22) {
        tangentDown = crestTangent;
      } else {
        const downTangent: Vec3 = [proj[0] / projLen, proj[1] / projLen, proj[2] / projLen];
        // Smoothly blend flank gravity flow into continuous crest/dome flow so hump peaks & inter-horn crowns never diverge radially
        const crestBlend = smoothstep(0.34, 0.68, nrm[1]);
        tangentDown = normalize3([
          downTangent[0] * (1.0 - crestBlend) + crestTangent[0] * crestBlend,
          downTangent[1] * (1.0 - crestBlend) + crestTangent[1] * crestBlend,
          downTangent[2] * (1.0 - crestBlend) + crestTangent[2] * crestBlend,
        ]);
      }
    }

    const baseGrav = clamp01(params.gravity);
    const summitLift = isBangsZone
      ? smoothstep(0.76, 0.96, nrm[1]) * (1.0 - smoothstep(-0.04, 0.14, headLocal[2])) * 0.42
      : smoothstep(0.68, 0.96, nrm[1]) *
        (1.0 - 0.30 * smoothstep(0.0, 0.26, Math.abs(pt[0]))) *
        0.46;
    const grav = baseGrav * (1.0 - summitLift);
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

    const rollAngle = (rand() - 0.5) * 0.55;
    const cr = Math.cos(rollAngle);
    const sr = Math.sin(rollAngle);
    const rxVec: Vec3 = [
      dirX[0] * cr + dirZ[0] * sr,
      dirX[1] * cr + dirZ[1] * sr,
      dirX[2] * cr + dirZ[2] * sr,
    ];
    const rzVec: Vec3 = [
      -dirX[0] * sr + dirZ[0] * cr,
      -dirX[1] * sr + dirZ[1] * cr,
      -dirX[2] * sr + dirZ[2] * cr,
    ];

    // Tuck root collar firmly inside the SDF skin; allow at most 2 thickness shrinks (floor 0.7x), otherwise push embed up to maxEmbed (0.11)
    const minAllowedThick = baseThick * 0.7;
    let embed = 0.008;
    if (compiled.sdfPrims.length > 0) {
      const rootRingPts: [number, number, number][] = [
        [0.82, -0.05, -0.22],
        [-0.82, -0.05, -0.22],
        [0.0, -0.05, 0.20],
        [0.0, -0.05, -0.64],
      ];
      const maxEmbed = 0.11;
      for (let fitAttempt = 0; fitAttempt < 3; fitAttempt++) {
        let settled = false;
        for (let iter = 0; iter < 4; iter++) {
          const cx = pt[0] - nrm[0] * embed;
          const cy = pt[1] - nrm[1] * embed;
          const cz = pt[2] - nrm[2] * embed;
          let maxD = -Infinity;
          for (let k = 0; k < rootRingPts.length; k++) {
            const [lx, ly, lz] = rootRingPts[k];
            const wx =
              cx +
              rxVec[0] * (lx * finalThick) +
              dirY[0] * (ly * finalLen) +
              rzVec[0] * (lz * finalThick);
            const wy =
              cy +
              rxVec[1] * (lx * finalThick) +
              dirY[1] * (ly * finalLen) +
              rzVec[1] * (lz * finalThick);
            const wz =
              cz +
              rxVec[2] * (lx * finalThick) +
              dirY[2] * (ly * finalLen) +
              rzVec[2] * (lz * finalThick);
            const d = evaluateSdfDistance(compiled.sdfPrims, wx, wy, wz);
            if (d > maxD) maxD = d;
          }
          if (maxD <= -0.005) {
            settled = true;
            break;
          }
          embed = Math.min(maxEmbed, embed + (maxD + 0.008));
          if (embed >= maxEmbed) break;
        }
        if (settled || fitAttempt === 2) break;
        finalThick = Math.max(minAllowedThick, finalThick * 0.84);
      }
    }

    const rootedPos: Vec3 = [
      pt[0] - nrm[0] * embed,
      pt[1] - nrm[1] * embed,
      pt[2] - nrm[2] * embed,
    ];

    instances.push({
      pos: rootedPos,
      normal: nrm,
      dirY,
      dirZ,
      dirX,
      length: finalLen,
      thickness: finalThick,
      rollAngle,
      color: col,
      droopAmount: finalLen * (0.14 + 0.12 * grav),
      swayPhase: pt[0] * 4.2 + pt[2] * 3.1 + rand() * 1.8,
    });
  };

  function dDotSafe(v: number): number {
    return Math.max(-0.98, Math.min(0.98, v));
  }

  // Compute totalAreaValid deterministically on valid fur triangles
  const triValid = new Uint8Array(triCount);
  let totalAreaValid = 0;
  for (let t = 0; t < triCount; t++) {
    if (triArea[t] <= 1e-8) continue;
    const i0 = t * 9;
    const cpt: Vec3 = [
      (pos[i0] + pos[i0 + 3] + pos[i0 + 6]) / 3,
      (pos[i0 + 1] + pos[i0 + 4] + pos[i0 + 7]) / 3,
      (pos[i0 + 2] + pos[i0 + 5] + pos[i0 + 8]) / 3,
    ];
    const cnrm = normalize3([
      norm[i0] + norm[i0 + 3] + norm[i0 + 6],
      norm[i0 + 1] + norm[i0 + 4] + norm[i0 + 7],
      norm[i0 + 2] + norm[i0 + 5] + norm[i0 + 8],
    ]);
    if (classifyCandidate(cpt, cnrm) !== null) {
      triValid[t] = 1;
      totalAreaValid += triArea[t];
    }
  }
  if (totalAreaValid <= 1e-6) {
    totalAreaValid = totalArea;
    triValid.fill(1);
  }

  // Build deterministic barycentric lattice pool with step ~ s/3, s = sqrt(totalAreaValid / targetCount), size >= max(4000, targetCount * 10)
  const sGrid = Math.sqrt(totalAreaValid / targetCount);
  let stepSize = Math.max(0.012, sGrid / 3);
  const minPool = Math.max(4000, targetCount * 10);

  let estPoints = 0;
  for (let t = 0; t < triCount; t++) {
    if (!triValid[t]) continue;
    const k = Math.max(1, Math.round(triMaxEdge[t] / stepSize));
    estPoints += k * k;
  }
  if (estPoints < minPool && estPoints > 0) {
    stepSize *= Math.sqrt(estPoints / (minPool * 1.25));
  }

  const allPool: FurCandidate[] = [];

  for (let t = 0; t < triCount; t++) {
    if (triArea[t] <= 1e-8) continue;
    const i0 = t * 9;
    const k = Math.max(1, Math.round(triMaxEdge[t] / stepSize));
    const pushBary = (u: number, v: number) => {
      const w = 1 - u - v;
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
      const cand = classifyCandidate(pt, nrm);
      if (cand) allPool.push(cand);
    };

    for (let i = 0; i < k; i++) {
      for (let j = 0; j < k - i; j++) {
        pushBary((i + 1 / 3) / k, (j + 1 / 3) / k);
        if (i + j < k - 1) {
          pushBary((i + 2 / 3) / k, (j + 2 / 3) / k);
        }
      }
    }
  }

  // Gap-first Farthest-Point Sampling + 6 iterations of Lloyd Centroidal Voronoi Relaxation, returning absolute cellRadius
  const selectVoronoiGrid = (
    pool: FurCandidate[],
    wantCount: number,
    seedPositions: Vec3[]
  ): { cand: FurCandidate; cellRadius: number }[] => {
    const n = pool.length;
    if (n === 0 || wantCount <= 0) return [];
    const cap = Math.min(wantCount, n);

    const poolX = new Float32Array(n);
    const poolY = new Float32Array(n);
    const poolZ = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const p = pool[i].pt;
      poolX[i] = p[0];
      poolY[i] = p[1];
      poolZ[i] = p[2];
    }

    const minD2 = new Float32Array(n);
    minD2.fill(Infinity);

    if (seedPositions.length > 0) {
      for (let i = 0; i < n; i++) {
        const px = poolX[i], py = poolY[i], pz = poolZ[i];
        let best = Infinity;
        for (let j = 0; j < seedPositions.length; j++) {
          const q = seedPositions[j];
          const dx = px - q[0];
          const dy = py - q[1];
          const dz = pz - q[2];
          const d2 = dx * dx + dy * dy + dz * dz;
          if (d2 < best) best = d2;
        }
        minD2[i] = best;
      }
    }

    const siteIdx = new Int32Array(cap);
    let siteCount = 0;
    for (let step = 0; step < cap; step++) {
      let bestIdx = -1;
      let bestScore = -1;
      if (step === 0 && seedPositions.length === 0) {
        bestIdx = 0;
      } else {
        for (let i = 0; i < n; i++) {
          const d2 = minD2[i];
          if (d2 <= 0) continue;
          const score = d2 * pool[i].prioritySq;
          if (score > bestScore) {
            bestScore = score;
            bestIdx = i;
          }
        }
      }
      if (bestIdx < 0) break;

      siteIdx[siteCount++] = bestIdx;
      minD2[bestIdx] = -1;

      const cx = poolX[bestIdx];
      const cy = poolY[bestIdx];
      const cz = poolZ[bestIdx];
      for (let i = 0; i < n; i++) {
        if (minD2[i] <= 0) continue;
        const dx = poolX[i] - cx;
        const dy = poolY[i] - cy;
        const dz = poolZ[i] - cz;
        const d2 = dx * dx + dy * dy + dz * dz;
        if (d2 < minD2[i]) minD2[i] = d2;
      }
    }

    if (siteCount === 0) return [];

    // Pre-allocated arrays for exact 3D-grid-accelerated 6x Lloyd relaxation
    const owner = new Int32Array(n);
    const sumX = new Float64Array(siteCount);
    const sumY = new Float64Array(siteCount);
    const sumZ = new Float64Array(siteCount);
    const cellCounts = new Int32Array(siteCount);
    const cellMaxD2 = new Float64Array(siteCount);
    const siteX = new Float32Array(siteCount);
    const siteY = new Float32Array(siteCount);
    const siteZ = new Float32Array(siteCount);
    const siteNext = new Int32Array(siteCount);
    const MAX_GRID_CELLS = 24 * 24 * 24;
    const cellHead = new Int32Array(MAX_GRID_CELLS);

    const assignNearestSites = (measureMaxD2: boolean) => {
      let sMinX = Infinity, sMinY = Infinity, sMinZ = Infinity;
      let sMaxX = -Infinity, sMaxY = -Infinity, sMaxZ = -Infinity;
      for (let s = 0; s < siteCount; s++) {
        const idx = siteIdx[s];
        const x = poolX[idx], y = poolY[idx], z = poolZ[idx];
        siteX[s] = x;
        siteY[s] = y;
        siteZ[s] = z;
        if (x < sMinX) sMinX = x;
        if (y < sMinY) sMinY = y;
        if (z < sMinZ) sMinZ = z;
        if (x > sMaxX) sMaxX = x;
        if (y > sMaxY) sMaxY = y;
        if (z > sMaxZ) sMaxZ = z;
      }

      const spanX = Math.max(0.05, sMaxX - sMinX);
      const spanY = Math.max(0.05, sMaxY - sMinY);
      const spanZ = Math.max(0.05, sMaxZ - sMinZ);
      const cellSize = Math.max(0.05, Math.cbrt((spanX * spanY * spanZ) / Math.max(1, siteCount)) * 1.45);
      const nx = Math.max(1, Math.min(24, Math.ceil(spanX / cellSize)));
      const ny = Math.max(1, Math.min(24, Math.ceil(spanY / cellSize)));
      const nz = Math.max(1, Math.min(24, Math.ceil(spanZ / cellSize)));
      const effX = spanX / nx;
      const effY = spanY / ny;
      const effZ = spanZ / nz;
      const invX = 1 / effX;
      const invY = 1 / effY;
      const invZ = 1 / effZ;
      const totalCells = nx * ny * nz;
      cellHead.fill(-1, 0, totalCells);

      for (let s = 0; s < siteCount; s++) {
        const gx = Math.max(0, Math.min(nx - 1, Math.floor((siteX[s] - sMinX) * invX)));
        const gy = Math.max(0, Math.min(ny - 1, Math.floor((siteY[s] - sMinY) * invY)));
        const gz = Math.max(0, Math.min(nz - 1, Math.floor((siteZ[s] - sMinZ) * invZ)));
        const c = (gz * ny + gy) * nx + gx;
        siteNext[s] = cellHead[c];
        cellHead[c] = s;
      }

      if (measureMaxD2) cellMaxD2.fill(0);
      else {
        sumX.fill(0);
        sumY.fill(0);
        sumZ.fill(0);
        cellCounts.fill(0);
      }

      for (let i = 0; i < n; i++) {
        const px = poolX[i], py = poolY[i], pz = poolZ[i];
        const gx = Math.max(0, Math.min(nx - 1, Math.floor((px - sMinX) * invX)));
        const gy = Math.max(0, Math.min(ny - 1, Math.floor((py - sMinY) * invY)));
        const gz = Math.max(0, Math.min(nz - 1, Math.floor((pz - sMinZ) * invZ)));

        const x0 = Math.max(0, gx - 1), x1 = Math.min(nx - 1, gx + 1);
        const y0 = Math.max(0, gy - 1), y1 = Math.min(ny - 1, gy + 1);
        const z0 = Math.max(0, gz - 1), z1 = Math.min(nz - 1, gz + 1);

        let bestS = -1;
        let bestD2 = Infinity;
        for (let cz = z0; cz <= z1; cz++) {
          const zOff = cz * ny;
          for (let cy = y0; cy <= y1; cy++) {
            const yOff = (zOff + cy) * nx;
            for (let cx = x0; cx <= x1; cx++) {
              let s = cellHead[yOff + cx];
              while (s !== -1) {
                const dx = px - siteX[s];
                const dy = py - siteY[s];
                const dz = pz - siteZ[s];
                const d2 = dx * dx + dy * dy + dz * dz;
                if (d2 < bestD2) {
                  bestD2 = d2;
                  bestS = s;
                }
                s = siteNext[s];
              }
            }
          }
        }

        // Exactness check: verify whether any site outside the 3x3x3 box could possibly be closer
        let safeD = Infinity;
        if (x0 > 0) safeD = Math.min(safeD, px - (sMinX + x0 * effX));
        if (x1 < nx - 1) safeD = Math.min(safeD, (sMinX + (x1 + 1) * effX) - px);
        if (y0 > 0) safeD = Math.min(safeD, py - (sMinY + y0 * effY));
        if (y1 < ny - 1) safeD = Math.min(safeD, (sMinY + (y1 + 1) * effY) - py);
        if (z0 > 0) safeD = Math.min(safeD, pz - (sMinZ + z0 * effZ));
        if (z1 < nz - 1) safeD = Math.min(safeD, (sMinZ + (z1 + 1) * effZ) - pz);

        if (bestS < 0 || safeD < 0 || bestD2 > safeD * safeD) {
          for (let s = 0; s < siteCount; s++) {
            const dx = px - siteX[s];
            const dy = py - siteY[s];
            const dz = pz - siteZ[s];
            const d2 = dx * dx + dy * dy + dz * dz;
            if (d2 < bestD2) {
              bestD2 = d2;
              bestS = s;
            }
          }
        }

        if (measureMaxD2) {
          if (bestD2 > cellMaxD2[bestS]) cellMaxD2[bestS] = bestD2;
        } else {
          owner[i] = bestS;
          sumX[bestS] += px;
          sumY[bestS] += py;
          sumZ[bestS] += pz;
          cellCounts[bestS]++;
        }
      }
    };

    // 6 iterations of Lloyd's Centroidal Voronoi Relaxation for uniform spacing
    for (let iter = 0; iter < 6; iter++) {
      assignNearestSites(false);

      const bestSiteDist2 = new Float64Array(siteCount);
      bestSiteDist2.fill(Infinity);
      for (let i = 0; i < n; i++) {
        const s = owner[i];
        const cnt = cellCounts[s];
        if (cnt <= 0) continue;
        const mx = sumX[s] / cnt;
        const my = sumY[s] / cnt;
        const mz = sumZ[s] / cnt;
        const dx = poolX[i] - mx;
        const dy = poolY[i] - my;
        const dz = poolZ[i] - mz;
        const d2 = dx * dx + dy * dy + dz * dz;
        if (d2 < bestSiteDist2[s]) {
          bestSiteDist2[s] = d2;
          siteIdx[s] = i;
        }
      }
    }

    // Final exact Voronoi pass to measure absolute cellRadius per site
    assignNearestSites(true);

    let sumR = 0;
    let validR = 0;
    const cellRadii = new Float32Array(siteCount);
    for (let s = 0; s < siteCount; s++) {
      if (cellMaxD2[s] > 1e-8) {
        const r = Math.sqrt(cellMaxD2[s]);
        cellRadii[s] = r;
        sumR += r;
        validR++;
      }
    }
    const avgR = validR > 0 ? sumR / validR : sGrid * 0.6;

    const results: { cand: FurCandidate; cellRadius: number }[] = [];
    for (let s = 0; s < siteCount; s++) {
      const r = cellRadii[s] > 1e-4 ? cellRadii[s] : avgR;
      results.push({
        cand: pool[siteIdx[s]],
        cellRadius: r,
      });
    }
    return results;
  };

  // Single unified Voronoi grid across entire valid surface so inter-horn crown & hump summits have zero seam gaps
  const chosenAll = selectVoronoiGrid(allPool, targetCount, []);
  for (const item of chosenAll) emitInstance(item.cand, item.cellRadius);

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
    totalQuads: count * 16,
    totalTris: count * 32,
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
