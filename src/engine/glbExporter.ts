import {
  evaluateAnimalAnimation,
  extractAnimalRigFromPrims,
  MAX_BONES,
} from './animation';
import { buildFurClumpPrototype, type FurInstanceBuffers } from './furBuilder';
import type { GeneratedMesh } from './marchingCubes';
import { mat4Invert, mat4Multiply, transformPoint } from './math';
import {
  BONE_FUR_COLLAR_0,
  BONE_NECK,
  FUR_COLLAR_BONE_COUNT,
  type CompiledScene,
} from './sdf';
import type { Vec3 } from '../types/animal';

const BONE_NAMES = [
  'Body',
  'Neck',
  'Head',
  'Leg_FL',
  'Leg_FR',
  'Leg_BL',
  'Leg_BR',
  'Tail',
  'Ear_L',
  'Ear_R',
  'Hump',
  'Eye_L',
  'Eye_R',
  'Happy_L',
  'Happy_R',
  'Refuse_L',
  'Refuse_R',
  'FurCollar_0',
  'FurCollar_1',
  'FurCollar_2',
  'FurCollar_3',
  'FurCollar_4',
  'FurCollar_5',
];

const BONE_PARENTS = [
  -1, // 0: Body
  0,  // 1: Neck -> Body
  1,  // 2: Head -> Neck
  0,  // 3: Leg_FL -> Body
  0,  // 4: Leg_FR -> Body
  0,  // 5: Leg_BL -> Body
  0,  // 6: Leg_BR -> Body
  0,  // 7: Tail -> Body
  2,  // 8: Ear_L -> Head
  2,  // 9: Ear_R -> Head
  0,  // 10: Hump -> Body
  2,  // 11: Eye_L -> Head
  2,  // 12: Eye_R -> Head
  2,  // 13: Happy_L -> Head
  2,  // 14: Happy_R -> Head
  2,  // 15: Refuse_L -> Head
  2,  // 16: Refuse_R -> Head
  BONE_NECK, // 17: FurCollar_0 -> Neck
  BONE_NECK, // 18: FurCollar_1 -> Neck
  BONE_NECK, // 19: FurCollar_2 -> Neck
  BONE_NECK, // 20: FurCollar_3 -> Neck
  BONE_NECK, // 21: FurCollar_4 -> Neck
  BONE_NECK, // 22: FurCollar_5 -> Neck
];

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(e0: number, e1: number, x: number): number {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
}

function srgbToLinear(c: number): number {
  return Math.pow(clamp01(c), 2.2);
}

function fract(x: number): number {
  return x - Math.floor(x);
}

function mix(a: number, b: number, t: number): number {
  return a * (1 - t) + b * t;
}

function hash31(px: number, py: number, pz: number): number {
  let x = fract(px * 0.1031);
  let y = fract(py * 0.1031);
  let z = fract(pz * 0.1031);
  const d = x * (y + 33.33) + y * (z + 33.33) + z * (x + 33.33);
  x += d;
  y += d;
  z += d;
  return fract((x + y) * z);
}

function noise3(px: number, py: number, pz: number): number {
  const ix = Math.floor(px), iy = Math.floor(py), iz = Math.floor(pz);
  let fx = px - ix, fy = py - iy, fz = pz - iz;
  fx = fx * fx * (3 - 2 * fx);
  fy = fy * fy * (3 - 2 * fy);
  fz = fz * fz * (3 - 2 * fz);
  return mix(
    mix(
      mix(hash31(ix, iy, iz), hash31(ix + 1, iy, iz), fx),
      mix(hash31(ix, iy + 1, iz), hash31(ix + 1, iy + 1, iz), fx),
      fy
    ),
    mix(
      mix(hash31(ix, iy, iz + 1), hash31(ix + 1, iy, iz + 1), fx),
      mix(hash31(ix, iy + 1, iz + 1), hash31(ix + 1, iy + 1, iz + 1), fx),
      fy
    ),
    fz
  );
}

/**
 * Evaluates procedural 3D spots & stripes in linear RGB, matching the WebGL2 fragment shader.
 */
function evalSdfVertexLinearColor(
  bindPos: Vec3,
  srgbCol: Vec3,
  compiled: CompiledScene
): Vec3 {
  let r = srgbToLinear(srgbCol[0]);
  let g = srgbToLinear(srgbCol[1]);
  let b = srgbToLinear(srgbCol[2]);

  if (compiled.stripes.enabled) {
    const bp = transformPoint(compiled.stripes.invBodyMatrix, bindPos);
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
    const sp = transformPoint(spot.invMatrix, bindPos);
    const nWarp =
      (noise3(
        bindPos[0] * 2.4 + i * 5.1,
        bindPos[1] * 2.4 + i * 5.1,
        bindPos[2] * 2.4 + i * 5.1
      ) -
        0.5) *
      0.38;
    const dist = Math.hypot(sp[0], sp[1], sp[2]) + nWarp;
    const soft = Math.max(0.02, spot.softness);
    const mask = 1.0 - smoothstep(1.0 - soft, 1.0 + soft, dist);
    r = mix(r, srgbToLinear(spot.color[0]), mask);
    g = mix(g, srgbToLinear(spot.color[1]), mask);
    b = mix(b, srgbToLinear(spot.color[2]), mask);
  }

  return [r, g, b];
}

