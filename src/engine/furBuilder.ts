import { createDefaultFurFolders } from '../data/furPresets';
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
  evaluateSdfDistance,
  evaluateSdfNormal,
  raymarchSdfSurface,
  type CompiledFurStroke,
  type CompiledScene,
  type CompiledSdfPrim,
} from './sdf';
import type { AnimalNode, FurCoatStyle, Vec3 } from '../types/animal';

// ===== SETELAN YANG BOLEH DIUBAH =====
/** true = gumpalan lebih halus (tris kira-kira 1,5x). */
const HALUS = false;
/** Warna bulu dada (0..1). */
const BIB_COLOR: Vec3 = [0.93, 0.91, 0.87];

export interface FurMeshBuffers {
  /** Jumlah goresan bulu */
  instanceCount: number;
  positions: Float32Array;
  normals: Float32Array;
  colors: Float32Array;
  /** Packed 4 floats per vertex: uvT (0..1), acrossU (-1..1), roughness, swayPhase */
  meta: Float32Array;
  boneIndices: Float32Array;
  boneWeights: Float32Array;
  /** 0..1 bobot ayunan/rumbai menggantung per vertex (rok/dada = tinggi, badan = rendah) */
  hangWeights: Float32Array;
  indices: Uint32Array;
  wireIndices: Uint32Array;
  /** Quads & triangles for clean OBJ export (4th index 0xFFFFFFFF = triangle) */
  objFaces: Uint32Array;
  /** Part per area bulu, dipakai export OBJ (offset dalam jumlah face) */
  groups?: { name: string; faceStart: number }[];
  tipLightness: number;
  vertexCount: number;
  totalQuads: number;
  totalTris: number;
}

/** Backwards-compatible type alias */
export type FurInstanceBuffers = FurMeshBuffers;