function mat4Translate(tx: number, ty: number, tz: number): Float32Array {
  const m = new Float32Array(16);
  m[0] = 1;
  m[5] = 1;
  m[10] = 1;
  m[15] = 1;
  m[12] = tx;
  m[13] = ty;
  m[14] = tz;
  return m;
}

/**
 * Extracts unit quaternion [x, y, z, w] from upper-left 3x3 of a column-major 4x4 rigid matrix.
 */
function mat4ToQuat(m: Float32Array): [number, number, number, number] {
  const m00 = m[0], m10 = m[1], m20 = m[2];
  const m01 = m[4], m11 = m[5], m21 = m[6];
  const m02 = m[8], m12 = m[9], m22 = m[10];

  const trace = m00 + m11 + m22;
  let qx: number, qy: number, qz: number, qw: number;
  if (trace > 0) {
    const s = 0.5 / Math.sqrt(trace + 1.0);
    qw = 0.25 / s;
    qx = (m21 - m12) * s;
    qy = (m02 - m20) * s;
    qz = (m10 - m01) * s;
  } else if (m00 > m11 && m00 > m22) {
    const s = 2.0 * Math.sqrt(1.0 + m00 - m11 - m22);
    qw = (m21 - m12) / s;
    qx = 0.25 * s;
    qy = (m01 + m10) / s;
    qz = (m02 + m20) / s;
  } else if (m11 > m22) {
    const s = 2.0 * Math.sqrt(1.0 + m11 - m00 - m22);
    qw = (m02 - m20) / s;
    qx = (m01 + m10) / s;
    qy = 0.25 * s;
    qz = (m12 + m21) / s;
  } else {
    const s = 2.0 * Math.sqrt(1.0 + m22 - m00 - m11);
    qw = (m10 - m01) / s;
    qx = (m02 + m20) / s;
    qy = (m12 + m21) / s;
    qz = 0.25 * s;
  }
  const len = Math.hypot(qx, qy, qz, qw) || 1;
  return [qx / len, qy / len, qz / len, qw / len];
}

function nlerpQuat(
  a: [number, number, number, number],
  b: [number, number, number, number],
  t: number
): [number, number, number, number] {
  const dot = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];
  const sign = dot < 0 ? -1 : 1;
  const rx = a[0] * (1 - t) + b[0] * sign * t;
  const ry = a[1] * (1 - t) + b[1] * sign * t;
  const rz = a[2] * (1 - t) + b[2] * sign * t;
  const rw = a[3] * (1 - t) + b[3] * sign * t;
  const len = Math.hypot(rx, ry, rz, rw) || 1;
  return [rx / len, ry / len, rz / len, rw / len];
}

interface BinChunkBuilder {
  chunks: Uint8Array[];
  byteLength: number;
  bufferViews: Record<string, unknown>[];
  accessors: Record<string, unknown>[];
}

function createBinBuilder(): BinChunkBuilder {
  return {
    chunks: [],
    byteLength: 0,
    bufferViews: [],
    accessors: [],
  };
}

function appendBytes(
  builder: BinChunkBuilder,
  bytes: Uint8Array,
  target?: number
): number {
  const pad = (4 - (builder.byteLength % 4)) % 4;
  if (pad > 0) {
    builder.chunks.push(new Uint8Array(pad));
    builder.byteLength += pad;
  }
  const byteOffset = builder.byteLength;
  builder.chunks.push(bytes);
  builder.byteLength += bytes.byteLength;

  const view: Record<string, unknown> = {
    buffer: 0,
    byteOffset,
    byteLength: bytes.byteLength,
  };
  if (target !== undefined) view.target = target;
  builder.bufferViews.push(view);
  return builder.bufferViews.length - 1;
}

function addVec3Accessor(
  builder: BinChunkBuilder,
  data: Float32Array,
  target?: number,
  includeMinMax = false
): number {
  const bytes = new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
  const bufferView = appendBytes(builder, bytes, target);
  const acc: Record<string, unknown> = {
    bufferView,
    componentType: 5126, // FLOAT
    count: data.length / 3,
    type: 'VEC3',
  };
  if (includeMinMax && data.length >= 3) {
    let minX = Infinity, minY = Infinity, minZ = Infinity;
    let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
    for (let i = 0; i < data.length; i += 3) {
      const x = data[i], y = data[i + 1], z = data[i + 2];
      if (x < minX) minX = x; if (x > maxX) maxX = x;
      if (y < minY) minY = y; if (y > maxY) maxY = y;
      if (z < minZ) minZ = z; if (z > maxZ) maxZ = z;
    }
    acc.min = [minX, minY, minZ];
    acc.max = [maxX, maxY, maxZ];
  }
  builder.accessors.push(acc);
  return builder.accessors.length - 1;
}

function addVec4FloatAccessor(
  builder: BinChunkBuilder,
  data: Float32Array,
  target?: number
): number {
  const bytes = new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
  const bufferView = appendBytes(builder, bytes, target);
  builder.accessors.push({
    bufferView,
    componentType: 5126,
    count: data.length / 4,
    type: 'VEC4',
  });
  return builder.accessors.length - 1;
}