const ad = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sb = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const sc = (a: Vec3, s: number): Vec3 => [a[0] * s, a[1] * s, a[2] * s];
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const dist3 = (a: Vec3, b: Vec3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

function hash31(x: number, y: number, z: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453123;
  return n - Math.floor(n);
}

function noise3(x: number, y: number, z: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fy = y - iy;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const uz = fz * fz * (3 - 2 * fz);
  return mix(
    mix(
      mix(hash31(ix, iy, iz), hash31(ix + 1, iy, iz), ux),
      mix(hash31(ix, iy + 1, iz), hash31(ix + 1, iy + 1, iz), ux),
      uy
    ),
    mix(
      mix(hash31(ix, iy, iz + 1), hash31(ix + 1, iy, iz + 1), ux),
      mix(hash31(ix, iy + 1, iz + 1), hash31(ix + 1, iy + 1, iz + 1), ux),
      uy
    ),
    uz
  );
}

function srgbToLinear(c: number): number {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function linearToSrgb(c: number): number {
  const v = clamp01(c);
  return v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
}

function applyPatternsToSrgb(
  p: Vec3,
  baseSrgb: Vec3,
  compiled: CompiledScene
): Vec3 {
  if (!compiled.stripes.enabled && compiled.spots.length === 0) {
    return baseSrgb;
  }
  let r = srgbToLinear(baseSrgb[0]);
  let g = srgbToLinear(baseSrgb[1]);
  let b = srgbToLinear(baseSrgb[2]);

  if (compiled.stripes.enabled) {
    const bp = transformPoint(compiled.stripes.invBodyMatrix, p);
    const rad = (compiled.stripes.angle * Math.PI) / 180;
    const coord = bp[2] * Math.cos(rad) + bp[1] * Math.sin(rad);
    const warp = (noise3(bp[0] * 2.8, bp[1] * 2.8, bp[2] * 2.8) - 0.5) * 0.35;
    const wave = Math.sin((coord + warp) * compiled.stripes.frequency);
    const band = smoothstep(0.18, 0.55, wave) * compiled.stripes.contrast;
    const bellyMask = smoothstep(-0.55, 0.0, bp[1]);
    const w = band * bellyMask;
    r = mix(r, srgbToLinear(compiled.stripes.color[0]), w);
    g = mix(g, srgbToLinear(compiled.stripes.color[1]), w);
    b = mix(b, srgbToLinear(compiled.stripes.color[2]), w);
  }

  const maxSpots = Math.min(12, compiled.spots.length);
  for (let i = 0; i < maxSpots; i++) {
    const spot = compiled.spots[i];
    const sp = transformPoint(spot.invMatrix, p);
    const nWarp =
      (noise3(p[0] * 2.4 + i * 5.1, p[1] * 2.4 + i * 5.1, p[2] * 2.4 + i * 5.1) - 0.5) * 0.38;
    const d = Math.hypot(sp[0], sp[1], sp[2]) + nWarp;
    const soft = Math.max(0.02, spot.softness);
    const mask = 1.0 - smoothstep(1.0 - soft, 1.0 + soft, d);
    r = mix(r, srgbToLinear(spot.color[0]), mask);
    g = mix(g, srgbToLinear(spot.color[1]), mask);
    b = mix(b, srgbToLinear(spot.color[2]), mask);
  }

  return [linearToSrgb(r), linearToSrgb(g), linearToSrgb(b)];
}

function flattenFallbackStrokes(
  nodes: AnimalNode[],
  coatColor: Vec3,
  coatRoughness: number,
  out: CompiledFurStroke[]
) {
  for (const n of nodes) {
    if (!n.enabled) continue;
    if (n.role === 'furStroke' && n.furStrokeParams) {
      const sp = n.furStrokeParams;
      const sides: (1 | -1)[] = n.mirrorX ? [1, -1] : [1];
      for (const side of sides) {
        out.push({
          id: n.id,
          name: n.name,
          color: coatColor,
          roughness: coatRoughness,
          sideSign: side,
          params: {
            ...sp,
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
    }
    if (n.children.length > 0) {
      flattenFallbackStrokes(n.children, coatColor, coatRoughness, out);
    }
  }
}

// ===== bentuk gumpalan =====
const NS = 13; // titik jalur
type Sec = readonly (readonly [number, number])[]; // [lebar, tebal]
const S4: Sec = [[1, 0], [0, 0.85], [-1, 0], [0, -0.45]];
const S6: Sec = [[1, 0], [0.55, 0.9], [0, 0.6], [-0.55, 0.9], [-1, 0], [0, -0.45]];
const S6_CURLY: Sec = [[1, 0.1], [0.68, 0.88], [0, 1.15], [-0.68, 0.88], [-1, 0.1], [0, -0.45]];
const S6_SPIKY: Sec = [[0.9, -0.05], [0.42, 0.72], [0, 1.28], [-0.42, 0.72], [-0.9, -0.05], [0, -0.45]];
const S6_PLUSH: Sec = [[1, 0.08], [0.62, 0.82], [0, 0.96], [-0.62, 0.82], [-1, 0.08], [0, -0.42]];
const S8: Sec = [[1, 0], [0.72, 0.72], [0.34, 0.7], [0, 1], [-0.34, 0.7], [-0.72, 0.72], [-1, 0], [0, -0.45]];
const T4 = [0, 0.3, 0.65, 1];
const T5 = [0, 0.2, 0.45, 0.72, 1];
const T6 = [0, 0.16, 0.34, 0.55, 0.77, 1];
const T7 = [0, 0.14, 0.3, 0.5, 0.68, 0.85, 1];
const T9 = [0, 0.11, 0.23, 0.36, 0.5, 0.64, 0.77, 0.89, 1];
const T11 = [0, 0.09, 0.19, 0.3, 0.41, 0.52, 0.63, 0.74, 0.84, 0.93, 1];
/** tingkat detail: 0 utama, 1 kaki, 2 sisi dalam kaki, 3 jambul */
const LEVELS: { sec: Sec; t: number[] }[] = HALUS
  ? [{ sec: S8, t: T7 }, { sec: S6, t: T6 }, { sec: S6, t: T5 }, { sec: S8, t: T7 }]
  : [{ sec: S6, t: T6 }, { sec: S6, t: T5 }, { sec: S4, t: T4 }, { sec: S8, t: T7 }];

const GROUP_NAMES = [
  'Bulu_Jambul', 'Bulu_Kepala', 'Bulu_Dada', 'Bulu_Badan_Atas', 'Bulu_Rok_Samping',
  'Bulu_Kaki_Depan_Kiri', 'Bulu_Kaki_Depan_Kanan', 'Bulu_Kaki_Belakang_Kiri', 'Bulu_Kaki_Belakang_Kanan',
];

interface LockPlan {
  path: Vec3[];
  nrms: Vec3[];
  w: number;
  h: number;
  wave: number;
  phase: number;
  color: Vec3;
  level: number;
  group: number;
  hang: boolean;
  /** semua vertex ikut tulang di titik ini (rok tidak melar saat jalan) */
  anchor?: Vec3;
  /** permukaan tempat menempel, dan sampai t berapa (1 = seluruhnya) */
  surf: CompiledSdfPrim[];
  /** primitif untuk menghitung bobot tulang (mencegah bulu punggung/kepala tertarik tulang yang salah) */
  skinPrims?: CompiledSdfPrim[];
  /** true = bobot tulang dihitung per-vertex (mulus di perbatasan leher/punuk/badan) */
  perVertexSkin?: boolean;
  /** 0..1 intensitas gerak ayun & belah lantai untuk bulu menggantung */
  hangWeight: number;
  hug: number;
}

export function generateFurInstances(
  sdfMesh: GeneratedMesh,
  compiled: CompiledScene
): FurMeshBuffers {
  const fur = compiled.furCoat;
  const emptyResult: FurMeshBuffers = {
    instanceCount: 0,
    positions: new Float32Array(0),
    normals: new Float32Array(0),
    colors: new Float32Array(0),
    meta: new Float32Array(0),
    boneIndices: new Float32Array(0),
    boneWeights: new Float32Array(0),
    hangWeights: new Float32Array(0),
    indices: new Uint32Array(0),
    wireIndices: new Uint32Array(0),
    objFaces: new Uint32Array(0),
    tipLightness: fur.params.tipLightness,
    vertexCount: 0,
    totalQuads: 0,
    totalTris: 0,
  };

  if (!fur.enabled || sdfMesh.vertexCount < 3 || compiled.sdfPrims.length === 0) {
    return emptyResult;
  }

  const params = fur.params;
  const prims = compiled.sdfPrims;
  const rig = extractAnimalRigFromPrims(prims, compiled);

  const bodyPrim = prims.find((p) => p.id === 'body') ?? prims[0];
  const legPrims = prims.filter((p) => p.id === 'legs-front' || p.id === 'legs-back');
  const noHeadPrims = prims.filter((p) => p.id !== 'head' && p.id !== 'snout' && p.id !== 'nostrils');
  const solidPrims = prims.filter((p) => p.op !== 'smoothSubtract');
  const bc = bodyPrim.worldPos;
  const bs = bodyPrim.scale;
  /** skala terhadap ukuran sapi Highland dewasa */
  const K = Math.max(0.35, Math.abs(bs[2]) / 0.72);
  const headC: Vec3 = fur.headWorldPos ?? [0, bc[1] + bs[1] * 2, bc[2] + bs[2]];
  const hs = fur.headScale;

  // Zona mengikuti folder bulu di TreePanel: dimatikan di sana = hilang di sini
  let strokes: CompiledFurStroke[] = fur.strokes;
  if (strokes.length === 0) {
    const fallbackNodes = createDefaultFurFolders({
      baseColor: '#C46633',
      includeHump: prims.some((p) => p.id === 'zebu-hump'),
      includeDewlap: prims.some((p) => p.id === 'dewlap'),
    });
    const out: CompiledFurStroke[] = [];
    flattenFallbackStrokes(fallbackNodes, fur.color, fur.roughness, out);
    strokes = out;
  }
  const zoneColor = new Map<string, Vec3>();
  for (const s of strokes) if (!zoneColor.has(s.params.zone)) zoneColor.set(s.params.zone, s.color);
  const has = (...z: string[]) => z.some((name) => zoneColor.has(name));
  const colorOf = (...z: string[]): Vec3 => {
    for (const name of z) {
      const c = zoneColor.get(name);
      if (c) return c;
    }
    return fur.color;
  };

  const dist = (set: CompiledSdfPrim[], p: Vec3) => evaluateSdfDistance(set, p[0], p[1], p[2]);
  const normalAt = (set: CompiledSdfPrim[], p: Vec3) => evaluateSdfNormal(set, p[0], p[1], p[2], 0.012);
  const snap = (set: CompiledSdfPrim[], p: Vec3): Vec3 => {
    for (let i = 0; i < 2; i++) p = sb(p, sc(normalAt(set, p), dist(set, p)));
    return p;
  };

  let floorY = Infinity;
  for (let i = 1; i < sdfMesh.positions.length; i += 3) floorY = Math.min(floorY, sdfMesh.positions[i]);

  const torso = prims.filter(
    (p) => p.id !== 'legs-front' && p.id !== 'legs-back' && p.id !== 'head' && p.id !== 'snout' && p.id !== 'nostrils'
  );
  const headSet = prims.filter((p) => p.id === 'head');
  const humpPrim = prims.find((p) => p.id === 'zebu-hump');
  const neckPrim = prims.find((p) => p.id === 'neck');
  const rx = Math.abs(bs[0]);
  const ry = Math.abs(bs[1]);
  const rz = Math.abs(bs[2]);
  const zf = bc[2] + rz * 0.5;
  const zr = bc[2] - rz * 0.55;
  /** warna ikut warna Body supaya sela kecil tidak mencolok */
  const coat = bodyPrim.color;
  const skirtColor = fur.skirtColor ?? coat;
  const headColor = fur.headColor ?? coat;
  const legColor = fur.legColor ?? coat;
  const bibColor = fur.bibColor ?? BIB_COLOR;

  const eyeClear = (p: Vec3) => {
    let extra = 0;
    for (const e of fur.eyeWorldPositions) {
      const d = dist3(p, e);
      if (d < 0.13) extra = Math.max(extra, (1 - d / 0.13) * 0.04);
    }
    return extra;
  };
  const isFace = (p: Vec3) => {
    if (fur.eyeWorldPositions.some((e) => dist3(p, e) < 0.14)) return true;
    if (fur.snoutWorldPos) {
      const s = fur.snoutWorldPos;
      const q =
        ((p[0] - s[0]) / (fur.snoutScale[0] * 1.15)) ** 2 +
        ((p[1] - s[1]) / (fur.snoutScale[1] * 1.2)) ** 2 +
        ((p[2] - s[2]) / (fur.snoutScale[2] * 1.25)) ** 2;
      if (q < 1) return true;
    }
    const h = transformPoint(fur.invHeadMatrix, p);
    return h[2] / hs[2] > 0.35 && h[1] / hs[1] < 0.42;
  };

  const bibStyle = params.bibStyle ?? 'v';
  const bibMul = Math.max(0.75, Math.min(2.4, params.bibLength ?? 1));
  const bibTop = fur.headWorldPos ? headC[1] - hs[1] * 0.72 : bc[1] + ry * 1.1;
  const bibBottom =
    bibStyle === 'u'
      ? bc[1] - ry * (0.14 + Math.max(0, bibMul - 1) * 0.16)
      : bibStyle === 'parted'
        ? bc[1] - ry * (0.22 + Math.max(0, bibMul - 1) * 0.18)
        : bc[1] - ry * (0.3 + Math.max(0, bibMul - 1) * 0.24);
  const bibOn = has('dewlap', 'neck');
  const bibHalf = (y: number) => {
    const t = clamp01((y - bibBottom) / Math.max(0.1, bibTop - bibBottom));
    const widthScale = K * (bibMul > 1.05 ? 1.16 : 1);
    if (bibStyle === 'u') {
      return mix(0.19, 0.30, Math.sqrt(t)) * widthScale;
    }
    if (bibStyle === 'parted') {
      return mix(0.16, 0.31, t) * widthScale;
    }
    return mix(0.04, 0.31, t) * widthScale;
  };
  const inBib = (p: Vec3, n?: Vec3) => {
    if (!bibOn || p[2] <= zf || p[1] <= bibBottom || p[1] >= bibTop + 0.05 || Math.abs(p[0]) >= bibHalf(p[1])) {
      return false;
    }
    // Abaikan sisi atas/samping leher; hanya area dada depan tempat bulu dada tumbuh
    if (n && (n[1] > 0.22 || n[2] < 0.22)) return false;
    return true;
  };

  const tail = compiled.accessories.find((a) => a.shape === 'tailTip');
  const tailAt: Vec3 | null = tail ? [tail.worldMatrix[12], tail.worldMatrix[13], tail.worldMatrix[14]] : null;
  const nearTail = (p: Vec3) => !!tailAt && dist3(p, tailAt) < 0.11 * K;

  let seed = 91;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const lenAll = Math.max(0.3, params.length / 0.24);
  const skirtMul = Math.max(0.75, Math.min(1.45, params.skirtLength / 1.55));
  const furStyle: FurCoatStyle = params.furStyle ?? 'shaggy';
  const styleBodyLen =
    furStyle === 'curly'
      ? 0.74
      : furStyle === 'wavy'
        ? 1.06
        : furStyle === 'spiky'
          ? 0.88
          : furStyle === 'plush'
            ? 0.68
            : 1.0;
  const styleSkirtLen =
    furStyle === 'curly'
      ? 0.64
      : furStyle === 'wavy'
        ? 1.06
        : furStyle === 'spiky'
          ? 0.66
          : furStyle === 'plush'
            ? 0.42
            : 1.0;
  const styleBibLen =
    furStyle === 'curly'
      ? 0.78
      : furStyle === 'wavy'
        ? 1.06
        : furStyle === 'spiky'
          ? 0.90
          : furStyle === 'plush'
            ? 0.64
            : 1.0;
  const styleBangsLen =
    furStyle === 'curly'
      ? 0.80
      : furStyle === 'wavy'
        ? 1.04
        : furStyle === 'spiky'
          ? 0.92
          : furStyle === 'plush'
            ? 0.70
            : 1.0;
  const styleWMul =
    furStyle === 'curly'
      ? 1.24
      : furStyle === 'wavy'
        ? 1.04
        : furStyle === 'spiky'
          ? 0.90
          : furStyle === 'plush'
            ? 1.18
            : 1.0;
  const styleHMul =
    furStyle === 'curly'
      ? 1.38
      : furStyle === 'wavy'
        ? 1.05
        : furStyle === 'spiky'
          ? 1.24
          : furStyle === 'plush'
            ? 1.18
            : 1.0;
  const styleWaveMul =
    furStyle === 'spiky'
      ? 0.20
      : furStyle === 'plush'
        ? 0.28
        : 1.0;

  const plans: LockPlan[] = [];
  let strokeCount = 0;

  type Shape = { path: Vec3[]; nrms: Vec3[] };

  const addLock = (
    shape: Shape,
    anchor: Vec3,
    w: number,
    h: number,
    color: Vec3,
    level: number,
    group: number,
    wave = 0.035,
    surf: CompiledSdfPrim[] = torso,
    hug = 1,
    usePatterns = true,
    skinPrims: CompiledSdfPrim[] = torso,
    perVertexSkin = false,
    hangWeight = 0.2
  ) => {
    const finalColor = usePatterns ? applyPatternsToSrgb(anchor, color, compiled) : color;
    const styledHug =
      furStyle === 'spiky'
        ? Math.min(hug, 0.36)
        : furStyle === 'plush'
          ? Math.max(hug, 0.85)
          : hug;
    plans.push({
      ...shape,
      w: w * styleWMul * (0.94 + 0.12 * rnd()),
      h: h * styleHMul,
      wave: (rnd() - 0.5) * wave * styleWaveMul * K,
      phase: rnd() * 6.28,
      color: sc(finalColor, 0.96 + 0.09 * rnd()),
      level,
      group,
      hang: false,
      anchor,
      surf,
      skinPrims,
      perVertexSkin,
      hangWeight,
      hug: styledHug,
    });
    strokeCount++;
  };

  /** pangkal terbenam -> menempel; flare hanya dipakai rumbai yang menggantung */
  const liftAt = (t: number, flare: number) => {
    const styleLift =
      furStyle === 'spiky'
        ? 0.044 * Math.pow(t, 1.32)
        : furStyle === 'curly'
          ? 0.015 * Math.sin(Math.PI * t)
          : furStyle === 'plush'
            ? 0.011 * Math.sin(Math.PI * Math.min(1, t * 1.1))
            : 0;
    const f =
      furStyle === 'spiky'
        ? flare * 1.75
        : furStyle === 'plush'
          ? flare * 0.25
          : flare;
    return (-0.016 + 0.021 * smoothstep(0, 0.25, t) + f * Math.pow(t, 1.6) + styleLift) * K;
  };

  /** menggantung lurus ke bawah seperti tirai */
  const hang = (
    set: CompiledSdfPrim[],
    ax: number,
    az: number,
    o: Vec3,
    y0: number,
    length: number,
    flare: number,
    sweep = 0
  ): (Shape & { root: Vec3 }) | null => {
    const reachAt = (y: number) => {
      const h = raymarchSdfSurface(set, [ax + o[0] * 2.5, y, az + o[2] * 2.5], [-o[0], 0, -o[2]]);
      return h.hit ? { r: (h.point[0] - ax) * o[0] + (h.point[2] - az) * o[2], p: h.point, n: h.normal } : null;
    };
    const first = reachAt(y0);
    if (!first) return null;
    const path: Vec3[] = [];
    const nrms: Vec3[] = [];
    let reach = first.r;
    for (let k = 0; k < NS; k++) {
      const t = k / (NS - 1);
      const y = Math.max(floorY - 0.02, y0 - length * t);
      const s = reachAt(y);
      reach = Math.max(s ? s.r : -9, reach - (length / (NS - 1)) * 0.22);
      const out = reach + liftAt(t, flare);
      const drift = sweep * t * t;
      path.push([ax + o[0] * out - o[2] * drift, y, az + o[2] * out + o[0] * drift]);
      nrms.push(normalize3([mix(first.n[0], o[0], t), mix(first.n[1], 0.1, t), mix(first.n[2], o[2], t)]));
    }
    return { path, nrms, root: first.p };
  };

  /** disisir dari atas ke samping badan, lalu menggantung */
  const comb = (side: number, z0: number, angle0: number, length: number, flare: number) => {
    const path: Vec3[] = [];
    const nrms: Vec3[] = [];
    const ds = length / (NS - 1);
    let angle = angle0;
    let z = z0;
    let y = 0;
    let reach = 0;
    let hanging = false;
    let root: Vec3 | null = null;
    for (let k = 0; k < NS; k++) {
      const t = k / (NS - 1);
      if (!hanging) {
        const d: Vec3 = [side * Math.sin(angle), Math.cos(angle), 0];
        const h = raymarchSdfSurface(torso, [d[0] * 2.5, bc[1] + d[1] * 2.5, z], sc(d, -1));
        if (!h.hit) return null;
        if (!root) root = h.point;
        path.push(ad(h.point, sc(h.normal, liftAt(t, 0) + flare * smoothstep(0, 0.3, t) * K)));
        nrms.push(h.normal);
        y = h.point[1];
        reach = Math.abs(h.point[0]);
        angle += ds / Math.max(0.22, Math.hypot(h.point[0], h.point[1] - bc[1]));
        hanging = angle >= 1.5;
      } else {
        y -= ds;
        const h = raymarchSdfSurface(torso, [side * 2.5, y, z], [-side, 0, 0]);
        reach = Math.max(h.hit ? Math.abs(h.point[0]) : 0, reach - ds * 0.22);
        path.push([side * (reach + liftAt(t, 0) + flare * K), y, z]);
        nrms.push([side, 0.1, 0]);
      }
      z -= ds * 0.22; // sedikit disapu ke belakang
    }
    return { path, nrms, root: root as Vec3 };
  };

  // ---------- 1. Badan atas: 3 lapis + penutup garis punggung ----------
  const bodyLayers = () => {
    if (!has('body', 'hump')) return;
    const per = 6;
    const gap = (zf - zr) / (per - 1);
    // [sudut dari garis punggung, panjang, ujung terangkat]
    const layers = [[0.06, 0.4, 0.016], [0.52, 0.4, 0.009], [1.0, 0.38, 0.003]];
    layers.forEach(([angle, len, flare], li) => {
      for (const side of [1, -1]) {
        for (let i = 0; i < per; i++) {
          const z = zf - i * gap + (li % 2 ? gap * 0.5 : 0);
          const c = comb(side, z, angle, len * K * lenAll * styleBodyLen * (0.86 + 0.28 * rnd()), flare);
          if (!c || inBib(c.root) || nearTail(c.root) || (headSet.length > 0 && dist(headSet, c.root) < -0.02)) continue;
          addLock(c, c.root, gap * 0.68, 0.046 * K, coat, 0, 3, 0.035, torso, 1, true, torso, true, li === 2 ? 0.45 : 0.28);
        }
      }
    });
    // belahan punggung: disisir selang-seling ke kiri-kanan, bukan satu garis lurus
    const count = 12;
    for (let i = 0; i < count; i++) {
      const side = i % 2 ? 1 : -1;
      const z0 = zf - ((zf - zr) * i) / (count - 1) + (rnd() - 0.5) * 0.03 * K;
      const length = 0.28 * K * styleBodyLen * (0.82 + 0.36 * rnd());
      const spread = (0.1 + 0.07 * rnd()) * K;
      const path: Vec3[] = [];
      const nrms: Vec3[] = [];
      for (let k = 0; k < NS; k++) {
        const t = k / (NS - 1);
        const x = side * (-0.028 * K + spread * Math.pow(t, 1.4));
        const h = raymarchSdfSurface(torso, [x, bc[1] + 2.5, z0 - t * length], [0, -1, 0]);
        if (!h.hit) break;
        if (k === 0 && headSet.length > 0 && dist(headSet, h.point) < -0.02) break;
        path.push(ad(h.point, sc(h.normal, liftAt(t, 0) + (0.016 + (i % 3) * 0.003) * K)));
        nrms.push(h.normal);
      }
      if (path.length < 3) continue;
      while (path.length < NS) {
        const a = path[path.length - 1];
        path.push([a[0] + side * 0.008 * K, a[1] - 0.024 * K, a[2] - 0.006 * K]);
        nrms.push(nrms[nrms.length - 1]);
      }
      addLock({ path, nrms }, path[0], 0.072 * K, 0.04 * K, coat, 0, 3, 0.055, torso, 1, true, torso, true);
    }

    // lereng depan punuk & tengkuk: supaya tidak botak saat kepala menunduk makan
    if (humpPrim || neckPrim) {
      const topZ = humpPrim ? humpPrim.worldPos[2] - Math.abs(humpPrim.scale[2]) * 0.05 : zf - 0.10 * K;
      const frontZ = humpPrim
        ? humpPrim.worldPos[2] + Math.abs(humpPrim.scale[2]) * 0.95
        : zf + 0.08 * K;
      const zRows = [
        mix(topZ, frontZ, 0.15),
        mix(topZ, frontZ, 0.48),
        mix(topZ, frontZ, 0.80),
        mix(topZ, frontZ, 1.0),
      ];
      const xCols = [-0.28, -0.15, 0, 0.15, 0.28];
      for (const zR of zRows) {
        for (const xFrac of xCols) {
          const rxPos = xFrac * K;
          const h = raymarchSdfSurface(torso, [rxPos, bc[1] + 2.5, zR], [0, -1, 0]);
          if (!h.hit || inBib(h.point, h.normal) || nearTail(h.point)) continue;
          if (headSet.length > 0 && dist(headSet, h.point) < -0.015) continue;
          const sideSign = Math.abs(xFrac) < 0.02 ? (zR > mix(topZ, frontZ, 0.5) ? 1 : -1) : Math.sign(xFrac);
          const flow: Vec3 = [sideSign * 0.58, -0.78, 0.08];
          const flat = sb(flow, sc(h.normal, dot3(flow, h.normal)));
          const dir: Vec3 = Math.hypot(flat[0], flat[1], flat[2]) > 0.1 ? normalize3(flat) : [sideSign * 0.5, -0.8, 0];
          const len = 0.22 * K * lenAll * styleBodyLen * (0.9 + 0.2 * rnd());
          const root = snap(torso, sb(h.point, sc(dir, len * 0.18)));
          if (headSet.length > 0 && dist(headSet, root) < -0.02) continue;
          const path: Vec3[] = [];
          const nrms: Vec3[] = [];
          let cur = root;
          let curDir = dir;
          let insideHead = false;
          for (let k = 0; k < NS; k++) {
            const t = k / (NS - 1);
            if (headSet.length > 0 && dist(headSet, cur) < -0.025) {
              insideHead = true;
              break;
            }
            const n = normalAt(torso, cur);
            const f = sb(flow, sc(n, dot3(flow, n)));
            if (Math.hypot(f[0], f[1], f[2]) > 0.1) curDir = normalize3(f);
            path.push(ad(cur, sc(n, liftAt(t, 0) + 0.008 * K)));
            nrms.push(n);
            cur = snap(torso, ad(cur, sc(curDir, len / (NS - 1))));
          }
          if (insideHead || path.length < NS) continue;
          addLock({ path, nrms }, root, 0.088 * K, 0.042 * K, coat, 0, 3, 0.025, torso, 1, true, torso, true);
        }
      }
    }
  };

  // ---------- 2. Bokong: sedikit tapi besar, disisir ke bawah ----------
  const rumpLocks = () => {
    if (!has('body', 'skirt')) return;
    for (const [rise, num, spread] of [[0.55, 3, 0.65], [0.15, 5, 1.2]]) {
      for (let i = 0; i < num; i++) {
        const a = -spread + (2 * spread * i) / (num - 1);
        const c = hang(torso, 0, zr, [Math.sin(a), 0, -Math.cos(a)], bc[1] + ry * rise,
          0.34 * K * lenAll * styleBodyLen * (0.86 + 0.28 * rnd()), 0.006, (rnd() - 0.5) * 0.08);
        if (!c || nearTail(c.root)) continue;
        addLock(c, c.root, 0.105 * K, 0.046 * K, coat, 0, 3, 0.035, torso, 1, true, torso, true, 0.65);
      }
    }
  };

  // ---------- 3. Rok: 1 lapis panjang menggantung ----------
  const skirtLocks = () => {
    if (!has('skirt')) return;
    const y0 = bc[1] - ry * 0.08;
    const rays: { az: number; o: Vec3 }[] = [];
    for (let i = 0; i < 6; i++) {
      const az = zr + ((zf - zr) * (i + 0.5)) / 6;
      rays.push({ az, o: [1, 0, 0] }, { az, o: [-1, 0, 0] });
    }
    for (let i = 0; i < 6; i++) {
      const a = -1.35 + (2.7 * i) / 5;
      rays.push({ az: zr, o: [Math.sin(a), 0, -Math.cos(a)] });
    }
    for (const a of [0.75, 1.2]) {
      rays.push({ az: zf, o: [Math.sin(a), 0, Math.cos(a)] }, { az: zf, o: [-Math.sin(a), 0, Math.cos(a)] });
    }
    const skirtFlare = furStyle === 'curly' ? 0.036 : furStyle === 'plush' ? 0.02 : 0.056;
    rays.forEach(({ az, o }, i) => {
      const c = hang(torso, 0, az, o, y0 + (rnd() - 0.5) * 0.04 * K,
        0.34 * K * lenAll * skirtMul * styleSkirtLen * (i % 2 ? 0.88 : 1.08), skirtFlare, (rnd() - 0.5) * 0.07);
      if (!c || inBib(c.root)) return;
      addLock(c, c.root, 0.088 * K, 0.044 * K, skirtColor, 0, 4, 0.035, torso, 0.4, true, torso, false, 1.0);
    });
  };

  // ---------- 4. Dada: V lancip, Kerah U membulat, atau Belahan Kiri-Kanan ----------
  const bibLocks = () => {
    if (!bibOn) return;
    const bibFlare = furStyle === 'spiky' ? 0.095 : furStyle === 'curly' ? 0.058 : furStyle === 'plush' ? 0.035 : 0.072;

    if (bibStyle === 'u') {
      // [tinggi relatif, jumlah, panjang, lebar]
      const rows: [number, number, number, number][] = [
        [0.96, 7, 0.21, 0.082],
        [0.72, 6, 0.21, 0.084],
        [0.46, 5, 0.19, 0.086],
        [0.22, 4, 0.16, 0.086],
      ];
      for (const [f, num, len, wBase] of rows) {
        const y = mix(bibBottom, bibTop, f);
        const half = bibHalf(y) * 0.92;
        for (let i = 0; i < num; i++) {
          const u = num === 1 ? 0 : -1 + (2 * i) / (num - 1);
          const startY = y + 0.046 * u * u;
          const rawLen = len * bibMul * styleBibLen * K * lenAll * (0.93 + 0.14 * rnd()) * (1 - 0.12 * Math.abs(u));
          const length = Math.min(rawLen, Math.max(0.14 * K, startY - (floorY + 0.05 * K)));
          const radialSweep = furStyle === 'spiky' ? u * 0.26 * length : -u * 0.16 * length;
          const c = hang(torso, u * half, bc[2], [0, 0, 1], startY, length, bibFlare, radialSweep);
          if (!c) continue;
          addLock(c, c.root, wBase * K, 0.062 * K, bibColor, 0, 2, 0.025, torso, 0.4, false, torso, false, 0.88);
        }
      }
      return;
    }

    if (bibStyle === 'parted') {
      // [tinggi relatif, jumlah per sisi, panjang, lebar]
      const rows: [number, number, number, number][] = [
        [0.94, 3, 0.24, 0.080],
        [0.68, 3, 0.25, 0.084],
        [0.42, 2, 0.23, 0.086],
        [0.18, 2, 0.19, 0.084],
      ];
      for (const [f, pairsPerSide, len, wBase] of rows) {
        const y = mix(bibBottom, bibTop, f);
        const innerGap = mix(0.058, 0.085, f) * K;
        const outerHalf = Math.max(innerGap + 0.05 * K, bibHalf(y) * 0.94);
        for (const side of [-1, 1] as const) {
          for (let i = 0; i < pairsPerSide; i++) {
            const s = pairsPerSide === 1 ? 0.4 : i / (pairsPerSide - 1);
            const ax = side * mix(innerGap, outerHalf, s);
            const startY = y + 0.025 * s * s - 0.012 * (1 - f);
            const rawLen = len * bibMul * styleBibLen * K * lenAll * (0.93 + 0.14 * rnd()) * (1 - 0.08 * s);
            const length = Math.min(rawLen, Math.max(0.15 * K, startY - (floorY + 0.05 * K)));
            const sweep = -side * (0.34 + 0.22 * (1 - s)) * length;
            const c = hang(torso, ax, bc[2], [0, 0, 1], startY, length, bibFlare, sweep);
            if (!c) continue;
            addLock(c, c.root, wBase * K, 0.058 * K, bibColor, 0, 2, 0.025, torso, 0.4, false, torso, false, 0.88);
          }
        }
      }
      return;
    }

    // Default 'v': bentuk V lancip (atau menjuntai panjang jika bibLength > 1)
    // [tinggi relatif, jumlah, panjang, lebar]
    const rows: [number, number, number, number][] =
      bibMul > 1.05
        ? [
            [0.98, 7, 0.26, 0.076],
            [0.78, 6, 0.29 * bibMul * 0.72, 0.084],
            [0.56, 5, 0.33 * bibMul * 0.85, 0.092],
            [0.34, 4, 0.36 * bibMul * 0.96, 0.098],
            [0.14, 3, 0.38 * bibMul, 0.104],
            [-0.02, 1, 0.4 * bibMul, 0.112],
          ]
        : [
            [0.96, 6, 0.27, 0.08],
            [0.7, 5, 0.29, 0.08],
            [0.46, 3, 0.3, 0.08],
            [0.24, 1, 0.32, 0.08],
          ];
    for (const [f, num, len, wBase] of rows) {
      const y = mix(bibBottom, bibTop, f);
      const half = bibHalf(y) * 0.9;
      for (let i = 0; i < num; i++) {
        const u = num === 1 ? 0 : -1 + (2 * i) / (num - 1);
        const startY = y + 0.025 * u * u;
        const rawLen = len * styleBibLen * K * lenAll * (0.92 + 0.16 * rnd()) * (1 - 0.1 * Math.abs(u));
        const length =
          bibMul > 1.05
            ? Math.min(rawLen, Math.max(0.2 * K, startY - (floorY + 0.05 * K)))
            : rawLen;
        const flare =
          furStyle === 'spiky'
            ? 0.095
            : furStyle === 'plush'
              ? 0.032
              : bibMul > 1.05
                ? 0.072
                : 0.065;
        const wave = bibMul > 1.05 ? 0.04 : 0.022;
        const c = hang(torso, u * half, bc[2], [0, 0, 1], startY, length, flare, u * 0.26 * length);
        if (!c) continue;
        addLock(c, c.root, wBase * K, 0.055 * K, bibColor, 0, 2, wave, torso, 0.4, false, torso, false, 0.88);
      }
    }
  };

  // ---------- 5. Kepala: disisir dari pusaran di ubun-ubun ----------
  const headMat = compiled.worldMatrices.get('head');
  const headDir = (d: Vec3): Vec3 =>
    headMat
      ? normalize3([
          headMat[0] * d[0] + headMat[4] * d[1] + headMat[8] * d[2],
          headMat[1] * d[0] + headMat[5] * d[1] + headMat[9] * d[2],
          headMat[2] * d[0] + headMat[6] * d[1] + headMat[10] * d[2],
        ])
      : normalize3(d);
  const headHit = (d: Vec3) => {
    const w = headDir(d);
    return raymarchSdfSurface(headSet, ad(headC, sc(w, 2)), sc(w, -1));
  };
  /** jalur menyusuri kulit */
  const trace = (root: Vec3, length: number, flowAt: (p: Vec3, t: number) => Vec3, lift: (p: Vec3, t: number) => number, set: CompiledSdfPrim[] = headSet): Shape => {
    const path: Vec3[] = [];
    const nrms: Vec3[] = [];
    let p = root;
    let dir: Vec3 = [0, -1, 0];
    for (let i = 0; i < NS; i++) {
      const t = i / (NS - 1);
      const n = normalAt(set, p);
      const f = flowAt(p, t);
      const flat = sb(f, sc(n, dot3(f, n)));
      if (Math.hypot(flat[0], flat[1], flat[2]) > 0.1) dir = normalize3(flat);
      path.push(ad(p, sc(n, lift(p, t))));
      nrms.push(n);
      p = snap(set, ad(p, sc(dir, length / (NS - 1))));
    }
    return { path, nrms };
  };

  /** satu arah sisir untuk seluruh kepala: lurus turun mengikuti miringnya kepala */
  const headDown = headDir([0, -1, -0.12]);
  const headLock = (hit: Vec3, length: number, flow: Vec3, raise: number, w: number) => {
    if (dist(torso, hit) < -0.02) return;
    for (let attempt = 0; attempt < 3; attempt++, length *= 0.7) {
      const shape = trace(hit, length, () => flow, (_p, t) => liftAt(t, 0) + raise * K);
      if (shape.path.some((p) => isFace(p) || dist(torso, p) < -0.025)) continue; // dipendekkan sampai tidak menutup muka atau tembus leher
      addLock(shape, hit, w, 0.04 * K, headColor, 0, 1, 0.012, headSet, 1, true, headSet, false);
      return;
    }
  };

  const headLocks = () => {
    if (!has('head', 'crown') || headSet.length === 0) return;
    const R = Math.abs(hs[0]);
    const spacing = 0.16 * K;
    const headLenMul = furStyle === 'plush' ? 0.72 : furStyle === 'curly' ? 0.80 : furStyle === 'spiky' ? 0.92 : 1.0;
    // [elevasi, batas samping dari belakang, panjang, tinggi lapis]
    const rows = [[1.0, 2.5, 0.31, 0.012], [0.55, 2.3, 0.32, 0.008], [0.1, 2.15, 0.3, 0.004], [-0.35, 1.9, 0.22, 0]];
    rows.forEach(([el, azMax, len, raise], ri) => {
      const n = Math.max(4, Math.round((2 * azMax * R * Math.cos(el)) / spacing));
      for (let i = 0; i <= n; i++) {
        // baris selang-seling seperti genteng, simetris kiri-kanan
        const half = ri % 2 === 1;
        if (half && i === n) continue;
        const az = -azMax + ((i + (half ? 0.5 : 0)) / n) * 2 * azMax;
        const hit = headHit([Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)]);
        if (!hit.hit || isFace(hit.point)) continue;
        headLock(hit.point, len * K * lenAll * headLenMul * (0.95 + 0.1 * rnd()), headDown, raise, spacing * 0.63);
      }
    });
    // ubun-ubun: 3 gumpal disisir lurus ke belakang
    for (const x of [-0.3, 0, 0.3]) {
      const hit = headHit([x, 1, 0.2]);
      if (!hit.hit) continue;
      headLock(hit.point, (x === 0 ? 0.38 : 0.33) * K * lenAll * headLenMul, headDir([x * 0.4, -0.2, -1]), 0.017, 0.098 * K);
    }
  };

  // ---------- 6. Jambul: Sapuan Samping, Tirai Belah Tengah, atau Poni Bulat Tebal ----------
  const bangsLocks = () => {
    if (!has('bangs') || headSet.length === 0) return;
    const bangsStyle = params.bangsStyle ?? 'swept';
    const mul = Math.max(0.48, Math.min(1.4, params.bangsLength / 1.65)) * styleBangsLen;
    const bangsRaiseBoost = furStyle === 'spiky' ? 0.022 : furStyle === 'curly' ? 0.008 : 0;
    const bangsFlare = furStyle === 'spiky' ? 0.044 : furStyle === 'plush' ? 0.012 : 0.022;
    const color = colorOf('bangs');

    if (bangsStyle === 'curtain') {
      const sideVec = headDir([1, 0, 0]);
      // [jarak dari tengah, panjang, setengah lebar]
      const pairs: [number, number, number][] = [
        [0.14, 0.42, 0.104],
        [0.36, 0.39, 0.104],
        [0.57, 0.31, 0.086],
      ];
      for (const side of [-1, 1] as const) {
        for (const [xAbs, len, w] of pairs) {
          const hit = headHit([side * xAbs, 0.96 - xAbs * 0.32, 0.12]);
          if (!hit.hit) continue;
          for (const [off, lm, wm, raise] of [
            [0, 1, 1, 0.014],
            [side * 0.65, 0.68, 0.56, -0.005],
          ]) {
            const start =
              off === 0 ? hit.point : snap(headSet, ad(hit.point, sc(sideVec, off * w * K)));
            const shape = trace(
              start,
              len * lm * mul * K,
              (_p, t) =>
                headDir([
                  side * (0.44 + xAbs * 0.36 + t * 0.36),
                  -0.50 - t * 0.34,
                  0.86 - t * 0.06,
                ]),
              (p, t) =>
                liftAt(t, bangsFlare) +
                (0.009 * smoothstep(0, 0.3, t) + raise + bangsRaiseBoost) * K +
                eyeClear(p)
            );
            addLock(shape, hit.point, w * wm * K, 0.052 * wm * K, color, 3, 0, 0.032, headSet, 0.65, false, headSet, false);
          }
        }
      }
      return;
    }

    if (bangsStyle === 'fluffy') {
      const sideVec = headDir([1, 0, 0]);
      // Lapisan bawah poni tebal simetris menutup dahi
      const lowerRow: [number, number, number][] = [
        [-0.56, 0.32, 0.092],
        [-0.28, 0.39, 0.112],
        [0, 0.42, 0.120],
        [0.28, 0.39, 0.112],
        [0.56, 0.32, 0.092],
      ];
      for (const [x, len, w] of lowerRow) {
        const hit = headHit([x, 0.94 - Math.abs(x) * 0.28, 0.15]);
        if (!hit.hit) continue;
        for (const [off, lm, wm, raise] of [
          [0, 1, 1, 0.015],
          [x < 0 ? -0.6 : 0.6, 0.66, 0.54, -0.004],
        ]) {
          const start =
            off === 0 ? hit.point : snap(headSet, ad(hit.point, sc(sideVec, off * w * K)));
          const shape = trace(
            start,
            len * lm * mul * K,
            (_p, t) =>
              headDir([x * 0.34 * (1 - 0.15 * t), -0.54 - t * 0.38, 0.88 - t * 0.16]),
            (p, t) =>
              liftAt(t, bangsFlare) +
              (0.010 * smoothstep(0, 0.3, t) + raise + bangsRaiseBoost) * K +
              eyeClear(p)
          );
          addLock(shape, hit.point, w * wm * K, 0.058 * wm * K, color, 3, 0, 0.028, headSet, 0.62, false, headSet, false);
        }
      }
      // Lapisan atas bertumpuk agar terlihat mengembang bulat khas Highland
      const upperRow: [number, number, number][] = [
        [-0.42, 0.27, 0.096],
        [-0.14, 0.31, 0.108],
        [0.14, 0.31, 0.108],
        [0.42, 0.27, 0.096],
      ];
      for (const [x, len, w] of upperRow) {
        const hit = headHit([x, 0.99 - Math.abs(x) * 0.22, 0.02]);
        if (!hit.hit) continue;
        const shape = trace(
          hit.point,
          len * mul * K,
          (_p, t) => headDir([x * 0.28, -0.44 - t * 0.36, 0.92 - t * 0.12]),
          (p, t) =>
            liftAt(t, bangsFlare) +
            (0.012 * smoothstep(0, 0.3, t) + 0.024 + bangsRaiseBoost) * K +
            eyeClear(p)
        );
        addLock(shape, hit.point, w * K, 0.056 * K, color, 3, 0, 0.026, headSet, 0.60, false, headSet, false);
      }
      return;
    }

    // Default 'swept': 5 gumpal besar disapu ke satu sisi
    // [posisi kiri-kanan, panjang, setengah lebar]
    for (const [x, len, w] of [[-0.6, 0.3, 0.085], [-0.31, 0.4, 0.108], [0, 0.45, 0.115], [0.3, 0.41, 0.108], [0.58, 0.31, 0.085]]) {
      const hit = headHit([x, 0.95 - Math.abs(x) * 0.3, 0.12]);
      if (!hit.hit) continue;
      const dir = headDir([x * 0.75 - 0.38, -0.55, 0.85]);
      const side = headDir([1, 0, 0]);
      for (const [off, lm, wm, raise] of [[0, 1, 1, 0.012], [x < 0 ? -0.7 : 0.7, 0.68, 0.55, -0.006]]) {
        const start = off === 0 ? hit.point : snap(headSet, ad(hit.point, sc(side, off * w * K)));
        const shape = trace(
          start,
          len * lm * mul * K,
          (_p, t) => [dir[0] - t * 0.25, dir[1] - t * 0.35, dir[2]],
          (p, t) => liftAt(t, bangsFlare) + (0.008 * smoothstep(0, 0.3, t) + raise + bangsRaiseBoost) * K + eyeClear(p)
        );
        addLock(shape, hit.point, w * wm * K, 0.052 * wm * K, color, 3, 0, 0.035, headSet, 0.65, false, headSet, false);
      }
    }
  };

  // ---------- 7. Kaki: 2 lapis ----------
  const legLocks = () => {
    if (!has('legFront', 'legBack')) return;
    const legLenMul = furStyle === 'plush' ? 0.68 : furStyle === 'curly' ? 0.78 : furStyle === 'spiky' ? 0.90 : 1.0;
    for (const hoof of compiled.accessories.filter((a) => a.shape === 'hoof')) {
      const m = hoof.worldMatrix;
      const cx = m[12];
      const cz = m[14];
      const top = m[13] + Math.hypot(m[4], m[5], m[6]) * 0.7;
      const group = 5 + (cz > bc[2] ? 0 : 2) + (cx >= 0 ? 0 : 1);
      // [tinggi di atas kuku, panjang, ujung terangkat]
      [[0.3, 0.23, 0.006], [0.15, 0.18, 0.048]].forEach(([rise, len, flare], li) => {
        for (let i = 0; i < 7; i++) {
          const a = ((i + li * 0.5) / 7) * Math.PI * 2;
          const o: Vec3 = [Math.cos(a), 0, Math.sin(a)];
          const c = hang(legPrims, cx, cz, o, top + rise * K, len * legLenMul * K * (0.9 + 0.2 * rnd()), flare);
          if (!c) continue;
          const inner = (cx >= 0 ? 1 : -1) * o[0] < -0.45;
          addLock(c, c.root, 0.07 * K, 0.034 * K, legColor, inner ? 2 : 1, group, 0.015, legPrims, li === 0 ? 1 : 0.35, true, noHeadPrims, false, li === 1 ? 0.55 : 0.25);
        }
      });
    }
  };

  // ---------- 8. Perut bawah (hanya kalau dicentang) ----------
  const bellyLocks = () => {
    if (!params.underbellyFur || !has('body', 'skirt')) return;
    for (const column of [-0.5, 0, 0.5]) {
      for (let i = 0; i < 5; i++) {
        const z0 = zf - ((zf - zr) * i) / 4;
        const path: Vec3[] = [];
        const nrms: Vec3[] = [];
        for (let k = 0; k < NS; k++) {
          const t = k / (NS - 1);
          const h = raymarchSdfSurface(torso, [column * rx, bc[1] - 2.5, z0 - t * 0.3 * K], [0, 1, 0]);
          if (!h.hit) break;
          path.push(ad(h.point, sc(h.normal, liftAt(t, 0))));
          nrms.push(h.normal);
        }
        if (path.length < NS) continue;
        addLock({ path, nrms }, path[0], 0.085 * K, 0.034 * K, coat, 1, 4, 0.02, torso, 1, true, torso, true);
      }
    }
  };

  // ---------- 9. Pengisi: cari kulit yang masih terbuka, tambal ----------
  const allLegs = prims.filter((p) => p.id === 'legs-front' || p.id === 'legs-back');
  const headCovered: { p: Vec3; r: number }[] = [];
  const torsoCovered: { p: Vec3; r: number }[] = [];
  const legCovered: { p: Vec3; r: number }[] = [];
  const mark = (plan: LockPlan) => {
    const target = plan.group <= 1 ? headCovered : plan.group >= 5 ? legCovered : torsoCovered;
    for (let k = 1; k <= 9; k++) {
      const t = k / (NS - 1);
      const swell = t < 0.35 ? 0.62 + 0.38 * (t / 0.35) : 1 - Math.pow((t - 0.35) / 0.65, 1.7);
      target.push({ p: plan.path[k], r: plan.w * swell + 0.018 * K });
    }
  };
  const fillGaps = () => {
    plans.forEach(mark);
    const gaps: { p: Vec3; n: Vec3 }[] = [];
    const pos = sdfMesh.positions;
    const nor = sdfMesh.normals;
    for (let i = 0; i < pos.length; i += 3) {
      gaps.push({ p: [pos[i], pos[i + 1], pos[i + 2]], n: [nor[i], nor[i + 1], nor[i + 2]] });
    }
    for (let i = gaps.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [gaps[i], gaps[j]] = [gaps[j], gaps[i]];
    }
    for (const { p, n } of gaps) {
      if (p[1] < floorY + 0.16 * K || inBib(p, n) || nearTail(p)) continue;
      const head = headSet.length > 0 && dist(headSet, p) < 0.03;
      const leg = !head && p[1] < bc[1] - ry * 0.55 && allLegs.length > 0 && dist(allLegs, p) < 0.04;
      const cov = head ? headCovered : leg ? legCovered : torsoCovered;
      if (cov.some((c) => dist3(c.p, p) < c.r)) continue;
      if (head && (!has('head', 'crown') || isFace(p))) continue;
      if (leg && !has('legFront', 'legBack')) continue;
      if (!head && !leg && (!has('body', 'skirt') || (!params.underbellyFur && n[1] < -0.42))) continue;
      if (!head && !leg && dist(torso, p) > 0.03) continue; // moncong dll
      const set = head ? headSet : leg ? allLegs : torso;
      const skinSet = head ? headSet : leg ? noHeadPrims : torso;
      const f: Vec3 = leg ? [0, -1, 0]
        : head ? headDown
          : n[1] > 0.6 || n[1] < -0.42 ? [0, -0.25, -1] : [0, -1, -0.35];
      const flat = sb(f, sc(n, dot3(f, n)));
      const dir: Vec3 = Math.hypot(flat[0], flat[1], flat[2]) > 0.1 ? normalize3(flat) : [0, -1, 0];
      const gapLenMul = leg
        ? furStyle === 'plush'
          ? 0.68
          : furStyle === 'curly'
            ? 0.78
            : 1.0
        : head
          ? furStyle === 'plush'
            ? 0.72
            : furStyle === 'curly'
              ? 0.80
              : 1.0
          : styleBodyLen;
      const length = (leg ? 0.17 : head ? 0.21 : 0.27) * gapLenMul * K;
      // pangkal digeser ke hulu supaya bagian terlebar jatuh di celah (jangan masuk volume lain)
      let root = snap(set, sb(p, sc(dir, length * 0.35)));
      if (head && dist(torso, root) < -0.02) root = p;
      if (!head && !leg && headSet.length > 0 && dist(headSet, root) < -0.02) root = p;
      if (head && (isFace(root) || dist(torso, root) < -0.02)) continue;
      if (!head && !leg && headSet.length > 0 && dist(headSet, root) < -0.02) continue;
      const shape = trace(root, length, () => f, (_q, t) => liftAt(t, 0) - 0.002 * K, set);
      if (head && shape.path.some((q) => isFace(q) || dist(torso, q) < -0.025)) continue;
      if (!head && !leg && headSet.length > 0 && shape.path.some((q) => dist(headSet, q) < -0.025)) continue;
      const group = head ? 1 : leg ? 5 + (p[2] > bc[2] ? 0 : 2) + (p[0] >= 0 ? 0 : 1) : 4;
      const gapColor = head ? headColor : leg ? legColor : skirtColor;
      addLock(shape, root, (leg ? 0.066 : 0.085) * K, 0.034 * K, gapColor, 1, group, 0.015, set, 1, true, skinSet, !leg && !head);
      mark(plans[plans.length - 1]);
    }
  };

  bodyLayers();
  rumpLocks();
  skirtLocks();
  bibLocks();
  headLocks();
  bangsLocks();
  legLocks();
  bellyLocks();
  fillGaps();

  // =========================================================================
  // BANGUN GEOMETRI
  // =========================================================================
  const positionsArr: number[] = [];
  const normalsArr: number[] = [];
  const colorsArr: number[] = [];
  const metaArr: number[] = [];
  const boneIdxArr: number[] = [];
  const boneWgtArr: number[] = [];
  const hangArr: number[] = [];
  const triIdxArr: number[] = [];
  const wireIdxArr: number[] = [];
  const objFaceArr: number[] = [];
  const groups: { name: string; faceStart: number }[] = [];
  let totalQuads = 0;
  let totalTris = 0;

  const at = (arr: Vec3[], t: number): Vec3 => {
    const x = clamp01(t) * (NS - 1);
    const i = Math.min(NS - 2, Math.floor(x));
    const f = x - i;
    return [mix(arr[i][0], arr[i + 1][0], f), mix(arr[i][1], arr[i + 1][1], f), mix(arr[i][2], arr[i + 1][2], f)];
  };

  plans.sort((a, b) => a.group - b.group);
  let lastGroup = -1;

  for (const plan of plans) {
    if (plan.group !== lastGroup) {
      lastGroup = plan.group;
      groups.push({ name: GROUP_NAMES[plan.group], faceStart: objFaceArr.length / 4 });
    }
    const baseLevel = LEVELS[plan.level];
    const sec: Sec =
      furStyle === 'curly'
        ? plan.level === 2
          ? baseLevel.sec
          : S6_CURLY
        : furStyle === 'spiky'
          ? plan.level === 2
            ? baseLevel.sec
            : S6_SPIKY
          : furStyle === 'plush'
            ? plan.level === 2
              ? baseLevel.sec
              : S6_PLUSH
            : baseLevel.sec;
    const ts: number[] =
      furStyle === 'curly' || furStyle === 'wavy'
        ? plan.level === 0 || plan.level === 3
          ? T11
          : T9
        : baseLevel.t;
    const NA = sec.length;
    const NR = ts.length;
    const base = positionsArr.length / 3;
    const verts: Vec3[] = [];

    const addVert = (p: Vec3, uvT: number, across: number) => {
      verts.push(p);
      positionsArr.push(p[0], p[1], p[2]);
      colorsArr.push(clamp01(plan.color[0]), clamp01(plan.color[1]), clamp01(plan.color[2]));
      metaArr.push(uvT, across, fur.roughness, plan.phase);
      const w = plan.perVertexSkin || !plan.anchor ? p : plan.anchor;
      const sk = computePointSkinWeights(w[0], w[1], w[2], plan.skinPrims ?? torso, rig);
      boneIdxArr.push(...sk.idx);
      boneWgtArr.push(...sk.wgt);
      hangArr.push(plan.hangWeight);
    };

    for (let i = 0; i < NR; i++) {
      const t = ts[i];
      const T = normalize3(sb(at(plan.path, t + 0.083), at(plan.path, t - 0.083)));
      const raw = at(plan.nrms, t);
      const N = normalize3(sb(raw, sc(T, dot3(raw, T))));
      const B = normalize3(cross3(N, T));
      const basePos = at(plan.path, t);
      let center: Vec3;
      if (furStyle === 'curly') {
        const coilEnv = Math.sin(Math.PI * Math.pow(t, 0.78));
        const coilAmp = plan.w * 0.44 * coilEnv;
        const coilAng = t * Math.PI * 3.1 + plan.phase;
        center = ad(
          basePos,
          ad(
            sc(B, Math.cos(coilAng) * coilAmp),
            sc(N, (0.45 + 0.55 * Math.sin(coilAng)) * coilAmp * 0.72)
          )
        );
      } else if (furStyle === 'wavy') {
        const waveEnv = Math.sin(Math.PI * Math.pow(t, 0.72));
        const sWave =
          (Math.abs(plan.wave) + 0.012 * K) *
          (plan.wave >= 0 ? 1 : -1) *
          2.2 *
          Math.sin(t * 7.8 + plan.phase) *
          waveEnv;
        const nRipple =
          (Math.abs(plan.wave) + 0.01 * K) *
          0.38 *
          (0.5 + 0.5 * Math.cos(t * 7.8 + plan.phase)) *
          waveEnv;
        center = ad(basePos, ad(sc(B, sWave), sc(N, nRipple)));
      } else {
        center = ad(basePos, sc(B, plan.wave * Math.sin(t * 4.6 + plan.phase) * t));
      }
      if (i === NR - 1) {
        const wTip = Math.max(0.0008, plan.w * 0.14);
        const hTip = Math.max(0.0008, plan.h * 0.14);
        for (const [u, v] of sec) {
          const q = ad(center, sc(B, u * wTip));
          addVert(ad(q, sc(N, v * hTip)), 1, u);
        }
        break;
      }
      const swell =
        furStyle === 'curly'
          ? t < 0.45
            ? mix(0.66, 1.05, Math.sin(((t / 0.45) * Math.PI) / 2))
            : Math.pow(Math.max(0, 1 - Math.pow((t - 0.45) / 0.55, 2.0)), 0.78)
          : furStyle === 'spiky'
            ? t < 0.22
              ? mix(0.84, 1.06, t / 0.22)
              : Math.pow(Math.max(0, 1 - (t - 0.22) / 0.78), 1.35)
            : furStyle === 'plush'
              ? t < 0.42
                ? mix(0.72, 1.04, Math.sin(((t / 0.42) * Math.PI) / 2))
                : Math.pow(Math.max(0, 1 - Math.pow((t - 0.42) / 0.58, 1.85)), 0.82)
              : t < 0.35
                ? mix(0.62, 1, Math.sin(((t / 0.35) * Math.PI) / 2))
                : Math.pow(Math.max(0, 1 - Math.pow((t - 0.35) / 0.65, 1.7)), 0.95);
      const W = plan.w * swell + 0.0015;
      const H = plan.h * swell + 0.001;
      const base0 = basePos;
      const clearance = dist(plan.surf, base0);
      const hugW = plan.hug >= 1 ? 1 : 1 - smoothstep(plan.hug - 0.15, plan.hug + 0.1, t);
      const disp = sb(center, basePos);
      const dispN = dot3(disp, N);
      const dispTan = sb(disp, sc(N, dispN));
      for (const [u, v] of sec) {
        let q = ad(ad(basePos, dispTan), sc(B, u * W));
        if (hugW > 0) {
          // tiap sisi mengikuti lengkung kulit, jadi tepinya tidak melayang
          const gap = Math.max(-W, Math.min(W, dist(plan.surf, q) - clearance));
          q = sb(q, sc(normalAt(plan.surf, q), gap * hugW));
        }
        addVert(ad(q, sc(N, v * H + dispN)), t, u);
      }
    }

    const accum = verts.map((): Vec3 => [0, 0, 0]);
    const tri = (x: number, y: number, z: number) => {
      const f = cross3(sb(verts[y], verts[x]), sb(verts[z], verts[x]));
      for (const q of [x, y, z]) accum[q] = ad(accum[q], f);
      triIdxArr.push(base + x, base + y, base + z);
      totalTris++;
    };
    const pushFurQuad = (v0: number, v1: number, v2: number, v3: number) => {
      tri(v0, v1, v2);
      tri(v0, v2, v3);
      objFaceArr.push(base + v0, base + v1, base + v2, base + v3);
      totalQuads++;
    };
    const pushFurCap = (ringStart: number, reverse: boolean) => {
      const half = Math.floor(NA / 2);
      const idxAt = (idx: number) =>
        ringStart + (reverse ? (NA - idx) % NA : idx % NA);
      for (let k = 0; k < half - 1; k++) {
        const i0 = k === 0 ? 0 : NA - k;
        const i1 = k + 1;
        const i2 = k + 2;
        const i3 = NA - 1 - k;
        const v0 = idxAt(i0);
        const v1 = idxAt(i1);
        const v2 = idxAt(i2);
        const v3 = idxAt(i3);
        pushFurQuad(v0, v1, v2, v3);
        wireIdxArr.push(base + v0, base + v1, base + v1, base + v2, base + v2, base + v3, base + v3, base + v0);
      }
    };

    for (let i = 0; i < NR - 1; i++) {
      for (let j = 0; j < NA; j++) {
        const j2 = (j + 1) % NA;
        const a = i * NA + j;
        const b = i * NA + j2;
        // sisi bawah di pangkal tertimbun kulit: tidak dibuat
        if (!plan.hang && ts[i + 1] <= 0.46 && (sec[j][1] < 0 || sec[j2][1] < 0)) continue;
        pushFurQuad(a, b, b + NA, a + NA);
        wireIdxArr.push(base + a, base + a + NA, base + a, base + b);
      }
    }
    pushFurCap((NR - 1) * NA, false);
    if (plan.hang) {
      pushFurCap(0, true);
    }

    for (let i = 0; i < verts.length; i++) {
      const n = accum[i];
      const l = Math.hypot(n[0], n[1], n[2]);
      if (l > 1e-12) normalsArr.push(n[0] / l, n[1] / l, n[2] / l);
      else normalsArr.push(plan.nrms[0][0], plan.nrms[0][1], plan.nrms[0][2]);
    }
  }

  return {
    instanceCount: strokeCount,
    positions: new Float32Array(positionsArr),
    normals: new Float32Array(normalsArr),
    colors: new Float32Array(colorsArr),
    meta: new Float32Array(metaArr),
    boneIndices: new Float32Array(boneIdxArr),
    boneWeights: new Float32Array(boneWgtArr),
    hangWeights: new Float32Array(hangArr),
    indices: new Uint32Array(triIdxArr),
    wireIndices: new Uint32Array(wireIdxArr),
    objFaces: new Uint32Array(objFaceArr),
    groups,
    tipLightness: params.tipLightness,
    vertexCount: positionsArr.length / 3,
    totalQuads,
    totalTris,
  };
}

/**
 * Bakes procedural anatomical brush-stroke fur quads & prong triangles into OBJ lines.
 */
export function appendBakedFurObjLines(
  fur: FurMeshBuffers,
  startVertexOffset: number,
  lines: string[]
): number {
  if (fur.vertexCount === 0 || fur.objFaces.length === 0) return startVertexOffset;
  lines.push('g Stylized_BrushStroke_Fur_Coat');
  const p = fur.positions;
  const n = fur.normals;
  const cols = fur.colors;
  const faces = fur.objFaces;

  for (let i = 0; i < fur.vertexCount; i++) {
    const o = i * 3;
    lines.push(
      `v ${p[o].toFixed(5)} ${p[o + 1].toFixed(5)} ${p[o + 2].toFixed(5)} ${cols[o].toFixed(4)} ${cols[o + 1].toFixed(4)} ${cols[o + 2].toFixed(4)}`
    );
    lines.push(
      `vn ${n[o].toFixed(5)} ${n[o + 1].toFixed(5)} ${n[o + 2].toFixed(5)}`
    );
  }

  let gi = 0;
  for (let k = 0; k < faces.length; k += 4) {
    while (fur.groups && gi < fur.groups.length && fur.groups[gi].faceStart === k / 4) {
      lines.push(`g ${fur.groups[gi++].name}`);
    }
    const a = startVertexOffset + faces[k];
    const b = startVertexOffset + faces[k + 1];
    const c = startVertexOffset + faces[k + 2];
    const dRaw = faces[k + 3];
    if (dRaw === 0xffffffff) {
      lines.push(`f ${a}//${a} ${b}//${b} ${c}//${c}`);
    } else {
      const d = startVertexOffset + dRaw;
      lines.push(`f ${a}//${a} ${b}//${b} ${c}//${c} ${d}//${d}`);
    }
  }

  return startVertexOffset + fur.vertexCount;
}