function addVec4UByteAccessor(
  builder: BinChunkBuilder,
  data: Uint8Array,
  target?: number
): number {
  const bufferView = appendBytes(builder, data, target);
  builder.accessors.push({
    bufferView,
    componentType: 5121, // UNSIGNED_BYTE
    count: data.length / 4,
    type: 'VEC4',
  });
  return builder.accessors.length - 1;
}

function addScalarFloatAccessor(
  builder: BinChunkBuilder,
  data: Float32Array,
  includeMinMax = false
): number {
  const bytes = new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
  const bufferView = appendBytes(builder, bytes);
  const acc: Record<string, unknown> = {
    bufferView,
    componentType: 5126,
    count: data.length,
    type: 'SCALAR',
  };
  if (includeMinMax && data.length > 0) {
    let min = Infinity, max = -Infinity;
    for (let i = 0; i < data.length; i++) {
      if (data[i] < min) min = data[i];
      if (data[i] > max) max = data[i];
    }
    acc.min = [min];
    acc.max = [max];
  }
  builder.accessors.push(acc);
  return builder.accessors.length - 1;
}

function addScalarUIntAccessor(
  builder: BinChunkBuilder,
  data: Uint32Array,
  target: number
): number {
  const bytes = new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
  const bufferView = appendBytes(builder, bytes, target);
  builder.accessors.push({
    bufferView,
    componentType: 5125, // UNSIGNED_INT
    count: data.length,
    type: 'SCALAR',
  });
  return builder.accessors.length - 1;
}

function addMat4Accessor(builder: BinChunkBuilder, data: Float32Array): number {
  const bytes = new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
  const bufferView = appendBytes(builder, bytes);
  builder.accessors.push({
    bufferView,
    componentType: 5126,
    count: data.length / 16,
    type: 'MAT4',
  });
  return builder.accessors.length - 1;
}

function packSkinAttributes(
  boneIndices: Float32Array | undefined,
  boneWeights: Float32Array | undefined,
  vertCount: number
): { joints: Uint8Array; weights: Float32Array } {
  const joints = new Uint8Array(vertCount * 4);
  const weights = new Float32Array(vertCount * 4);
  for (let i = 0; i < vertCount; i++) {
    const o = i * 4;
    if (boneIndices && boneWeights && o + 3 < boneWeights.length) {
      joints[o] = Math.max(0, Math.min(MAX_BONES - 1, Math.round(boneIndices[o])));
      joints[o + 1] = Math.max(0, Math.min(MAX_BONES - 1, Math.round(boneIndices[o + 1])));
      joints[o + 2] = Math.max(0, Math.min(MAX_BONES - 1, Math.round(boneIndices[o + 2])));
      joints[o + 3] = Math.max(0, Math.min(MAX_BONES - 1, Math.round(boneIndices[o + 3])));
      let w0 = Math.max(0, boneWeights[o]);
      let w1 = Math.max(0, boneWeights[o + 1]);
      let w2 = Math.max(0, boneWeights[o + 2]);
      let w3 = Math.max(0, boneWeights[o + 3]);
      const sum = w0 + w1 + w2 + w3;
      if (sum > 1e-6) {
        w0 /= sum; w1 /= sum; w2 /= sum; w3 /= sum;
      } else {
        w0 = 1; w1 = 0; w2 = 0; w3 = 0;
      }
      weights[o] = w0;
      weights[o + 1] = w1;
      weights[o + 2] = w2;
      weights[o + 3] = w3;
    } else {
      joints[o] = 0;
      weights[o] = 1;
    }
  }
  return { joints, weights };
}

function sanitizeNormals(normals: Float32Array): Float32Array {
  const out = new Float32Array(normals.length);
  for (let i = 0; i < normals.length; i += 3) {
    const nx = normals[i], ny = normals[i + 1], nz = normals[i + 2];
    const len = Math.hypot(nx, ny, nz);
    if (len > 1e-6) {
      out[i] = nx / len;
      out[i + 1] = ny / len;
      out[i + 2] = nz / len;
    } else {
      out[i] = 0;
      out[i + 1] = 1;
      out[i + 2] = 0;
    }
  }
  return out;
}

/**
 * Exports the sculpted animal as a binary glTF 2.0 (.glb) asset including:
 * - Full 17-bone skeletal rig & skin weights (with rigid facial swap joints)
 * - Baked procedural spots, stripes & vertex linear colors
 * - Skinned instanced fur coat (Highland / Yak)
 * - Five looping animation clips: Idle, Walk, Eat, Happy, Refuse
 */
export function exportAnimalToGlb(
  compiled: CompiledScene,
  sdfMesh: GeneratedMesh,
  accMesh: GeneratedMesh,
  animalName: string,
  fur?: FurInstanceBuffers
): Uint8Array {
  const bin = createBinBuilder();
  const rig = extractAnimalRigFromPrims(compiled.sdfPrims, compiled);

  const gltfNodes: Record<string, unknown>[] = [];
  const gltfMeshes: Record<string, unknown>[] = [];
  const sceneRootNodes: number[] = [];

  // 1. Skeleton Joint Nodes (0 .. MAX_BONES - 1)
  const boneChildren: number[][] = Array.from({ length: MAX_BONES }, () => []);
  for (let b = 0; b < MAX_BONES; b++) {
    const p = BONE_PARENTS[b];
    if (p >= 0) boneChildren[p].push(b);
  }
  for (let b = 0; b < MAX_BONES; b++) {
    const p = BONE_PARENTS[b];
    const pivot = rig.pivots[b];
    const parentPivot = p >= 0 ? rig.pivots[p] : ([0, 0, 0] as Vec3);
    const node: Record<string, unknown> = {
      name: BONE_NAMES[b],
      translation: [
        pivot[0] - parentPivot[0],
        pivot[1] - parentPivot[1],
        pivot[2] - parentPivot[2],
      ],
      rotation: [0, 0, 0, 1],
    };
    if (boneChildren[b].length > 0) node.children = boneChildren[b];
    gltfNodes.push(node);
  }
  sceneRootNodes.push(0); // Body root joint

  // Inverse Bind Matrices (translate(-pivot))
  const ibmData = new Float32Array(MAX_BONES * 16);
  const plusPivotMats: Float32Array[] = [];
  for (let b = 0; b < MAX_BONES; b++) {
    const p = rig.pivots[b];
    ibmData.set(mat4Translate(-p[0], -p[1], -p[2]), b * 16);
    plusPivotMats.push(mat4Translate(p[0], p[1], p[2]));
  }
  const ibmAccessor = addMat4Accessor(bin, ibmData);

  const gltfMaterials = [
    {
      name: 'WhimsyClayMat',
      pbrMetallicRoughness: {
        baseColorFactor: [1, 1, 1, 1],
        metallicFactor: 0.0,
        roughnessFactor: 0.78,
      },
    },
    {
      name: 'WhimsyFurMat',
      pbrMetallicRoughness: {
        baseColorFactor: [1, 1, 1, 1],
        metallicFactor: 0.0,
        roughnessFactor: 0.88,
      },
    },
  ];

  // 2. SDF Body Mesh (bake procedural spots & stripes into COLOR_0)
  if (sdfMesh.vertexCount > 0) {
    const sdfColorsLin = new Float32Array(sdfMesh.vertexCount * 3);
    for (let i = 0; i < sdfMesh.vertexCount; i++) {
      const o = i * 3;
      const lin = evalSdfVertexLinearColor(
        [sdfMesh.positions[o], sdfMesh.positions[o + 1], sdfMesh.positions[o + 2]],
        [sdfMesh.colors[o], sdfMesh.colors[o + 1], sdfMesh.colors[o + 2]],
        compiled
      );
      sdfColorsLin[o] = lin[0];
      sdfColorsLin[o + 1] = lin[1];
      sdfColorsLin[o + 2] = lin[2];
    }
    const sdfNorms = sanitizeNormals(sdfMesh.normals);
    const sdfSkin = packSkinAttributes(
      sdfMesh.boneIndices,
      sdfMesh.boneWeights,
      sdfMesh.vertexCount
    );
    const posAcc = addVec3Accessor(bin, sdfMesh.positions, 34962, true);
    const normAcc = addVec3Accessor(bin, sdfNorms, 34962, false);
    const colAcc = addVec3Accessor(bin, sdfColorsLin, 34962, false);
    const jntAcc = addVec4UByteAccessor(bin, sdfSkin.joints, 34962);
    const wgtAcc = addVec4FloatAccessor(bin, sdfSkin.weights, 34962);

    const meshIdx = gltfMeshes.length;
    gltfMeshes.push({
      name: `${animalName}_Body`,
      primitives: [
        {
          attributes: {
            POSITION: posAcc,
            NORMAL: normAcc,
            COLOR_0: colAcc,
            JOINTS_0: jntAcc,
            WEIGHTS_0: wgtAcc,
          },
          material: 0,
          mode: 4,
        },
      ],
    });
    const nodeIdx = gltfNodes.length;
    gltfNodes.push({
      name: `${animalName}_Body`,
      mesh: meshIdx,
      skin: 0,
    });
    sceneRootNodes.push(nodeIdx);
  }

  // 3. Accessories Mesh (Eyes, Horns, Hooves, Ears, Tail, Smile with Eat Morph Targets)
  let accNodeIdx = -1;
  let hasMouthMorphs = false;
  if (accMesh.vertexCount > 0) {
    const accColorsLin = new Float32Array(accMesh.vertexCount * 3);
    for (let i = 0; i < accMesh.vertexCount * 3; i++) {
      accColorsLin[i] = srgbToLinear(accMesh.colors[i]);
    }
    const accNorms = sanitizeNormals(accMesh.normals);
    const accSkin = packSkinAttributes(
      accMesh.boneIndices,
      accMesh.boneWeights,
      accMesh.vertexCount
    );
    const posAcc = addVec3Accessor(bin, accMesh.positions, 34962, true);
    const normAcc = addVec3Accessor(bin, accNorms, 34962, false);
    const colAcc = addVec3Accessor(bin, accColorsLin, 34962, false);
    const jntAcc = addVec4UByteAccessor(bin, accSkin.joints, 34962);
    const wgtAcc = addVec4FloatAccessor(bin, accSkin.weights, 34962);

    const prim: Record<string, unknown> = {
      attributes: {
        POSITION: posAcc,
        NORMAL: normAcc,
        COLOR_0: colAcc,
        JOINTS_0: jntAcc,
        WEIGHTS_0: wgtAcc,
      },
      material: 0,
      mode: 4,
    };

    // Build 3 mouth morph targets (Round "O", Chew Wave +, Chew Wave -)
    if (
      accMesh.mouthRoundDelta &&
      accMesh.mouthFlatDelta &&
      accMesh.mouthChewVec &&
      accMesh.mouthRoundDelta.length === accMesh.positions.length
    ) {
      let maxDelta = 0;
      for (let i = 0; i < accMesh.mouthRoundDelta.length; i++) {
        const a = Math.abs(accMesh.mouthRoundDelta[i]);
        if (a > maxDelta) maxDelta = a;
      }
      if (maxDelta > 1e-5) {
        hasMouthMorphs = true;
        const roundPos = accMesh.mouthRoundDelta;
        const chewA = new Float32Array(accMesh.positions.length);
        const chewB = new Float32Array(accMesh.positions.length);
        for (let v = 0; v < accMesh.vertexCount; v++) {
          const v3 = v * 3;
          const v4 = v * 4;
          const u = accMesh.mouthChewVec[v4 + 3];
          const waveShape = Math.sin(u * 7.5) * 0.82;
          chewA[v3] = accMesh.mouthFlatDelta[v3] + accMesh.mouthChewVec[v4] * waveShape;
          chewA[v3 + 1] =
            accMesh.mouthFlatDelta[v3 + 1] + accMesh.mouthChewVec[v4 + 1] * waveShape;
          chewA[v3 + 2] =
            accMesh.mouthFlatDelta[v3 + 2] + accMesh.mouthChewVec[v4 + 2] * waveShape;

          chewB[v3] = accMesh.mouthFlatDelta[v3] - accMesh.mouthChewVec[v4] * waveShape;
          chewB[v3 + 1] =
            accMesh.mouthFlatDelta[v3 + 1] - accMesh.mouthChewVec[v4 + 1] * waveShape;
          chewB[v3 + 2] =
            accMesh.mouthFlatDelta[v3 + 2] - accMesh.mouthChewVec[v4 + 2] * waveShape;
        }
        const t0Acc = addVec3Accessor(bin, roundPos, 34962, true);
        const t1Acc = addVec3Accessor(bin, chewA, 34962, true);
        const t2Acc = addVec3Accessor(bin, chewB, 34962, true);
        prim.targets = [
          { POSITION: t0Acc },
          { POSITION: t1Acc },
          { POSITION: t2Acc },
        ];
      }
    }

    const meshObj: Record<string, unknown> = {
      name: `${animalName}_Accessories`,
      primitives: [prim],
    };
    if (hasMouthMorphs) {
      meshObj.weights = [0, 0, 0];
      meshObj.extras = {
        targetNames: ['Mouth_Round_O', 'Mouth_Chew_A', 'Mouth_Chew_B'],
      };
    }

    const meshIdx = gltfMeshes.length;
    gltfMeshes.push(meshObj);
    accNodeIdx = gltfNodes.length;
    gltfNodes.push({
      name: `${animalName}_Accessories`,
      mesh: meshIdx,
      skin: 0,
    });
    sceneRootNodes.push(accNodeIdx);
  }

  // 4. Instanced Fur Coat Baked to Skinned Mesh (Highland & Yak)
  if (fur && fur.instanceCount > 0) {
    const proto = buildFurClumpPrototype();
    const protoVerts = proto.positions.length / 3;
    const protoIndices = proto.indices;
    const totalVerts = fur.instanceCount * protoVerts;
    const furPos = new Float32Array(totalVerts * 3);
    const furNorm = new Float32Array(totalVerts * 3);
    const furCol = new Float32Array(totalVerts * 3);
    const furJoints = new Uint8Array(totalVerts * 4);
    const furWeights = new Float32Array(totalVerts * 4);
    const furIdx = new Uint32Array(fur.instanceCount * protoIndices.length);

    for (let inst = 0; inst < fur.instanceCount; inst++) {
      const mOff = inst * 16;
      const cOff = inst * 3;
      const tOff = inst * 4;
      const mats = fur.modelMatrices;
      const tipLightness = fur.meta[tOff + 1];
      const droop = fur.meta[tOff + 3];
      const baseR = fur.colors[cOff];
      const baseG = fur.colors[cOff + 1];
      const baseB = fur.colors[cOff + 2];

      const j0 = Math.max(0, Math.min(MAX_BONES - 1, Math.round(fur.boneIndices[tOff])));
      const j1 = Math.max(0, Math.min(MAX_BONES - 1, Math.round(fur.boneIndices[tOff + 1])));
      const j2 = Math.max(0, Math.min(MAX_BONES - 1, Math.round(fur.boneIndices[tOff + 2])));
      const j3 = Math.max(0, Math.min(MAX_BONES - 1, Math.round(fur.boneIndices[tOff + 3])));
      let w0 = Math.max(0, fur.boneWeights[tOff]);
      let w1 = Math.max(0, fur.boneWeights[tOff + 1]);
      let w2 = Math.max(0, fur.boneWeights[tOff + 2]);
      let w3 = Math.max(0, fur.boneWeights[tOff + 3]);
      const wSum = w0 + w1 + w2 + w3 || 1;
      w0 /= wSum; w1 /= wSum; w2 /= wSum; w3 /= wSum;

      const vBase = inst * protoVerts;
      for (let v = 0; v < protoVerts; v++) {
        const lx = proto.positions[v * 3];
        const ly = proto.positions[v * 3 + 1];
        const lz = proto.positions[v * 3 + 2];
        const t = proto.uvT[v];

        const wx =
          mats[mOff] * lx + mats[mOff + 4] * ly + mats[mOff + 8] * lz + mats[mOff + 12];
        const wy =
          mats[mOff + 1] * lx +
          mats[mOff + 5] * ly +
          mats[mOff + 9] * lz +
          mats[mOff + 13] -
          t * t * droop;
        const wz =
          mats[mOff + 2] * lx +
          mats[mOff + 6] * ly +
          mats[mOff + 10] * lz +
          mats[mOff + 14];

        const nlx = proto.normals[v * 3];
        const nly = proto.normals[v * 3 + 1];
        const nlz = proto.normals[v * 3 + 2];
        const wnx = mats[mOff] * nlx + mats[mOff + 4] * nly + mats[mOff + 8] * nlz;
        const wny = mats[mOff + 1] * nlx + mats[mOff + 5] * nly + mats[mOff + 9] * nlz;
        const wnz = mats[mOff + 2] * nlx + mats[mOff + 6] * nly + mats[mOff + 10] * nlz;
        const nLen = Math.hypot(wnx, wny, wnz) || 1;

        const vo3 = (vBase + v) * 3;
        furPos[vo3] = wx;
        furPos[vo3 + 1] = wy;
        furPos[vo3 + 2] = wz;
        furNorm[vo3] = wnx / nLen;
        furNorm[vo3 + 1] = wny / nLen;
        furNorm[vo3 + 2] = wnz / nLen;

        // Match root-AO to sunlit tip gradient from fur shader
        const rootAo = 0.58 + 0.42 * smoothstep(0.0, 0.55, t);
        const tipMix = t * t * tipLightness;
        const sR = clamp01(mix(baseR * rootAo, Math.min(1, baseR * 1.42 + 0.14), tipMix));
        const sG = clamp01(mix(baseG * rootAo, Math.min(1, baseG * 1.36 + 0.11), tipMix));
        const sB = clamp01(mix(baseB * rootAo, Math.min(1, baseB * 1.28 + 0.08), tipMix));
        furCol[vo3] = srgbToLinear(sR);
        furCol[vo3 + 1] = srgbToLinear(sG);
        furCol[vo3 + 2] = srgbToLinear(sB);

        const vo4 = (vBase + v) * 4;
        furJoints[vo4] = j0;
        furJoints[vo4 + 1] = j1;
        furJoints[vo4 + 2] = j2;
        furJoints[vo4 + 3] = j3;
        furWeights[vo4] = w0;
        furWeights[vo4 + 1] = w1;
        furWeights[vo4 + 2] = w2;
        furWeights[vo4 + 3] = w3;
      }

      const iBase = inst * protoIndices.length;
      for (let k = 0; k < protoIndices.length; k++) {
        furIdx[iBase + k] = vBase + protoIndices[k];
      }
    }

    const posAcc = addVec3Accessor(bin, furPos, 34962, true);
    const normAcc = addVec3Accessor(bin, furNorm, 34962, false);
    const colAcc = addVec3Accessor(bin, furCol, 34962, false);
    const jntAcc = addVec4UByteAccessor(bin, furJoints, 34962);
    const wgtAcc = addVec4FloatAccessor(bin, furWeights, 34962);
    const idxAcc = addScalarUIntAccessor(bin, furIdx, 34963);

    const meshIdx = gltfMeshes.length;
    gltfMeshes.push({
      name: `${animalName}_FurCoat`,
      primitives: [
        {
          attributes: {
            POSITION: posAcc,
            NORMAL: normAcc,
            COLOR_0: colAcc,
            JOINTS_0: jntAcc,
            WEIGHTS_0: wgtAcc,
          },
          indices: idxAcc,
          material: 1,
          mode: 4,
        },
      ],
    });
    const nodeIdx = gltfNodes.length;
    gltfNodes.push({
      name: `${animalName}_FurCoat`,
      mesh: meshIdx,
      skin: 0,
    });
    sceneRootNodes.push(nodeIdx);
  }

  // 5. Bake Looping Animation Clips: Idle, Walk, Eat, Happy, Refuse
  const gltfAnimations: Record<string, unknown>[] = [];

  const bakeClip = (
    clipName: string,
    mode: 'idle' | 'walk' | 'eat' | 'happy' | 'refuse',
    duration: number,
    numIntervals: number,
    loopBlendSec: number
  ) => {
    const frameCount = numIntervals + 1;
    const times = new Float32Array(frameCount);

    const boneTrans: Float32Array[] = Array.from(
      { length: MAX_BONES },
      () => new Float32Array(frameCount * 3)
    );
    const boneQuats: Float32Array[] = Array.from(
      { length: MAX_BONES },
      () => new Float32Array(frameCount * 4)
    );
    const morphWeights = hasMouthMorphs ? new Float32Array(frameCount * 3) : null;

    // Evaluate first frame so seamless loop end can smoothly converge back to frame 0
    const sampleFrame = (t: number) => {
      const ev = evaluateAnimalAnimation(rig, {
        idleBlend: mode === 'idle' ? 1 : 0,
        walkBlend: mode === 'walk' ? 1 : 0,
        eatBlend: mode === 'eat' ? 1 : 0,
        happyBlend: mode === 'happy' ? 1 : 0,
        refuseBlend: mode === 'refuse' ? 1 : 0,
        idleTime: t,
        walkTime: t,
        eatTime: t,
        happyTime: t,
        refuseTime: t,
      });

      const globalJointMats: Float32Array[] = [];
      for (let b = 0; b < MAX_BONES; b++) {
        const mSkin = ev.boneMatrices.subarray(b * 16, b * 16 + 16);
        globalJointMats.push(mat4Multiply(mSkin, plusPivotMats[b]));
      }

      const transList: Vec3[] = [];
      const quatList: [number, number, number, number][] = [];
      for (let b = 0; b < MAX_BONES; b++) {
        const p = BONE_PARENTS[b];
        const localMat =
          p < 0
            ? globalJointMats[b]
            : mat4Multiply(mat4Invert(globalJointMats[p]), globalJointMats[b]);
        transList.push([localMat[12], localMat[13], localMat[14]]);
        quatList.push(mat4ToQuat(localMat));
      }

      const chewSin = Math.sin(ev.mouthWavePhase);
      const w0 = clamp01(ev.mouthRound);
      const w1 = clamp01(ev.mouthChew * (0.5 + 0.5 * chewSin));
      const w2 = clamp01(ev.mouthChew * (0.5 - 0.5 * chewSin));
      return { transList, quatList, morph: [w0, w1, w2] as Vec3 };
    };

    const frame0 = sampleFrame(0);
    const prevQuats: [number, number, number, number][] = frame0.quatList.map((q) => [...q]);

    for (let f = 0; f < frameCount; f++) {
      const t = f === frameCount - 1 ? duration : (f / numIntervals) * duration;
      times[f] = t;

      const cur = f === 0 ? frame0 : f === frameCount - 1 ? frame0 : sampleFrame(t);
      const blendBack =
        loopBlendSec > 0 && t > duration - loopBlendSec
          ? smoothstep(duration - loopBlendSec, duration, t)
          : 0;

      for (let b = 0; b < MAX_BONES; b++) {
        const tx = mix(cur.transList[b][0], frame0.transList[b][0], blendBack);
        const ty = mix(cur.transList[b][1], frame0.transList[b][1], blendBack);
        const tz = mix(cur.transList[b][2], frame0.transList[b][2], blendBack);
        boneTrans[b][f * 3] = tx;
        boneTrans[b][f * 3 + 1] = ty;
        boneTrans[b][f * 3 + 2] = tz;

        let q =
          blendBack > 0
            ? nlerpQuat(cur.quatList[b], frame0.quatList[b], blendBack)
            : cur.quatList[b];

        // Maintain quaternion hemisphere continuity for clean SLERP
        const pq = prevQuats[b];
        if (q[0] * pq[0] + q[1] * pq[1] + q[2] * pq[2] + q[3] * pq[3] < 0) {
          q = [-q[0], -q[1], -q[2], -q[3]];
        }
        prevQuats[b] = q;
        boneQuats[b][f * 4] = q[0];
        boneQuats[b][f * 4 + 1] = q[1];
        boneQuats[b][f * 4 + 2] = q[2];
        boneQuats[b][f * 4 + 3] = q[3];
      }

      if (morphWeights) {
        morphWeights[f * 3] = mix(cur.morph[0], frame0.morph[0], blendBack);
        morphWeights[f * 3 + 1] = mix(cur.morph[1], frame0.morph[1], blendBack);
        morphWeights[f * 3 + 2] = mix(cur.morph[2], frame0.morph[2], blendBack);
      }
    }

    const timeAcc = addScalarFloatAccessor(bin, times, true);
    const samplers: Record<string, unknown>[] = [];
    const channels: Record<string, unknown>[] = [];

    for (let b = 0; b < BONE_FUR_COLLAR_0; b++) {
      const tAcc = addVec3Accessor(bin, boneTrans[b]);
      const tSampler = samplers.length;
      samplers.push({ input: timeAcc, output: tAcc, interpolation: 'LINEAR' });
      channels.push({ sampler: tSampler, target: { node: b, path: 'translation' } });

      const rAcc = addVec4FloatAccessor(bin, boneQuats[b]);
      const rSampler = samplers.length;
      samplers.push({ input: timeAcc, output: rAcc, interpolation: 'LINEAR' });
      channels.push({ sampler: rSampler, target: { node: b, path: 'rotation' } });
    }

    if (morphWeights && accNodeIdx >= 0) {
      const wAcc = addScalarFloatAccessor(bin, morphWeights);
      const wSampler = samplers.length;
      samplers.push({ input: timeAcc, output: wAcc, interpolation: 'LINEAR' });
      channels.push({ sampler: wSampler, target: { node: accNodeIdx, path: 'weights' } });
    }

    gltfAnimations.push({
      name: clipName,
      samplers,
      channels,
    });
  };

  bakeClip('Idle', 'idle', 6.0, 120, 0.45);
  bakeClip('Walk', 'walk', (2 * Math.PI) / 5.2, 48, 0.0);
  bakeClip('Eat', 'eat', 3.4, 85, 0.25);
  bakeClip('Happy', 'happy', 1.8, 54, 0.0);
  bakeClip('Refuse', 'refuse', 2.2, 66, 0.0);

  // Layered CollarFold pose clip (targets ONLY FurCollar_0..5 so Roblox layers it over Idle/Walk/Happy/Refuse)
  if (fur && fur.instanceCount > 0) {
    const foldEv = evaluateAnimalAnimation(rig, {
      idleBlend: 0,
      walkBlend: 0,
      eatBlend: 0,
      happyBlend: 0,
      refuseBlend: 0,
      collarFoldBlend: 1,
      idleTime: 0,
      walkTime: 0,
      eatTime: 0,
    });
    const mNeckSkin = foldEv.boneMatrices.subarray(BONE_NECK * 16, BONE_NECK * 16 + 16);
    const invNeckGlobal = mat4Invert(mat4Multiply(mNeckSkin, plusPivotMats[BONE_NECK]));
    const foldTimes = new Float32Array([0, 1.0]);
    const foldTimeAcc = addScalarFloatAccessor(bin, foldTimes, true);
    const foldSamplers: Record<string, unknown>[] = [];
    const foldChannels: Record<string, unknown>[] = [];

    for (let k = 0; k < FUR_COLLAR_BONE_COUNT; k++) {
      const b = BONE_FUR_COLLAR_0 + k;
      const mSkin = foldEv.boneMatrices.subarray(b * 16, b * 16 + 16);
      const globalMat = mat4Multiply(mSkin, plusPivotMats[b]);
      const localMat = mat4Multiply(invNeckGlobal, globalMat);
      const q = mat4ToQuat(localMat);
      const tData = new Float32Array([
        localMat[12], localMat[13], localMat[14],
        localMat[12], localMat[13], localMat[14],
      ]);
      const rData = new Float32Array([
        q[0], q[1], q[2], q[3],
        q[0], q[1], q[2], q[3],
      ]);

      const tAcc = addVec3Accessor(bin, tData);
      const tSampler = foldSamplers.length;
      foldSamplers.push({ input: foldTimeAcc, output: tAcc, interpolation: 'LINEAR' });
      foldChannels.push({ sampler: tSampler, target: { node: b, path: 'translation' } });

      const rAcc = addVec4FloatAccessor(bin, rData);
      const rSampler = foldSamplers.length;
      foldSamplers.push({ input: foldTimeAcc, output: rAcc, interpolation: 'LINEAR' });
      foldChannels.push({ sampler: rSampler, target: { node: b, path: 'rotation' } });
    }

    gltfAnimations.push({
      name: 'CollarFold',
      samplers: foldSamplers,
      channels: foldChannels,
    });
  }

  // Align BIN chunk to 4 bytes
  const binPad = (4 - (bin.byteLength % 4)) % 4;
  if (binPad > 0) {
    bin.chunks.push(new Uint8Array(binPad));
    bin.byteLength += binPad;
  }

  const gltfJson = {
    asset: {
      version: '2.0',
      generator: 'WhimsySculpt WebGL2 Animal Maker',
    },
    scene: 0,
    scenes: [
      {
        name: animalName,
        nodes: sceneRootNodes,
      },
    ],
    nodes: gltfNodes,
    skins: [
      {
        name: `${animalName}_Rig`,
        inverseBindMatrices: ibmAccessor,
        skeleton: 0,
        joints: Array.from({ length: MAX_BONES }, (_, i) => i),
      },
    ],
    materials: gltfMaterials,
    meshes: gltfMeshes,
    animations: gltfAnimations,
    buffers: [
      {
        byteLength: bin.byteLength,
      },
    ],
    bufferViews: bin.bufferViews,
    accessors: bin.accessors,
  };

  const jsonBytesRaw = new TextEncoder().encode(JSON.stringify(gltfJson));
  const jsonPad = (4 - (jsonBytesRaw.byteLength % 4)) % 4;
  const jsonChunkLen = jsonBytesRaw.byteLength + jsonPad;
  const totalLen = 12 + 8 + jsonChunkLen + 8 + bin.byteLength;

  const out = new Uint8Array(totalLen);
  const dv = new DataView(out.buffer);

  // GLB Header
  dv.setUint32(0, 0x46546c67, true); // 'glTF'
  dv.setUint32(4, 2, true); // version 2
  dv.setUint32(8, totalLen, true);

  // Chunk 0: JSON (padded with spaces 0x20)
  dv.setUint32(12, jsonChunkLen, true);
  dv.setUint32(16, 0x4e4f534a, true); // 'JSON'
  out.set(jsonBytesRaw, 20);
  for (let i = 0; i < jsonPad; i++) {
    out[20 + jsonBytesRaw.byteLength + i] = 0x20;
  }

  // Chunk 1: BIN
  const binChunkStart = 20 + jsonChunkLen;
  dv.setUint32(binChunkStart, bin.byteLength, true);
  dv.setUint32(binChunkStart + 4, 0x004e4942, true); // 'BIN\0'
  let writePtr = binChunkStart + 8;
  for (const chunk of bin.chunks) {
    out.set(chunk, writePtr);
    writePtr += chunk.byteLength;
  }

  return out;
}
